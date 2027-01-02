import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  forgotPassword,
  login,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "./authService.js";
import { AuthError } from "./authErrors.js";
import {
  csrfProtection,
  destroySession,
  requireAuth,
} from "./authMiddleware.js";
import {
  validateLogin,
  validatePassword,
  validateRegistration,
} from "./authValidation.js";
import { createToken } from "../../utils/tokens.js";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export function createAuthRoutes({ emailAdapter }) {
  const router = Router();

  router.get("/csrf", (req, res, next) => {
    req.session.csrfToken = createToken();
    req.session.save((error) => {
      if (error) {
        next(error);
        return;
      }
      res.json({ data: { csrfToken: req.session.csrfToken } });
    });
  });

  router.use("/register", authLimiter);
  router.use("/login", authLimiter);
  router.use("/forgot-password", authLimiter);

  router.post("/register", csrfProtection, async (req, res, next) => {
    try {
      const validation = validateRegistration(req.body || {});
      if (validation.errors.length > 0) {
        throw new AuthError(
          "VALIDATION_ERROR",
          "The request could not be completed.",
          400,
          validation.errors,
        );
      }

      const result = await register(validation.value);
      await emailAdapter.sendVerification({
        to: result.user.email,
        token: result.token,
      });
      const csrfToken = await establishSession(req, result.user);

      res.status(201).json({
        data: { user: result.user.toJSON(), csrfToken },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/login", csrfProtection, async (req, res, next) => {
    try {
      const validation = validateLogin(req.body || {});
      if (validation.errors.length > 0) {
        throw new AuthError(
          "VALIDATION_ERROR",
          "The request could not be completed.",
          400,
          validation.errors,
        );
      }

      const user = await login(validation.value);
      const csrfToken = await establishSession(req, user);
      res.json({ data: { user: user.toJSON(), csrfToken } });
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", csrfProtection, async (req, res, next) => {
    try {
      await destroySession(req);
      res.clearCookie("first_ring_session");
      res.json({ data: { loggedOut: true } });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/refresh",
    csrfProtection,
    requireAuth,
    async (req, res, next) => {
      try {
        const csrfToken = await establishSession(req, req.user, {
          preserveActiveBusiness: true,
        });
        res.json({ data: { user: req.user.toJSON(), csrfToken } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/me", requireAuth, (req, res) => {
    res.json({ data: { user: req.user.toJSON() } });
  });

  router.post("/verify-email", csrfProtection, async (req, res, next) => {
    try {
      const token = req.body?.token;
      if (!token) {
        throw new AuthError(
          "VALIDATION_ERROR",
          "Verification token is required.",
          400,
        );
      }
      const user = await verifyEmail(token);
      res.json({ data: { verified: true, user: user.toJSON() } });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/verify-email/resend",
    csrfProtection,
    requireAuth,
    async (req, res, next) => {
      try {
        const result = await resendVerification(req.user._id);
        if (result.token) {
          await emailAdapter.sendVerification({
            to: result.user.email,
            token: result.token,
          });
        }
        res.json({ data: { sent: true } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post("/forgot-password", csrfProtection, async (req, res, next) => {
    try {
      const email = req.body?.email?.trim().toLowerCase();
      const result = await forgotPassword(email);
      if (result) {
        await emailAdapter.sendPasswordReset({
          to: result.user.email,
          token: result.token,
        });
      }
      res.json({
        data: {
          sent: true,
          message:
            "If an account matches that email, reset instructions have been sent.",
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/reset-password", csrfProtection, async (req, res, next) => {
    try {
      const token = req.body?.token;
      const validation = validatePassword(req.body || {});
      if (!token || validation.errors.length > 0) {
        throw new AuthError(
          "VALIDATION_ERROR",
          "The request could not be completed.",
          400,
          validation.errors,
        );
      }

      await resetPassword(token, validation.value.password);
      res.json({ data: { reset: true } });
    } catch (error) {
      next(error);
    }
  });

  router.use((error, _req, res, _next) => {
    if (error instanceof AuthError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      });
      return;
    }

    if (error?.code === 11000) {
      res.status(409).json({
        error: {
          code: "EMAIL_IN_USE",
          message: "An account with this email already exists.",
          details: [],
        },
      });
      return;
    }

    _next(error);
  });

  return router;
}

async function establishSession(
  req,
  user,
  { preserveActiveBusiness = false } = {},
) {
  const activeBusinessId = preserveActiveBusiness
    ? req.session.activeBusinessId
    : undefined;
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
  req.session.userId = user._id.toString();
  req.session.sessionVersion = user.sessionVersion;
  req.session.csrfToken = createToken();
  if (activeBusinessId) {
    req.session.activeBusinessId = activeBusinessId;
  }
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
  return req.session.csrfToken;
}
