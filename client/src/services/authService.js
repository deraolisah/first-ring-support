import { api } from "../config/api.js";

let csrfToken = null;

async function ensureCsrfToken() {
  if (csrfToken) {
    return csrfToken;
  }

  const response = await api.get("/auth/csrf");
  csrfToken = response.data.data.csrfToken;
  return csrfToken;
}

export async function csrfRequest(method, path, body) {
  const token = await ensureCsrfToken();
  try {
    const response = await api.request({
      method, url: path, data: body,
      headers: { "X-CSRF-Token": token },
    });
    csrfToken = response.data.data?.csrfToken || csrfToken;
    return response.data.data;
  } catch (error) {
    // One retry on CSRF failure — session might have rotated
    if (error.response?.status === 403 &&
        error.response?.data?.error?.code === "CSRF_TOKEN_INVALID") {
      csrfToken = null;
      const fresh = await ensureCsrfToken();
      const retry = await api.request({
        method, url: path, data: body,
        headers: { "X-CSRF-Token": fresh },
      });
      csrfToken = retry.data.data?.csrfToken || fresh;
      return retry.data.data;
    }
    throw error;
  }
}

export const authService = {
  async register(data) {
    return csrfRequest("post", "/auth/register", data);
  },
  async login(data) {
    return csrfRequest("post", "/auth/login", data);
  },
  async logout() {
    return csrfRequest("post", "/auth/logout");
  },
  async refresh() {
    return csrfRequest("post", "/auth/refresh");
  },
  async forgotPassword(email) {
    return csrfRequest("post", "/auth/forgot-password", { email });
  },
  async resetPassword(token, password) {
    return csrfRequest("post", "/auth/reset-password", { token, password });
  },
  async verifyEmail(token) {
    return csrfRequest("post", "/auth/verify-email", { token });
  },
  async resendVerification() {
    return csrfRequest("post", "/auth/verify-email/resend");
  },
  async me() {
    const response = await api.get("/auth/me");
    return response.data.data;
  },
};
