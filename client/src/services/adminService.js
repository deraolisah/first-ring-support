import { api } from "../config/api.js";
import { csrfRequest } from "./authService.js";

async function get(path, params) {
  const response = await api.get(path, { params });
  return response.data.data;
}

export const adminService = {
  dashboard() {
    return get("/admin/dashboard");
  },
  businesses(params) {
    return get("/admin/businesses", params);
  },
  users(params) {
    return get("/admin/users", params);
  },
  updateBusinessStatus(businessId, status) {
    return csrfRequest("patch", `/admin/businesses/${businessId}/status`, {
      status,
    });
  },
  updateUserPlatformRole(userId, platformRole) {
    return csrfRequest("patch", `/admin/users/${userId}/platform-role`, {
      platformRole,
    });
  },
};
