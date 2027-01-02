import { api } from "../config/api.js";
import { csrfRequest } from "./authService.js";

export const businessService = {
  async list() {
    const response = await api.get("/businesses");
    return response.data.data;
  },
  async create(input) {
    return csrfRequest("post", "/businesses", input);
  },
  async select(businessId) {
    return csrfRequest("post", "/businesses/current/select", {
      businessId,
    });
  },
  async current() {
    const response = await api.get("/businesses/current");
    return response.data.data;
  },
  async onboarding() {
    const response = await api.get("/businesses/current/onboarding");
    return response.data.data;
  },
  async saveOnboardingStep(step, value) {
    return csrfRequest("put", `/businesses/current/onboarding/${step}`, {
      [step]: value,
    });
  },
  async activateOnboarding() {
    return csrfRequest("post", "/businesses/current/onboarding/activate");
  },
};
