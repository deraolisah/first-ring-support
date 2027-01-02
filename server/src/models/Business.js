import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 120 },
    line2: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, maxlength: 80 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    country: { type: String, trim: true, uppercase: true, default: "US" },
  },
  { _id: false },
);

const operatingHoursSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ],
      required: true,
    },
    open: { type: String, trim: true },
    close: { type: String, trim: true },
    closed: { type: Boolean, default: false },
  },
  { _id: false },
);

const onboardingProgressSchema = new mongoose.Schema(
  {
    businessProfile: { type: Boolean, default: false },
    hours: { type: Boolean, default: false },
    receptionist: { type: Boolean, default: false },
    phone: { type: Boolean, default: false },
    jobber: { type: Boolean, default: false },
    knowledge: { type: Boolean, default: false },
    testCall: { type: Boolean, default: false },
    activated: { type: Boolean, default: false },
  },
  { _id: false },
);

const onboardingDraftSchema = new mongoose.Schema(
  {
    businessProfile: {
      name: { type: String, trim: true, maxlength: 160 },
      timezone: { type: String, trim: true },
      address: { type: addressSchema, default: () => ({}) },
      serviceAreas: {
        type: [{ type: String, trim: true, maxlength: 120 }],
        default: [],
      },
    },
    hours: {
      operatingHours: {
        type: [operatingHoursSchema],
        default: [],
      },
      holidays: {
        type: [
          {
            date: { type: String, trim: true },
            reason: { type: String, trim: true, maxlength: 120 },
          },
        ],
        default: [],
      },
    },
    knowledge: {
      services: {
        type: [{ type: String, trim: true, maxlength: 160 }],
        default: [],
      },
      faqs: {
        type: [
          {
            question: { type: String, trim: true, maxlength: 300 },
            answer: { type: String, trim: true, maxlength: 1000 },
          },
        ],
        default: [],
      },
      policies: {
        type: [
          {
            name: { type: String, trim: true, maxlength: 120 },
            content: { type: String, trim: true, maxlength: 1000 },
          },
        ],
        default: [],
      },
      prices: {
        type: [
          {
            service: { type: String, trim: true, maxlength: 160 },
            amount: { type: Number, min: 0 },
            currency: {
              type: String,
              trim: true,
              uppercase: true,
              default: "USD",
            },
          },
        ],
        default: [],
      },
    },
    receptionist: {
      identity: { type: String, trim: true, maxlength: 120 },
      greeting: { type: String, trim: true, maxlength: 500 },
      style: { type: String, trim: true, maxlength: 120 },
    },
    phone: {
      path: {
        type: String,
        enum: ["new_number", "forward_existing", "port_existing", null],
        default: null,
      },
    },
    jobber: {
      choice: {
        type: String,
        enum: ["connect", "skip", null],
        default: null,
      },
    },
    testCall: {
      status: {
        type: String,
        enum: ["pending", "blocked", "completed"],
        default: "pending",
      },
    },
  },
  { _id: false },
);

const businessSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    timezone: {
      type: String,
      required: true,
      trim: true,
      default: "America/New_York",
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    serviceAreas: {
      type: [{ type: String, trim: true, maxlength: 120 }],
      default: [],
    },
    operatingHours: {
      type: [operatingHoursSchema],
      default: [],
    },
    onboardingProgress: {
      type: onboardingProgressSchema,
      default: () => ({}),
    },
    onboardingDraft: {
      type: onboardingDraftSchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: ["draft", "active", "suspended"],
      default: "draft",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

businessSchema.index({ createdBy: 1, status: 1 });

export const Business = mongoose.model("Business", businessSchema);
