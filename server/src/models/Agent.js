import mongoose from "mongoose";


const escalationSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    destinations: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    fallbackMessage: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { _id: false },
);

const bookingPolicySchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ["disabled", "availability_only", "confirm_after_backend"],
      default: "disabled",
    },
    requireCallerName: { type: Boolean, default: true },
    requirePhone: { type: Boolean, default: true },
  },
  { _id: false },
);

const configurationSchema = new mongoose.Schema(
  {
    identity: {
      name: { type: String, trim: true, maxlength: 120, default: "" },
      language: {
        type: String,
        trim: true,
        maxlength: 40,
        default: "English",
      },
      voiceName: { type: String, trim: true, maxlength: 120, default: "" },
      greeting: { type: String, trim: true, maxlength: 500, default: "" },
      disclosure: {
        type: String,
        trim: true,
        maxlength: 500,
        default: "",
      },
      style: {
        type: String,
        enum: ["professional", "friendly", "concise"],
        default: "professional",
      },
    },
    businessContext: {
      description: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },
      services: {
        type: [{ type: String, trim: true, maxlength: 160 }],
        default: [],
      },
      serviceAreas: {
        type: [{ type: String, trim: true, maxlength: 120 }],
        default: [],
      },
    },
    requiredFields: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: ["caller_name", "phone", "service_need"],
    },
    prohibitedActions: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    escalation: {
      type: escalationSchema,
      default: () => ({}),
    },
    bookingPolicy: {
      type: bookingPolicySchema,
      default: () => ({}),
    },
  },
  { _id: false },
);

const agentSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: ["draft", "configuring", "testing", "active", "paused", "error"],
      default: "draft",
    },
    configuration: {
      type: configurationSchema,
      default: () => ({}),
    },
    configurationComplete: {
      type: Boolean,
      default: false,
    },
    routingReady: {
      type: Boolean,
      default: false,
    },
    provider: {
      name: { type: String, enum: ["vapi"], default: undefined },
      assistantId: { type: String, trim: true, default: "" },
      phoneNumberId: { type: String, trim: true, default: "" },
      syncedAt: { type: Date, default: null },
      lastSyncError: { type: String, trim: true, maxlength: 240, default: "" },
    },
  },
  {
    timestamps: true,
  },
);

agentSchema.index(
  { businessId: 1, name: 1 },
  { unique: true, name: "unique_business_agent_name" },
);
agentSchema.index(
  { businessId: 1, status: 1 },
  { name: "business_agent_status" },
);

export const Agent = mongoose.model("Agent", agentSchema);
