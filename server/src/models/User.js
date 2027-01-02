import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    emailVerifiedAt: {
      type: Date,
      default: null,
    },
    platformRole: {
      type: String,
      enum: [null, "platform_super_admin", "platform_support_admin"],
      default: null,
    },
    verificationTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    verificationTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ email: 1 }, { unique: true });

userSchema.set("toJSON", {
  transform(_document, result) {
    delete result.passwordHash;
    delete result.verificationTokenHash;
    delete result.verificationTokenExpiresAt;
    delete result.passwordResetTokenHash;
    delete result.passwordResetExpiresAt;
    return result;
  },
});

export const User = mongoose.model("User", userSchema);
