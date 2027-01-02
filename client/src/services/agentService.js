import { api } from "../config/api.js";
import { csrfRequest } from "./authService.js";

export const agentService = {
  async list() {
    const response = await api.get("/agents");
    return response.data.data.agents;
  },
  async create(name) {
    const data = await csrfRequest("post", "/agents", { name });
    return data.agent;
  },
  async get(agentId) {
    const response = await api.get(`/agents/${agentId}`);
    return response.data.data.agent;
  },
  async update(agentId, configuration) {
    return csrfRequest("patch", `/agents/${agentId}`, { configuration });
  },
  async knowledge(agentId) {
    const response = await api.get(`/agents/${agentId}/knowledge`);
    return response.data.data;
  },
  async saveKnowledge(agentId, items) {
    return csrfRequest("put", `/agents/${agentId}/knowledge`, { items });
  },
  async preview(agentId) {
    const response = await api.get(`/agents/${agentId}/preview`);
    return response.data.data;
  },
  async activate(agentId) {
    return csrfRequest("post", `/agents/${agentId}/activate`);
  },
  async sync(agentId) {
    return csrfRequest("post", `/agents/${agentId}/sync`);
  },
  async startTestCall(agentId, destination) {
    return csrfRequest("post", `/agents/${agentId}/test-calls`, { destination });
  },
  async refreshTestCall(agentId, testCallId) {
    const response = await api.get(`/agents/${agentId}/test-calls/${testCallId}`);
    return response.data.data.testCall;
  },
};
