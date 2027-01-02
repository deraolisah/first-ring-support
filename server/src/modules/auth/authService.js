import bcrypt from "bcryptjs";

import { User } from "../../models/index.js";
import { createToken, hashToken } from "../../utils/tokens.js";
import { AuthError } from "./authErrors.js";

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export async function register({ email, password, firstName, lastName }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AuthError(
      "EMAIL_IN_USE",
      "An account with this email already exists.",
      409,
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    email,
    passwordHash,
    firstName,
    lastName,
  });
  const token = createToken();

  user.verificationTokenHash = hashToken(token);
  user.verificationTokenExpiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
  await user.save();

  return { user, token };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AuthError(
      "INVALID_CREDENTIALS",
      "Email or password is incorrect.",
      401,
    );
  }

  return user;
}

export async function verifyEmail(token) {
  const user = await User.findOne({
    verificationTokenHash: hashToken(token),
    verificationTokenExpiresAt: { $gt: new Date() },
  }).select("+verificationTokenHash +verificationTokenExpiresAt");

  if (!user) {
    throw new AuthError(
      "INVALID_OR_EXPIRED_TOKEN",
      "This verification link is invalid or has expired.",
      400,
    );
  }

  user.emailVerifiedAt = new Date();
  user.verificationTokenHash = null;
  user.verificationTokenExpiresAt = null;
  await user.save();

  return user;
}

export async function resendVerification(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Authentication is required.", 401);
  }
  if (user.emailVerifiedAt) {
    return { user, token: null };
  }

  const token = createToken();
  user.verificationTokenHash = hashToken(token);
  user.verificationTokenExpiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);
  await user.save();

  return { user, token };
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email });
  if (!user) {
    return;
  }

  const token = createToken();
  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  return { user, token };
}

export async function resetPassword(token, password) {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt");

  if (!user) {
    throw new AuthError(
      "INVALID_OR_EXPIRED_TOKEN",
      "This reset link is invalid or has expired.",
      400,
    );
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.sessionVersion += 1;
  await user.save();

  return user;
}
