import mongoose from "mongoose";

import { Agent, PhoneConnectionRequest, PhoneNumber } from "../../models/index.js";
import { PhoneNumberError } from "./phoneNumberErrors.js";

export async function listPhoneNumbers(businessId) {
  return PhoneNumber.find({ businessId }).sort({ createdAt: -1 }).lean();
}

export async function searchPhoneNumbers({ businessId, areaCode, twilioAdapter }) {
  const results = await twilioAdapter.searchUsLocalNumbers({ areaCode, limit: 20 });
  const voiceNumbers = results.filter((item) => item.capabilities.voice && /^\+1\d{10}$/.test(item.number));
  for (const item of voiceNumbers) {
    await PhoneNumber.findOneAndUpdate(
      { businessId, number: item.number },
      { $setOnInsert: { businessId, number: item.number, status: "available", capabilities: item.capabilities } },
      { upsert: true, new: true, runValidators: true },
    );
  }
  const records = await PhoneNumber.find({
    businessId,
    number: { $in: voiceNumbers.map((item) => item.number) },
    status: "available",
  }).lean();
  const recordByNumber = new Map(records.map((record) => [record.number, record]));
  return voiceNumbers.flatMap((item) => {
    const record = recordByNumber.get(item.number);
    return record ? [{ ...record, locality: item.locality, region: item.region }] : [];
  });
}

export async function purchasePhoneNumber({ businessId, phoneNumberId, agentId, twilioAdapter, vapiAdapter, twilioAccountSid, twilioAuthToken }) {
  if (!mongoose.isValidObjectId(phoneNumberId) || !mongoose.isValidObjectId(agentId)) {
    throw new PhoneNumberError("VALIDATION_ERROR", "A valid phone number and receptionist are required.", 400);
  }
  const agent = await Agent.findOne({ _id: agentId, businessId });
  if (!agent) throw new PhoneNumberError("AGENT_NOT_FOUND", "Receptionist not found in this workspace.", 404);
  if (!agent.configurationComplete || !agent.provider?.assistantId) {
    throw new PhoneNumberError("ASSISTANT_NOT_READY", "Complete and sync the receptionist before connecting a phone number.", 409);
  }
  if (!twilioAccountSid || !twilioAuthToken) throw new PhoneNumberError("TWILIO_NOT_CONFIGURED", "Phone purchasing is not configured on the server.", 503);

  const record = await PhoneNumber.findOneAndUpdate(
    { _id: phoneNumberId, businessId, status: "available" },
    { $set: { status: "purchasing", agentId, provisioningErrorCode: "" } },
    { new: true },
  );
  if (!record) throw new PhoneNumberError("NUMBER_NOT_AVAILABLE", "This number is no longer available to purchase. Search again.", 409);

  try {
    const purchased = await twilioAdapter.purchaseNumber(record.number);
    if (!purchased?.sid || purchased.number !== record.number) {
      throw new PhoneNumberError("TWILIO_INVALID_RESPONSE", "Twilio returned an incomplete number purchase response.", 502);
    }
    record.twilioIncomingSid = purchased.sid;
    record.purchasedAt = new Date();
    await record.save();
  } catch (error) {
    record.status = "error";
    record.provisioningErrorCode = error.code || "TWILIO_PURCHASE_FAILED";
    await record.save();
    throw error;
  }

  return importPurchasedNumber({ record, agent, vapiAdapter, twilioAccountSid, twilioAuthToken });
}

export async function retryPhoneNumberImport({ businessId, phoneNumberId, twilioAccountSid, twilioAuthToken, vapiAdapter }) {
  if (!twilioAccountSid || !twilioAuthToken) throw new PhoneNumberError("TWILIO_NOT_CONFIGURED", "Phone provider credentials are not configured on the server.", 503);
  const record = await PhoneNumber.findOne({ _id: phoneNumberId, businessId, status: "error", twilioIncomingSid: { $ne: "" } });
  if (!record) throw new PhoneNumberError("PHONE_NUMBER_NOT_RECOVERABLE", "This number cannot be retried from its current state.", 409);
  const agent = await Agent.findOne({ _id: record.agentId, businessId });
  if (!agent?.provider?.assistantId) throw new PhoneNumberError("ASSISTANT_NOT_READY", "Sync the assigned receptionist before reconnecting this number.", 409);
  record.status = "purchasing";
  record.provisioningErrorCode = "";
  await record.save();
  return importPurchasedNumber({ record, agent, vapiAdapter, twilioAccountSid, twilioAuthToken });
}

export async function refreshPhoneNumberStatus({ businessId, phoneNumberId, vapiAdapter }) {
  const record = await PhoneNumber.findOne({ _id: phoneNumberId, businessId });
  if (!record) throw new PhoneNumberError("PHONE_NUMBER_NOT_FOUND", "Phone number not found.", 404);
  if (!record.vapiPhoneNumberId || record.status !== "purchasing") return record;
  const providerNumber = await vapiAdapter.getPhoneNumber(record.vapiPhoneNumberId);
  if (providerNumber.status === "active") {
    record.status = "active";
    record.provisioningErrorCode = "";
  } else if (providerNumber.status === "blocked") {
    record.status = "error";
    record.provisioningErrorCode = "VAPI_NUMBER_BLOCKED";
  }
  await record.save();
  if (record.status === "active" || record.status === "error") {
    await Agent.updateOne(
      { _id: record.agentId, businessId },
      { $set: { routingReady: record.status === "active", "provider.phoneNumberId": record.status === "active" ? record.vapiPhoneNumberId : "" } },
    );
  }
  return record;
}

