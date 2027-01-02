import mongoose from "mongoose";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { Router } from "express";

import { csrfProtection, requireAuth } from "../auth/authMiddleware.js";
import { requireBusinessContext, requirePermission } from "../businesses/businessMiddleware.js";
import { PhoneNumberError } from "./phoneNumberErrors.js";
import { TwilioProviderError } from "../../providers/twilio/twilioErrors.js";
import { VapiProviderError } from "../../providers/vapi/vapiErrors.js";
import {
  listPhoneNumbers,
  listForwardingSetups,
  purchasePhoneNumber,
  recordForwardingTest,
  refreshPhoneNumberStatus,
  retryPhoneNumberImport,
  searchPhoneNumbers,
  startForwardingSetup,
  updateForwardingChecklist,
} from "./phoneNumberService.js";

export function createPhoneNumberRoutes({ twilioAdapter, vapiAdapter, twilioAccountSid, twilioAuthToken } = {}) {
  const router = Router();
  const searchLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });
  const purchaseLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.businessMembership?.businessId
      ? String(req.businessMembership.businessId)
      : ipKeyGenerator(req.ip),
  });
  router.use(requireAuth, requireBusinessContext);

  router.get("/", requirePermission("agents.read"), async (req, res, next) => {
    try {
      const phoneNumbers = await listPhoneNumbers(req.businessMembership.businessId);
      res.json({ data: { phoneNumbers } });
    } catch (error) { next(error); }
  });

  router.get("/forwarding", requirePermission("agents.read"), async (req, res, next) => {
    try {
      const requests = await listForwardingSetups(req.businessMembership.businessId);
      res.json({ data: { requests } });
    } catch (error) { next(error); }
  });

  router.post("/forwarding", csrfProtection, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      const sourceNumber = normalizeUsNumber(req.body?.sourceNumber);
      const targetPhoneNumberId = req.body?.targetPhoneNumberId;
      const carrierName = typeof req.body?.carrierName === "string" ? req.body.carrierName.trim() : "";
      if (carrierName.length > 120) throw new PhoneNumberError("VALIDATION_ERROR", "Carrier name is too long.", 400);
      const connectionRequest = await startForwardingSetup({
        businessId: req.businessMembership.businessId,
        sourceNumber,
        targetPhoneNumberId,
        carrierName,
      });
      res.status(201).json({ data: { connectionRequest } });
    } catch (error) { next(error); }
  });

  router.patch("/forwarding/:requestId/checklist", csrfProtection, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      assertObjectId(req.params.requestId);
      const checklist = req.body?.checklist;
      if (!checklist || typeof checklist !== "object" || Array.isArray(checklist)) {
        throw new PhoneNumberError("VALIDATION_ERROR", "Forwarding checklist updates are required.", 400);
      }
      const keys = ["carrierInstructionsReviewed", "forwardingEnabled"];
      if (Object.keys(checklist).some((key) => !keys.includes(key))) {
        throw new PhoneNumberError("VALIDATION_ERROR", "The checklist contains an unsupported item.", 400);
      }
      for (const key of keys) {
        if (checklist[key] !== undefined && typeof checklist[key] !== "boolean") {
          throw new PhoneNumberError("VALIDATION_ERROR", "Checklist values must be true or false.", 400);
        }
      }
      if (!keys.some((key) => checklist[key] !== undefined)) {
        throw new PhoneNumberError("VALIDATION_ERROR", "Choose a checklist item to update.", 400);
      }
      const connectionRequest = await updateForwardingChecklist({
        businessId: req.businessMembership.businessId,
        requestId: req.params.requestId,
        checklist,
      });
      res.json({ data: { connectionRequest } });
    } catch (error) { next(error); }
  });

  router.post("/forwarding/:requestId/test-report", csrfProtection, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      assertObjectId(req.params.requestId);
      const { outcome, note = "" } = req.body || {};
      if (!["heard_receptionist", "not_reached"].includes(outcome)) {
        throw new PhoneNumberError("VALIDATION_ERROR", "Choose the result of the forwarding test.", 400);
      }
      if (typeof note !== "string" || note.length > 300) {
        throw new PhoneNumberError("VALIDATION_ERROR", "Test notes must be 300 characters or fewer.", 400);
      }
      const connectionRequest = await recordForwardingTest({
        businessId: req.businessMembership.businessId,
        requestId: req.params.requestId,
        outcome,
        note: note.trim(),
      });
      res.json({ data: { connectionRequest } });
    } catch (error) { next(error); }
  });

  router.get("/available", searchLimiter, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      const areaCode = req.query.areaCode || "";
      if (areaCode && !/^\d{3}$/.test(areaCode)) {
        throw new PhoneNumberError("VALIDATION_ERROR", "Enter a three-digit US area code.", 400);
      }
      const numbers = await searchPhoneNumbers({ businessId: req.businessMembership.businessId, areaCode, twilioAdapter });
      res.json({ data: { numbers } });
    } catch (error) { next(error); }
  });

  router.post("/purchase", csrfProtection, purchaseLimiter, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      const phoneNumber = await purchasePhoneNumber({
        businessId: req.businessMembership.businessId,
        phoneNumberId: req.body?.phoneNumberId,
        agentId: req.body?.agentId,
        twilioAdapter,
        vapiAdapter,
        twilioAccountSid,
        twilioAuthToken,
      });
      res.status(phoneNumber.status === "active" ? 201 : 202).json({ data: { phoneNumber } });
    } catch (error) { next(error); }
  });

  router.get("/:phoneNumberId/status", requirePermission("agents.read"), async (req, res, next) => {
    try {
      assertObjectId(req.params.phoneNumberId);
      const phoneNumber = await refreshPhoneNumberStatus({
        businessId: req.businessMembership.businessId,
        phoneNumberId: req.params.phoneNumberId,
        vapiAdapter,
      });
      res.json({ data: { phoneNumber } });
    } catch (error) { next(error); }
  });

  router.post("/:phoneNumberId/import-retry", csrfProtection, purchaseLimiter, requirePermission("phoneNumbers.manage"), async (req, res, next) => {
    try {
      assertObjectId(req.params.phoneNumberId);
      const phoneNumber = await retryPhoneNumberImport({
        businessId: req.businessMembership.businessId,
        phoneNumberId: req.params.phoneNumberId,
        twilioAccountSid,
        twilioAuthToken,
        vapiAdapter,
      });
      res.status(phoneNumber.status === "active" ? 200 : 202).json({ data: { phoneNumber } });
    } catch (error) { next(error); }
  });

  router.use((error, _req, res, next) => {
    if (error instanceof PhoneNumberError || error instanceof TwilioProviderError || error instanceof VapiProviderError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message, details: [] } });
      return;
    }
    next(error);
  });
  return router;
}

function assertObjectId(value) {
  if (!mongoose.isValidObjectId(value)) {
    throw new PhoneNumberError("VALIDATION_ERROR", "Phone number ID is invalid.", 400);
  }
}

function normalizeUsNumber(value) {
  const normalized = typeof value === "string" ? value.replace(/[ ()-]/g, "") : "";
  if (/^\+1\d{10}$/.test(normalized)) return normalized;
  if (/^\d{10}$/.test(normalized)) return `+1${normalized}`;
  throw new PhoneNumberError("VALIDATION_ERROR", "Enter a valid US phone number.", 400);
}
