import mongoose from "mongoose";

const phoneConnectionRequestSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
    sourceNumber: { type: String, required: true, trim: true, match: /^\+1\d{10}$/ },
    targetPhoneNumberId: { type: mongoose.Schema.Types.ObjectId, ref: "PhoneNumber", required: true },
    connectionType: { type: String, enum: ["forwarding"], default: "forwarding" },
    carrierName: { type: String, trim: true, maxlength: 120, default: "" },
    status: {
      type: String,
      enum: ["forwarding_setup", "test_reported", "verified", "error"],
      default: "forwarding_setup",
    },
    checklist: {
      carrierInstructionsReviewed: { type: Boolean, default: false },
      forwardingEnabled: { type: Boolean, default: false },
    },
    testReport: {
      outcome: { type: String, enum: ["heard_receptionist", "not_reached", ""], default: "" },
      reportedAt: { type: Date, default: null },
      note: { type: String, trim: true, maxlength: 300, default: "" },
    },
  },
  { timestamps: true },
);

phoneConnectionRequestSchema.index(
  { businessId: 1, sourceNumber: 1 },
  { unique: true, name: "unique_business_forwarding_source" },
);
phoneConnectionRequestSchema.index({ businessId: 1, status: 1, createdAt: -1 });

export const PhoneConnectionRequest = mongoose.model("PhoneConnectionRequest", phoneConnectionRequestSchema);