export async function startForwardingSetup({ businessId, sourceNumber, targetPhoneNumberId, carrierName = "" }) {
  if (!mongoose.isValidObjectId(targetPhoneNumberId)) {
    throw new PhoneNumberError("VALIDATION_ERROR", "Choose a valid active destination number.", 400);
  }
  const target = await PhoneNumber.findOne({ _id: targetPhoneNumberId, businessId, status: "active" });
  if (!target) throw new PhoneNumberError("ROUTING_NUMBER_NOT_ACTIVE", "Choose a number that is active in this workspace.", 409);
  if (sourceNumber === target.number) throw new PhoneNumberError("SAME_SOURCE_AND_DESTINATION", "The existing number and forwarding destination must be different.", 400);
  const existing = await PhoneConnectionRequest.findOne({ businessId, sourceNumber });
  if (existing?.status === "verified") {
    throw new PhoneNumberError("FORWARDING_ALREADY_VERIFIED", "This number already has a verified forwarding setup.", 409);
  }
  if (existing) {
    existing.targetPhoneNumberId = target._id;
    existing.carrierName = carrierName;
    existing.status = "forwarding_setup";
    existing.checklist = { carrierInstructionsReviewed: false, forwardingEnabled: false };
    existing.testReport = { outcome: "", reportedAt: null, note: "" };
    await existing.save();
    return existing;
  }
  try {
    return await PhoneConnectionRequest.create({ businessId, sourceNumber, targetPhoneNumberId: target._id, carrierName });
  } catch (error) {
    if (error?.code === 11000) throw new PhoneNumberError("FORWARDING_SETUP_EXISTS", "A forwarding setup for this number already exists.", 409);
    throw error;
  }
}

export async function updateForwardingChecklist({ businessId, requestId, checklist }) {
  const request = await PhoneConnectionRequest.findOne({ _id: requestId, businessId });
  if (!request) throw new PhoneNumberError("FORWARDING_SETUP_NOT_FOUND", "Forwarding setup not found.", 404);
  if (request.status === "verified") throw new PhoneNumberError("FORWARDING_ALREADY_VERIFIED", "This forwarding setup is already verified.", 409);
  if (checklist.forwardingEnabled === true && !request.checklist.carrierInstructionsReviewed && checklist.carrierInstructionsReviewed !== true) {
    throw new PhoneNumberError("CARRIER_INSTRUCTIONS_REQUIRED", "Review your carrier’s forwarding instructions before enabling forwarding.", 409);
  }
  if (checklist.carrierInstructionsReviewed !== undefined) request.checklist.carrierInstructionsReviewed = checklist.carrierInstructionsReviewed;
  if (checklist.forwardingEnabled !== undefined) request.checklist.forwardingEnabled = checklist.forwardingEnabled;
  if (checklist.carrierInstructionsReviewed === false) {
    request.checklist.forwardingEnabled = false;
    request.testReport = { outcome: "", reportedAt: null, note: "" };
  }
  request.status = "forwarding_setup";
  await request.save();
  return request;
}

export async function recordForwardingTest({ businessId, requestId, outcome, note = "" }) {
  const request = await PhoneConnectionRequest.findOne({ _id: requestId, businessId });
  if (!request) throw new PhoneNumberError("FORWARDING_SETUP_NOT_FOUND", "Forwarding setup not found.", 404);
  if (request.status === "verified") throw new PhoneNumberError("FORWARDING_ALREADY_VERIFIED", "This forwarding setup is already verified.", 409);
  if (outcome === "heard_receptionist" && (!request.checklist.forwardingEnabled || !request.checklist.carrierInstructionsReviewed)) {
    throw new PhoneNumberError("FORWARDING_CHECKLIST_INCOMPLETE", "Review the carrier instructions and record that forwarding is enabled before submitting a test result.", 409);
  }
  request.testReport = { outcome, reportedAt: new Date(), note };
  request.status = outcome === "heard_receptionist" ? "test_reported" : "forwarding_setup";
  await request.save();
  return request;
}

export async function listForwardingSetups(businessId) {
  return PhoneConnectionRequest.find({ businessId }).sort({ updatedAt: -1 }).lean();
}

async function importPurchasedNumber({ record, agent, vapiAdapter, twilioAccountSid, twilioAuthToken }) {
  try {
    const imported = await vapiAdapter.importTwilioPhoneNumber({
      number: record.number,
      accountSid: twilioAccountSid,
      authToken: twilioAuthToken,
      assistantId: agent.provider.assistantId,
      name: `${agent.name} phone`,
    });
    if (!imported?.id) throw new PhoneNumberError("VAPI_INVALID_RESPONSE", "Vapi returned an incomplete phone number response.", 502);
    record.vapiPhoneNumberId = imported.id;
    record.status = imported.status === "active" ? "active" : imported.status === "blocked" ? "error" : "purchasing";
    if (imported.status === "blocked") record.provisioningErrorCode = "VAPI_NUMBER_BLOCKED";
    record.provisioningErrorCode = "";
    await record.save();
    agent.provider.phoneNumberId = imported.id;
    agent.routingReady = record.status === "active";
    if (!agent.routingReady) agent.provider.phoneNumberId = "";
    await agent.save();
    return record;
  } catch (error) {
    record.status = "error";
    record.provisioningErrorCode = error.code || "VAPI_IMPORT_FAILED";
    await record.save();
    throw error;
  }
}
