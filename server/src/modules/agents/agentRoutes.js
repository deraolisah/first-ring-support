import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
import { Router } from "express";

import { csrfProtection, requireAuth } from "../auth/authMiddleware.js";
import {
  requireBusinessContext,
  requirePermission,
} from "../businesses/businessMiddleware.js";
import { AgentError } from "./agentErrors.js";
import { VapiProviderError } from "../../providers/vapi/vapiErrors.js";
import {
  activateAgent,
  createAgent,
  getAgent,
  getKnowledge,
  listAgents,
  previewAgent,
  saveKnowledge,
  syncAgentWithVoiceProvider,
  startVoiceTestCall,
  refreshVoiceTestCall,
  updateAgentConfiguration,
} from "./agentService.js";
import {
  validateAgentConfiguration,
  validateAgentCreate,
  validateKnowledge,
} from "./agentValidation.js";

export function createAgentRoutes({ vapiAdapter, testPhoneNumberId } = {}) {
  const router = Router();
  const testCallLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });

  router.use(requireAuth, requireBusinessContext);

  router.get("/", requirePermission("agents.read"), async (req, res, next) => {
    try {
      const agents = await listAgents(req.businessMembership.businessId);
      res.json({ data: { agents } });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    "/",
    csrfProtection,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        const validation = validateAgentCreate(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const agent = await createAgent({
          businessId: req.businessMembership.businessId,
          ...validation.value,
        });
        res.status(201).json({ data: { agent } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/:agentId",
    requirePermission("agents.read"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const agent = await getAgent({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
        });
        res.json({ data: { agent } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/:agentId",
    csrfProtection,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const validation = validateAgentConfiguration(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const agent = await updateAgentConfiguration({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
          configuration: validation.value,
        });
        res.json({ data: { agent } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/:agentId/knowledge",
    requirePermission("agents.read"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const knowledge = await getKnowledge({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
        });
        res.json({ data: knowledge });
      } catch (error) {
        next(error);
      }
    },
  );

  router.put(
    "/:agentId/knowledge",
    csrfProtection,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const validation = validateKnowledge(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const knowledge = await saveKnowledge({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
          ...validation.value,
        });
        res.json({ data: { knowledge } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/:agentId/preview",
    requirePermission("agents.read"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const preview = await previewAgent({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
        });
        res.json({ data: preview });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/:agentId/sync",
    csrfProtection,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const agent = await syncAgentWithVoiceProvider({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
          adapter: vapiAdapter,
        });
        res.json({ data: { agent } });
      } catch (error) { next(error); }
    },
  );

  router.post(
    "/:agentId/test-calls",
    csrfProtection,
    testCallLimiter,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const destination = validateTestDestination(req.body?.destination);
        const testCall = await startVoiceTestCall({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
          destination,
          phoneNumberId: testPhoneNumberId,
          adapter: vapiAdapter,
        });
        res.status(202).json({ data: { testCall } });
      } catch (error) { next(error); }
    },
  );

  router.get(
    "/:agentId/test-calls/:testCallId",
    requirePermission("agents.read"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        validateObjectId(req.params.testCallId, "testCallId");
        const testCall = await refreshVoiceTestCall({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
          testCallId: req.params.testCallId,
          adapter: vapiAdapter,
        });
        res.json({ data: { testCall } });
      } catch (error) { next(error); }
    },
  );

  router.post(
    "/:agentId/activate",
    csrfProtection,
    requirePermission("agents.update"),
    async (req, res, next) => {
      try {
        validateObjectId(req.params.agentId, "agentId");
        const agent = await activateAgent({
          businessId: req.businessMembership.businessId,
          agentId: req.params.agentId,
        });
        res.json({ data: { agent } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.use((error, _req, res, next) => {
    if (error instanceof AgentError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      });
      return;
    }
    if (error instanceof VapiProviderError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message, details: [] } });
      return;
    }
    next(error);
  });

  return router;
}

function validateTestDestination(value) {
  const normalized = typeof value === "string" ? value.replace(/[ ()-]/g, "") : "";
  const e164 = /^\+1\d{10}$/.test(normalized) ? normalized : /^\d{10}$/.test(normalized) ? `+1${normalized}` : "";
  if (!e164) throw validationError([{ field: "destination", message: "Enter a valid US phone number." }]);
  return e164;
}

function validateObjectId(value, field) {
  if (!mongoose.isValidObjectId(value)) {
    throw validationError([{ field, message: `${field} is invalid.` }]);
  }
}

function validationError(details) {
  return new AgentError(
    "VALIDATION_ERROR",
    "The request could not be completed.",
    400,
    details,
  );
}
