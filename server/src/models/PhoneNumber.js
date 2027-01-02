import mongoose from "mongoose";

const phoneNumberSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: "Business", required: true },
    agentId: { type: mongoose.Schema.Types.ObjectId, ref: "Agent", default: null },
    number: { type: String, required: true, trim: true, match: /^\+1\d{10}$/ },
    provider: { type: String, enum: ["twilio"], default: "twilio" },
    twilioIncomingSid: { type: String, trim: true, default: "" },
    vapiPhoneNumberId: { type: String, trim: true, default: "" },
    capabilities: {
      voice: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
      mms: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ["available", "reserved", "purchasing", "active", "forwarding_setup", "porting_in_progress", "porting_rejected", "suspended", "released", "error"],
      default: "available",
    },
    provisioningErrorCode: { type: String, trim: true, maxlength: 100, default: "" },
    purchasedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

phoneNumberSchema.index({ businessId: 1, number: 1 }, { unique: true, name: "unique_business_phone_number" });
phoneNumberSchema.index({ businessId: 1, status: 1, createdAt: -1 }, { name: "business_phone_status" });

export const PhoneNumber = mongoose.model("PhoneNumber", phoneNumberSchema);
