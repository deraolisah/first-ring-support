import { User } from "../../models/index.js";
import { AuthError } from "./authErrors.js";

export async function requireAuth(req, res, next) {
  try {
    if (!req.session?.userId) {
      next(new AuthError("UNAUTHORIZED", "Authentication is required.", 401));
      return;
    }

    const user = await User.findById(req.session.userId);
    if (!user || user.sessionVersion !== req.session.sessionVersion) {
      await destroySession(req);
      next(new AuthError("UNAUTHORIZED", "Authentication is required.", 401));
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function destroySession(req) {
  await new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

export function csrfProtection(req, res, next) {
  if (
    !req.session?.csrfToken ||
    req.get("x-csrf-token") !== req.session.csrfToken
  ) {
    res.status(403).json({
      error: {
        code: "CSRF_TOKEN_INVALID",
        message: "A valid CSRF token is required.",
        details: [],
      },
    });
    return;
  }
  next();
}
