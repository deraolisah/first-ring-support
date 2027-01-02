import mongoose from "mongoose";

const voiceTestCallSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agent",
      required: true,
    },
    provider: { type: String, enum: ["vapi"], required: true },
    providerCallId: { type: String, trim: true },
    destinationLast4: { type: String, trim: true, maxlength: 4, default: "" },
    status: {
      type: String,
      enum: ["initiating", "scheduled", "queued", "ringing", "in-progress", "forwarding", "completed", "failed"],
      default: "initiating",
    },
    failureCode: { type: String, trim: true, maxlength: 80, default: "" },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

voiceTestCallSchema.index({ businessId:  1, agentId: 1, createdAt: -1 });
voiceTestCallSchema.index(
  { provider: 1, providerCallId: 1 },
  { unique: true, partialFilterExpression: { providerCallId: { $type: "string" } } },
);

export const VoiceTestCall = mongoose.model("VoiceTestCall", voiceTestCallSchema);
