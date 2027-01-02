import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
    },
    role: {
      type: String,
      enum: ["business_admin", "manager", "staff", "read_only"],
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "revoked", "expired"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

invitationSchema.index(
  { businessId: 1, email: 1 },
  { unique: true, name: "unique_business_invitation" },
);
invitationSchema.index(
  { tokenHash: 1 },
  { unique: true, name: "unique_invitation_token" },
);
invitationSchema.index(
  { businessId: 1, status: 1, expiresAt: 1 },
  { name: "business_invitation_status" },
);

export const Invitation = mongoose.model("Invitation", invitationSchema);
