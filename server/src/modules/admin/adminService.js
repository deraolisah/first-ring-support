import { Business, Membership, User } from "../../models/index.js";
import { AdminError } from "./adminErrors.js";

export async function getDashboard() {
  const [
    businessCount,
    userCount,
    activeMembershipCount,
    businessStatusCounts,
    recentBusinesses,
    recentUsers,
  ] = await Promise.all([
    Business.countDocuments(),
    User.countDocuments(),
    Membership.countDocuments({ status: "active" }),
    Business.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Business.find()
      .populate("createdBy", "email firstName lastName")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  return {
    totals: {
      businesses: businessCount,
      users: userCount,
      activeMemberships: activeMembershipCount,
    },
    businessesByStatus: Object.fromEntries(
      businessStatusCounts.map(({ _id, count }) => [_id, count]),
    ),
    recentBusinesses,
    recentUsers,
  };
}

export async function listBusinesses({ page, limit, q, status }) {
  const filter = {};
  if (q) {
    filter.name = { $regex: escapeRegex(q), $options: "i" };
  }
  if (status) {
    filter.status = status;
  }

  const [businesses, total] = await Promise.all([
    Business.find(filter)
      .populate("createdBy", "email firstName lastName")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Business.countDocuments(filter),
  ]);

  return {
    businesses,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function listUsers({ page, limit, q, platformRole }) {
  const filter = {};
  if (q) {
    const expression = escapeRegex(q);
    filter.$or = [
      { email: { $regex: expression, $options: "i" } },
      { firstName: { $regex: expression, $options: "i" } },
      { lastName: { $regex: expression, $options: "i" } },
    ];
  }
  if (platformRole === "none") {
    filter.platformRole = null;
  } else if (platformRole) {
    filter.platformRole = platformRole;
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const membershipCounts = await Membership.aggregate([
    {
      $match: {
        userId: { $in: users.map(({ _id }) => _id) },
        status: { $ne: "removed" },
      },
    },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  const countByUser = new Map(
    membershipCounts.map(({ _id, count }) => [_id.toString(), count]),
  );

  return {
    users: users.map((user) => ({
      ...user,
      membershipCount: countByUser.get(user._id.toString()) || 0,
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

export async function updateBusinessStatus(businessId, status) {
  const business = await Business.findByIdAndUpdate(
    businessId,
    { status },
    { new: true, runValidators: true },
  );
  if (!business) {
    throw new AdminError("BUSINESS_NOT_FOUND", "Business not found.", 404);
  }
  return business;
}

export async function updateUserPlatformRole({
  userId,
  platformRole,
  actorId,
}) {
  if (userId === actorId && platformRole === null) {
    throw new AdminError(
      "SELF_ROLE_CHANGE_DENIED",
      "The current super admin cannot remove their own platform role.",
      403,
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { platformRole },
    { new: true, runValidators: true },
  );
  if (!user) {
    throw new AdminError("USER_NOT_FOUND", "User not found.", 404);
  }
  return user;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
