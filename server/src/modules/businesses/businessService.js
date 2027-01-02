import {
  AuditLog,
  Business,
  Invitation,
  Membership,
  User,
} from "../../models/index.js";
import { createToken, hashToken } from "../../utils/tokens.js";
import { BusinessError } from "./businessErrors.js";

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createBusiness({ userId, input }) {
  const business = await Business.create({
    ...input,
    createdBy: userId,
  });

  try {
    await Membership.create({
      businessId: business._id,
      userId,
      role: "business_owner",
      status: "active",
    });
  } catch (error) {
    await Business.deleteOne({ _id: business._id });
    throw error;
  }

  await writeAudit({
    businessId: business._id,
    actorId: userId,
    action: "business.created",
    targetType: "business",
    targetId: business._id,
  });

  return business;
}

export async function listBusinesses(userId) {
  const memberships = await Membership.find({
    userId,
    status: "active",
  }).lean();
  const businessIds = memberships.map((membership) => membership.businessId);
  const businesses = await Business.find({ _id: { $in: businessIds } }).lean();

  return memberships.map((membership) => ({
    ...businesses.find(
      (business) =>
        business._id.toString() === membership.businessId.toString(),
    ),
    membership: {
      role: membership.role,
      status: membership.status,
    },
  }));
}

export async function selectBusiness({ userId, businessId }) {
  const membership = await Membership.findOne({
    businessId,
    userId,
    status: "active",
  });
  if (!membership) {
    throw new BusinessError(
      "BUSINESS_ACCESS_DENIED",
      "You do not have access to this business.",
      403,
    );
  }
  return membership;
}

export async function updateBusiness(businessId, input) {
  const business = await Business.findById(businessId);
  if (!business) {
    throw new BusinessError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }

  const allowedFields = [
    "name",
    "timezone",
    "address",
    "serviceAreas",
    "operatingHours",
  ];
  for (const field of allowedFields) {
    if (input[field] !== undefined) {
      business[field] = input[field];
    }
  }
  await business.save();
  return business;
}

export async function updateHours(businessId, hours) {
  const business = await Business.findById(businessId);
  if (!business) {
    throw new BusinessError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }

  business.operatingHours = hours;
  await business.save();
  return business;
}

export async function getOnboarding(businessId) {
  const business = await Business.findById(businessId);
  if (!business) {
    throw new BusinessError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }
  return {
    draft: business.onboardingDraft,
    progress: business.onboardingProgress,
  };
}

export async function saveOnboardingStep({ businessId, actorId, step, value }) {
  const business = await Business.findById(businessId);
  if (!business) {
    throw new BusinessError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }

  business.onboardingDraft[step] = value;
  business.onboardingProgress[step] = true;

  if (step === "businessProfile") {
    business.name = value.name;
    business.timezone = value.timezone || "America/New_York";
    business.address = value.address || {};
    business.serviceAreas = value.serviceAreas || [];
  }
  if (step === "hours") {
    business.operatingHours = value.operatingHours || [];
  }
  if (step === "testCall") {
    business.onboardingProgress.testCall = false;
  }

  await business.save();
  await writeAudit({
    businessId,
    actorId,
    action: `onboarding.${step}.saved`,
    targetType: "business",
    targetId: business._id,
  });

  return {
    draft: business.onboardingDraft,
    progress: business.onboardingProgress,
  };
}

export async function activateOnboarding({ businessId, actorId }) {
  const business = await Business.findById(businessId);
  if (!business) {
    throw new BusinessError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }

  const requiredSteps = [
    "businessProfile",
    "hours",
    "knowledge",
    "receptionist",
    "phone",
    "testCall",
  ];
  const incomplete = requiredSteps.filter(
    (step) => !business.onboardingProgress[step],
  );
  if (incomplete.length > 0) {
    throw new BusinessError(
      "ONBOARDING_INCOMPLETE",
      "Complete the required setup and test call before activation.",
      409,
      incomplete.map((step) => ({ field: step })),
    );
  }

  business.onboardingProgress.activated = true;
  business.status = "active";
  await business.save();
  await writeAudit({
    businessId,
    actorId,
    action: "onboarding.activated",
    targetType: "business",
    targetId: business._id,
  });
  return business;
}

