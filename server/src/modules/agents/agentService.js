import { Agent, KnowledgeBase, VoiceTestCall } from "../../models/index.js";
import { AgentError } from "./agentErrors.js";

export async function listAgents(businessId) {
  return Agent.find({ businessId }).sort({ createdAt: -1 }).lean();
}

export async function createAgent({ businessId, name }) {
  try {
    return await Agent.create({ businessId, name });
  } catch (error) {
    if (error?.code === 11000) {
      throw new AgentError(
        "AGENT_NAME_EXISTS",
        "An agent with this name already exists.",
        409,
      );
    }
    throw error;
  }
}

export async function getAgent({ businessId, agentId }) {
  const agent = await Agent.findOne({ _id: agentId, businessId });
  if (!agent) {
    throw new AgentError("AGENT_NOT_FOUND", "Agent not found.", 404);
  }
  return agent;
}

export async function updateAgentConfiguration({
  businessId,
  agentId,
  configuration,
}) {
  const agent = await getAgent({ businessId, agentId });
  agent.configuration = configuration;
  agent.configurationComplete = isConfigurationComplete(configuration);
  if (agent.status === "draft") {
    agent.status = "configuring";
  }
  await agent.save();
  return agent;
}

export async function getKnowledge({ businessId, agentId }) {
  await getAgent({ businessId, agentId });
  return (
    (await KnowledgeBase.findOne({ businessId, agentId }).lean()) || {
      businessId,
      agentId,
      items: [],
    }
  );
}

export async function saveKnowledge({ businessId, agentId, items }) {
  await getAgent({ businessId, agentId });
  const now = new Date();
  const normalizedItems = items.map((item) => ({
    ...item,
    approvedAt: item.status === "approved" ? item.approvedAt || now : null,
  }));

  return KnowledgeBase.findOneAndUpdate(
    { businessId, agentId },
    { $set: { items: normalizedItems } },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
}

export async function previewAgent({ businessId, agentId }) {
  const agent = await getAgent({ businessId, agentId });
  const knowledge = await getKnowledge({ businessId, agentId });
  const approvedItems = knowledge.items.filter(
    (item) => item.status === "approved",
  );

  return {
    agent: {
      id: agent._id,
      name: agent.name,
      status: agent.status,
      configurationComplete: agent.configurationComplete,
      routingReady: agent.routingReady,
    },
    instructions: buildInstructions(agent.configuration, approvedItems),
    approvedKnowledge: approvedItems,
  };
}

export async function activateAgent({ businessId, agentId }) {
  const agent = await getAgent({ businessId, agentId });
  if (!agent.configurationComplete) {
    throw new AgentError(
      "CONFIGURATION_INCOMPLETE",
      "Complete the receptionist configuration before activation.",
      409,
    );
  }
  if (!agent.routingReady) {
    throw new AgentError(
      "ROUTING_NOT_READY",
      "Phone routing is not ready. Complete telephony setup first.",
      409,
    );
  }
  if (agent.status !== "testing") {
    throw new AgentError(
      "TEST_CALL_REQUIRED",
      "A provider-authorized test call is required before activation.",
      409,
    );
  }
  const latestTest = await VoiceTestCall.findOne({ businessId, agentId })
    .sort({ createdAt: -1 })
    .lean();
  if (!latestTest || latestTest.status !== "completed") {
    throw new AgentError(
      "SUCCESSFUL_TEST_CALL_REQUIRED",
      "Complete a successful test call before activation.",
      409,
    );
  }

  agent.status = "active";
  await agent.save();
  return agent;
}

export async function syncAgentWithVoiceProvider({ businessId, agentId, adapter }) {
  const agent = await getAgent({ businessId, agentId });
  if (!agent.configurationComplete) {
    throw new AgentError("CONFIGURATION_INCOMPLETE", "Complete the receptionist configuration before syncing.", 409);
  }
  const knowledge = await getKnowledge({ businessId, agentId });
  const payload = buildVapiAssistant(agent, knowledge.items.filter((item) => item.status === "approved"));
  try {
    const saved = agent.provider?.assistantId
      ? await adapter.updateAssistant(agent.provider.assistantId, payload)
      : await adapter.createAssistant(payload);
    if (!saved?.id) throw new AgentError("VOICE_PROVIDER_INVALID_RESPONSE", "The voice provider returned an incomplete assistant response.", 502);
    agent.provider = { name: "vapi", assistantId: saved.id, syncedAt: new Date(), lastSyncError: "" };
    await agent.save();
    return agent;
  } catch (error) {
    if (agent.provider) {
      agent.provider.lastSyncError = error.code || "VOICE_PROVIDER_ERROR";
      await agent.save();
    }
    throw error;
  }
}

export async function startVoiceTestCall({ businessId, agentId, destination, phoneNumberId, adapter }) {
  const agent = await getAgent({ businessId, agentId });
  if (!agent.configurationComplete) throw new AgentError("CONFIGURATION_INCOMPLETE", "Complete the receptionist configuration before starting a test call.", 409);
  if (!agent.provider?.assistantId) throw new AgentError("ASSISTANT_NOT_SYNCED", "Sync the receptionist with the voice provider first.", 409);
  if (!phoneNumberId) throw new AgentError("TEST_NUMBER_NOT_CONFIGURED", "A provider phone number is not configured for test calls.", 503);
  const attempt = await VoiceTestCall.create({
    businessId,
    agentId,
    provider: "vapi",
    destinationLast4: destination.slice(-4),
    status: "initiating",
  });
  try {
    const call = await adapter.createCall({
      assistantId: agent.provider.assistantId,
      phoneNumberId: agent.provider?.phoneNumberId || phoneNumberId,
      customer: { number: destination },
      name: "First Ring Support receptionist test",
    });
    if (!call?.id) throw new AgentError("VOICE_PROVIDER_INVALID_RESPONSE", "The voice provider returned an incomplete call response.", 502);
    attempt.providerCallId = call.id;
    attempt.status = normalizeCallStatus(call.status, call);
    attempt.startedAt = call.startedAt ? new Date(call.startedAt) : new Date();
    await attempt.save();
    agent.status = "testing";
    await agent.save();
    return attempt;
  } catch (error) {
    attempt.status = "failed";
    attempt.failureCode = error.code || "VOICE_PROVIDER_ERROR";
    attempt.endedAt = new Date();
    await attempt.save();
    throw error;
  }
}

export async function refreshVoiceTestCall({ businessId, agentId, testCallId, adapter }) {
  const attempt = await VoiceTestCall.findOne({ _id: testCallId, businessId, agentId });
  if (!attempt) throw new AgentError("TEST_CALL_NOT_FOUND", "Test call not found.", 404);
  if (!attempt.providerCallId || ["completed", "failed"].includes(attempt.status)) return attempt;
  const call = await adapter.getCall(attempt.providerCallId);
  attempt.status = normalizeCallStatus(call.status, call);
  if (call.startedAt) attempt.startedAt = new Date(call.startedAt);
  if (call.endedAt) attempt.endedAt = new Date(call.endedAt);
  if (attempt.status === "failed") attempt.failureCode = safeFailureCode(call.endedReason);
  await attempt.save();
  return attempt;
}

function buildVapiAssistant(agent, approvedItems) {
  const payload = {
    name: agent.name,
    firstMessage: agent.configuration.identity.greeting,
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [{ role: "system", content: buildInstructions(agent.configuration, approvedItems) }],
    },
  };
  const voiceName = agent.configuration.identity.voiceName?.trim();
  if (voiceName) payload.voice = { provider: "vapi", voiceId: voiceName };
  return payload;
}

