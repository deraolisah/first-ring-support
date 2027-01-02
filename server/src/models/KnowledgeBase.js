import mongoose from "mongoose";

const knowledgeItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["service", "faq", "policy", "price", "hours", "area"],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ["draft", "approved"],
      default: "draft",
    },
    amountMinor: {
      type: Number,
      min: 0,
      default: null,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: "USD",
    },
    source: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const knowledgeBaseSchema = new mongoose.Schema(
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
    items: {
      type: [knowledgeItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

knowledgeBaseSchema.index(
  { businessId: 1, agentId: 1 },
  { unique: true, name: "unique_agent_knowledge_base" },
);

export const KnowledgeBase = mongoose.model(
  "KnowledgeBase",
  knowledgeBaseSchema,
);