export async function inviteMember({ businessId, actorId, email, role }) {
  const existingUser = await User.findOne({ email });
  const existingMembership = existingUser
    ? await Membership.findOne({
        businessId,
        userId: existingUser._id,
        status: "active",
      })
    : null;

  if (existingMembership) {
    throw new BusinessError(
      "MEMBER_EXISTS",
      "This user is already a member of the business.",
      409,
    );
  }

  const token = createToken();
  const invitation = await Invitation.findOneAndUpdate(
    { businessId, email },
    {
      $set: {
        role,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
        invitedBy: actorId,
        status: "pending",
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  ).select("+tokenHash");

  await writeAudit({
    businessId,
    actorId,
    action: "member.invited",
    targetType: "invitation",
    targetId: invitation._id,
    metadata: { email, role },
  });

  return { invitation, token };
}

export async function revokeInvitation({ businessId, invitationId, actorId }) {
  const invitation = await Invitation.findOneAndUpdate(
    { _id: invitationId, businessId, status: "pending" },
    { $set: { status: "revoked" } },
    { new: true },
  );
  if (!invitation) {
    throw new BusinessError(
      "INVITATION_NOT_FOUND",
      "Invitation not found.",
      404,
    );
  }

  await writeAudit({
    businessId,
    actorId,
    action: "member.invitation_revoked",
    targetType: "invitation",
    targetId: invitation._id,
  });
  return invitation;
}

export async function acceptInvitation({ token, user }) {
  const invitation = await Invitation.findOne({
    tokenHash: hashToken(token),
    status: "pending",
    expiresAt: { $gt: new Date() },
  });
  if (!invitation) {
    throw new BusinessError(
      "INVALID_OR_EXPIRED_TOKEN",
      "This invitation is invalid or has expired.",
      400,
    );
  }
  if (invitation.email !== user.email) {
    throw new BusinessError(
      "INVITATION_EMAIL_MISMATCH",
      "This invitation was sent to a different account.",
      403,
    );
  }

  await Membership.findOneAndUpdate(
    { businessId: invitation.businessId, userId: user._id },
    {
      $set: {
        role: invitation.role,
        status: "active",
        invitedBy: invitation.invitedBy,
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  invitation.status = "accepted";
  await invitation.save();

  await writeAudit({
    businessId: invitation.businessId,
    actorId: user._id,
    action: "member.invitation_accepted",
    targetType: "invitation",
    targetId: invitation._id,
  });

  return invitation;
}

export async function updateMember({
  businessId,
  membershipId,
  actorId,
  input,
}) {
  const target = await Membership.findOne({
    _id: membershipId,
    businessId,
  });
  if (!target) {
    throw new BusinessError("MEMBER_NOT_FOUND", "Member not found.", 404);
  }
  if (target.role === "business_owner") {
    throw new BusinessError(
      "OWNER_CANNOT_CHANGE",
      "The business owner cannot be changed.",
      403,
    );
  }

  if (input.role) target.role = input.role;
  if (input.status) target.status = input.status;
  await target.save();

  await writeAudit({
    businessId,
    actorId,
    action: "member.updated",
    targetType: "membership",
    targetId: target._id,
    metadata: input,
  });
  return target;
}

export async function removeMember({ businessId, membershipId, actorId }) {
  const target = await Membership.findOne({
    _id: membershipId,
    businessId,
  });
  if (!target) {
    throw new BusinessError("MEMBER_NOT_FOUND", "Member not found.", 404);
  }
  if (target.role === "business_owner") {
    throw new BusinessError(
      "OWNER_CANNOT_REMOVE",
      "The business owner cannot be removed.",
      403,
    );
  }

  target.status = "removed";
  await target.save();
  await writeAudit({
    businessId,
    actorId,
    action: "member.removed",
    targetType: "membership",
    targetId: target._id,
  });
  return target;
}

async function writeAudit(entry) {
  await AuditLog.create(entry);
}