function normalizeCallStatus(status, call = {}) {
  if (["scheduled", "queued", "ringing", "in-progress", "forwarding"].includes(status)) return status;
  if (status === "ended") {
    const messages = call.messages || call.artifact?.messages || [];
    const roles = new Set(messages.map((message) => message.role));
    return roles.has("assistant") && roles.has("user") ? "completed" : "failed";
  }
  return "failed";
}

function safeFailureCode(reason) {
  if (typeof reason !== "string") return "CALL_FAILED";
  return reason.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 80) || "CALL_FAILED";
}

function isConfigurationComplete(configuration) {
  const identity = configuration.identity || {};
  const context = configuration.businessContext || {};
  return Boolean(
    identity.name?.trim() &&
      identity.language?.trim() &&
      identity.greeting?.trim() &&
      identity.disclosure?.trim() &&
      identity.style &&
      context.description?.trim(),
  );
}

function buildInstructions(configuration, approvedItems) {
  const identity = configuration.identity || {};
  const context = configuration.businessContext || {};
  const knowledgeLines = approvedItems.map(
    (item) => `- ${item.title}: ${item.content}`,
  );

  return [
    `You are ${identity.name || "the business receptionist"}.`,
    `Language: ${identity.language || "English"}.`,
    `Communication style: ${identity.style || "professional"}.`,
    `Business context: ${context.description || "Not provided."}`,
    `Greeting: ${identity.greeting || "Not provided."}`,
    `Disclosure: ${identity.disclosure || "Not provided."}`,
    "Use only the approved knowledge below. If an answer is not approved, clarify or escalate.",
    ...knowledgeLines,
  ].join("\n");
}
