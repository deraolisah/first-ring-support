import { Membership } from "../../models/index.js";
import { hasPermission } from "./permissions.js";
import { BusinessError } from "./businessErrors.js";

export async function requireBusinessContext(req, _res, next) {
  try {
    const businessId = req.session?.activeBusinessId;
    if (!businessId) {
      next(
        new BusinessError(
          "BUSINESS_CONTEXT_REQUIRED",
          "Select a business workspace first.",
          409,
        ),
      );
      return;
    }

    const membership = await Membership.findOne({
      businessId,
      userId: req.user._id,
      status: "active",
    });
    if (!membership) {
      await clearActiveBusiness(req);
      next(
        new BusinessError(
          "BUSINESS_ACCESS_DENIED",
          "You do not have access to this business.",
          403,
        ),
      );
      return;
    }

    req.businessMembership = membership;
    next();
  } catch (error) {
    next(error);
  }
}

export function requirePermission(permission) {
  return (req, _res, next) => {
    if (!hasPermission(req.businessMembership?.role, permission)) {
      next(
        new BusinessError(
          "FORBIDDEN",
          "You do not have permission to perform this action.",
          403,
        ),
      );
      return;
    }
    next();
  };
}

export async function clearActiveBusiness(req) {
  delete req.session.activeBusinessId;
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}
