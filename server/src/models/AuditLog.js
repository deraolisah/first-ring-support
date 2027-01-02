import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    action: {
      type: String,
      required: true,
      maxlength: 80,
    },
    targetType: {
      type: String,
      required: true,
      maxlength: 80,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

auditLogSchema.index(
  { businessId: 1, createdAt: -1 },
  { name: "business_audit_history" },
);

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
