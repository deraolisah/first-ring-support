import mongoose from "mongoose";
import { Router } from "express";

import { csrfProtection, requireAuth } from "../auth/authMiddleware.js";
import { AuthError } from "../auth/authErrors.js";
import { AdminError } from "./adminErrors.js";
import {
  requirePlatformAdmin,
  requirePlatformSuperAdmin,
} from "./adminMiddleware.js";
import {
  getDashboard,
  listBusinesses,
  listUsers,
  updateBusinessStatus,
  updateUserPlatformRole,
} from "./adminService.js";

const BUSINESS_STATUSES = ["draft", "active", "suspended"];
const PLATFORM_ROLES = ["platform_super_admin", "platform_support_admin", null];

export function createAdminRoutes() {
  const router = Router();

  router.use(requireAuth, requirePlatformAdmin);

  router.get("/dashboard", async (_req, res, next) => {
    try {
      res.json({ data: await getDashboard() });
    } catch (error) {
      next(error);
    }
  });

  router.get("/businesses", async (req, res, next) => {
    try {
      const query = parseListQuery(req.query, BUSINESS_STATUSES);
      res.json({ data: await listBusinesses(query) });
    } catch (error) {
      next(error);
    }
  });

  router.get("/users", async (req, res, next) => {
    try {
      const query = parseListQuery(req.query, [
        "platform_super_admin",
        "platform_support_admin",
        "none",
      ]);
      res.json({ data: await listUsers(query) });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/businesses/:businessId/status",
    csrfProtection,
    requirePlatformSuperAdmin,
    async (req, res, next) => {
      try {
        validateObjectId(req.params.businessId, "businessId");
        const status = req.body?.status;
        if (!BUSINESS_STATUSES.includes(status)) {
          throw validationError([
            { field: "status", message: "A valid status is required." },
          ]);
        }
        const business = await updateBusinessStatus(
          req.params.businessId,
          status,
        );
        res.json({ data: { business } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/users/:userId/platform-role",
    csrfProtection,
    requirePlatformSuperAdmin,
    async (req, res, next) => {
      try {
        validateObjectId(req.params.userId, "userId");
        const platformRole = req.body?.platformRole;
        if (!PLATFORM_ROLES.includes(platformRole)) {
          throw validationError([
            {
              field: "platformRole",
              message: "A valid platform role is required.",
            },
          ]);
        }
        const user = await updateUserPlatformRole({
          userId: req.params.userId,
          platformRole,
          actorId: req.user._id.toString(),
        });
        res.json({ data: { user } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.use((error, _req, res, next) => {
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
    if (error instanceof AdminError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      });
      return;
    }
    next(error);
  });

  return router;
}

function parseListQuery(query, allowedStatuses) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const status = query.status || query.platformRole;

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    q.length > 120 ||
    (status && !allowedStatuses.includes(status))
  ) {
    throw validationError([
      { field: "query", message: "Invalid list query parameters." },
    ]);
  }

  return {
    page,
    limit,
    q,
    status,
    platformRole: status,
  };
}

function validateObjectId(value, field) {
  if (!mongoose.isValidObjectId(value)) {
    throw validationError([{ field, message: `${field} is invalid.` }]);
  }
}

function validationError(details) {
  return new AdminError(
    "VALIDATION_ERROR",
    "The request could not be completed.",
    400,
    details,
  );
}
