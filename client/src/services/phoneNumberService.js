import { api } from "../config/api.js";
import { csrfRequest } from "./authService.js";

export const phoneNumberService = {
  async list() {
    const response = await api.get("/phone-numbers");
    return response.data.data.phoneNumbers;
  },
  async search(areaCode) {
    const response = await api.get("/phone-numbers/available", {
      params: areaCode ? { areaCode } : {},
    });
    return response.data.data.numbers;
  },
  async purchase(phoneNumberId, agentId) {
    return csrfRequest("post", "/phone-numbers/purchase", { phoneNumberId, agentId });
  },
  async refresh(phoneNumberId) {
    const response = await api.get(`/phone-numbers/${phoneNumberId}/status`);
    return response.data.data.phoneNumber;
  },
  async retryImport(phoneNumberId) {
    return csrfRequest("post", `/phone-numbers/${phoneNumberId}/import-retry`);
  },
  async forwardingSetups() {
    const response = await api.get("/phone-numbers/forwarding");
    return response.data.data.requests;
  },
  async startForwarding(sourceNumber, targetPhoneNumberId, carrierName) {
    return csrfRequest("post", "/phone-numbers/forwarding", { sourceNumber, targetPhoneNumberId, carrierName });
  },
  async updateForwardingChecklist(requestId, checklist) {
    return csrfRequest("patch", `/phone-numbers/forwarding/${requestId}/checklist`, { checklist });
  },
  async reportForwardingTest(requestId, outcome, note = "") {
    return csrfRequest("post", `/phone-numbers/forwarding/${requestId}/test-report`, { outcome, note });
  },
};
