import { Router } from "express";

import { Business, Invitation, Membership } from "../../models/index.js";
import { csrfProtection, requireAuth } from "../auth/authMiddleware.js";
import { BusinessError } from "./businessErrors.js";
import {
  requireBusinessContext,
  requirePermission,
} from "./businessMiddleware.js";
import {
  acceptInvitation,
  createBusiness,
  activateOnboarding,
  getOnboarding,
  inviteMember,
  listBusinesses,
  removeMember,
  revokeInvitation,
  selectBusiness,
  saveOnboardingStep,
  updateBusiness,
  updateHours,
  updateMember,
} from "./businessService.js";
import {
  validateBusiness,
  validateBusinessUpdate,
  validateHours,
  validateInvitation,
  validateMemberUpdate,
  validateOnboardingStep,
} from "./businessValidation.js";

export function createBusinessRoutes({ emailAdapter }) {
  const router = Router();

  router.use(requireAuth);

  router.get("/", async (req, res, next) => {
    try {
      const businesses = await listBusinesses(req.user._id);
      res.json({
        data: {
          businesses,
          activeBusinessId: req.session.activeBusinessId || null,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/", csrfProtection, async (req, res, next) => {
    try {
      const validation = validateBusiness(req.body || {});
      if (validation.errors.length > 0) {
        throw validationError(validation.errors);
      }

      const business = await createBusiness({
        userId: req.user._id,
        input: validation.value,
      });
      await setActiveBusiness(req, business._id);
      res.status(201).json({ data: { business } });
    } catch (error) {
      next(error);
    }
  });

  router.post("/current/select", csrfProtection, async (req, res, next) => {
    try {
      const businessId = req.body?.businessId;
      if (!businessId) {
        throw validationError([
          { field: "businessId", message: "Business ID is required." },
        ]);
      }
      await selectBusiness({
        userId: req.user._id,
        businessId,
      });
      await setActiveBusiness(req, businessId);
      res.json({ data: { activeBusinessId: businessId } });
    } catch (error) {
      next(error);
    }
  });

  router.post("/invitations/accept", csrfProtection, async (req, res, next) => {
    try {
      const token = req.body?.token;
      if (!token) {
        throw validationError([
          { field: "token", message: "Invitation token is required." },
        ]);
      }
      const invitation = await acceptInvitation({
        token,
        user: req.user,
      });
      await setActiveBusiness(req, invitation.businessId);
      res.json({
        data: {
          accepted: true,
          businessId: invitation.businessId,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.use("/current", requireBusinessContext);

  router.get("/current", async (req, res, next) => {
    try {
      const business = await Business.findById(
        req.businessMembership.businessId,
      );
      if (!business) {
        throw new BusinessError(
          "BUSINESS_NOT_FOUND",
          "Business not found.",
          404,
        );
      }
      res.json({
        data: {
          business,
          membership: {
            role: req.businessMembership.role,
            status: req.businessMembership.status,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch(
    "/current",
    csrfProtection,
    requirePermission("business.update"),
    async (req, res, next) => {
      try {
        const validation = validateBusinessUpdate(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const business = await updateBusiness(
          req.businessMembership.businessId,
          validation.value,
        );
        res.json({ data: { business } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get("/current/hours", async (req, res, next) => {
    try {
      const business = await Business.findById(
        req.businessMembership.businessId,
      );
      res.json({ data: { hours: business?.operatingHours || [] } });
    } catch (error) {
      next(error);
    }
  });

  router.get("/current/onboarding", async (req, res, next) => {
    try {
      const onboarding = await getOnboarding(req.businessMembership.businessId);
      res.json({ data: onboarding });
    } catch (error) {
      next(error);
    }
  });

  router.put(
    "/current/onboarding/:step",
    csrfProtection,
    requirePermission("business.update"),
    async (req, res, next) => {
      try {
        const step = req.params.step;
        const validSteps = [
          "businessProfile",
          "hours",
          "knowledge",
          "receptionist",
          "phone",
          "jobber",
          "testCall",
        ];
        if (!validSteps.includes(step)) {
          throw validationError([
            { field: "step", message: "Unknown onboarding step." },
          ]);
        }

        const validation = validateOnboardingStep(step, req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const onboarding = await saveOnboardingStep({
          businessId: req.businessMembership.businessId,
          actorId: req.user._id,
          step,
          value: validation.value,
        });
        res.json({ data: onboarding });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/current/onboarding/activate",
    csrfProtection,
    requirePermission("business.update"),
    async (req, res, next) => {
      try {
        const business = await activateOnboarding({
          businessId: req.businessMembership.businessId,
          actorId: req.user._id,
        });
        res.json({ data: { business } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.put(
    "/current/hours",
    csrfProtection,
    requirePermission("business.update"),
    async (req, res, next) => {
      try {
        const validation = validateHours(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const business = await updateHours(
          req.businessMembership.businessId,
          validation.value.hours,
        );
        res.json({ data: { hours: business.operatingHours } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/current/members",
    requirePermission("members.read"),
    async (req, res, next) => {
      try {
        const members = await Membership.find({
          businessId: req.businessMembership.businessId,
          status: { $ne: "removed" },
        })
          .populate("userId", "email firstName lastName")
          .lean();
        res.json({ data: { members } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/current/members/:membershipId",
    csrfProtection,
    requirePermission("members.update"),
    async (req, res, next) => {
      try {
        const validation = validateMemberUpdate(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const membership = await updateMember({
          businessId: req.businessMembership.businessId,
          membershipId: req.params.membershipId,
          actorId: req.user._id,
          input: validation.value,
        });
        res.json({ data: { membership } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.delete(
    "/current/members/:membershipId",
    csrfProtection,
    requirePermission("members.remove"),
    async (req, res, next) => {
      try {
        const membership = await removeMember({
          businessId: req.businessMembership.businessId,
          membershipId: req.params.membershipId,
          actorId: req.user._id,
        });
        res.json({ data: { membership } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/current/invitations",
    requirePermission("members.read"),
    async (req, res, next) => {
      try {
        const invitations = await Invitation.find({
          businessId: req.businessMembership.businessId,
          status: "pending",
        })
          .select("-tokenHash")
          .lean();
        res.json({ data: { invitations } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/current/invitations",
    csrfProtection,
    requirePermission("members.invite"),
    async (req, res, next) => {
      try {
        const validation = validateInvitation(req.body || {});
        if (validation.errors.length > 0) {
          throw validationError(validation.errors);
        }
        const result = await inviteMember({
          businessId: req.businessMembership.businessId,
          actorId: req.user._id,
          ...validation.value,
        });
        await emailAdapter.sendInvitation({
          to: result.invitation.email,
          token: result.token,
        });
        res.status(201).json({
          data: {
            invitation: result.invitation.toJSON(),
          },
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/current/invitations/:invitationId/revoke",
    csrfProtection,
    requirePermission("members.invite"),
    async (req, res, next) => {
      try {
        const invitation = await revokeInvitation({
          businessId: req.businessMembership.businessId,
          invitationId: req.params.invitationId,
          actorId: req.user._id,
        });
        res.json({ data: { invitation } });
      } catch (error) {
        next(error);
      }
    },
  );

  router.use((error, _req, res, next) => {
    if (error instanceof BusinessError) {
      res.status(error.status).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      });
      return;
    }
    next(error);
  });

  return router;
}

function validationError(details) {
  return new BusinessError(
    "VALIDATION_ERROR",
    "The request could not be completed.",
    400,
    details,
  );
}

async function setActiveBusiness(req, businessId) {
  req.session.activeBusinessId = businessId.toString();
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}
