import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: [
        "business_owner",
        "business_admin",
        "manager",
        "staff",
        "read_only",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "invited", "suspended", "removed"],
      default: "active",
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    lastActiveAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

membershipSchema.index(
  { businessId: 1, userId: 1 },
  { unique: true, name: "unique_business_member" },
);
membershipSchema.index(
  { businessId: 1, status: 1, role: 1 },
  { name: "business_member_access" },
);

export const Membership = mongoose.model("Membership", membershipSchema);
