import { AuthError } from "../auth/authErrors.js";

export function requirePlatformAdmin(req, _res, next) {
  if (
    req.user?.platformRole !== "platform_super_admin" &&
    req.user?.platformRole !== "platform_support_admin"
  ) {
    next(new AuthError("FORBIDDEN", "Platform admin access is required.", 403));
    return;
  }
  next();
}

export function requirePlatformSuperAdmin(req, _res, next) {
  if (req.user?.platformRole !== "platform_super_admin") {
    next(new AuthError("FORBIDDEN", "Super admin access is required.", 403));
    return;
  }
  next();
}
