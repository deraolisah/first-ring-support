import assert from "node:assert/strict";
import test from "node:test";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import { Business, Invitation, Membership, User } from "../src/models/index.js";

let mongoServer;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60_000 },
  });
  await mongoose.connect(mongoServer.getUri());
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([
    User.syncIndexes(),
    Business.syncIndexes(),
    Membership.syncIndexes(),
    Invitation.syncIndexes(),
  ]);
});

test.after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("persists a user and normalizes email", async () => {
  const user = await User.create({
    email: "Owner@Example.com",
    passwordHash: "hashed-password",
    firstName: "Alex",
    lastName: "Morgan",
  });

  assert.equal(user.email, "owner@example.com");
  assert.equal(user.sessionVersion, 0);
  assert.equal(user.emailVerifiedAt, null);
});

test("persists a business with profile and onboarding fields", async () => {
  const owner = await User.create({
    email: "owner@example.com",
    passwordHash: "hashed-password",
    firstName: "Alex",
    lastName: "Morgan",
  });
  const business = await Business.create({
    name: "Morgan Home Services",
    timezone: "America/Chicago",
    address: {
      line1: "100 Main Street",
      city: "Chicago",
      state: "IL",
      postalCode: "60601",
      country: "US",
    },
    serviceAreas: ["Chicago", "Evanston"],
    operatingHours: [
      {
        day: "monday",
        open: "08:00",
        close: "17:00",
        closed: false,
      },
    ],
    createdBy: owner._id,
  });

  assert.equal(business.name, "Morgan Home Services");
  assert.equal(business.address.country, "US");
  assert.deepEqual(business.serviceAreas, ["Chicago", "Evanston"]);
  assert.equal(business.onboardingProgress.activated, false);
});

test("requires businessId on memberships and invitations", async () => {
  await assert.rejects(
    Membership.create({
      userId: new mongoose.Types.ObjectId(),
      role: "staff",
    }),
    /businessId/,
  );

  await assert.rejects(
    Invitation.create({
      email: "staff@example.com",
      role: "staff",
      tokenHash: "token-hash",
      expiresAt: new Date(Date.now() + 60_000),
      invitedBy: new mongoose.Types.ObjectId(),
    }),
    /businessId/,
  );
});

test("prevents duplicate business memberships", async () => {
  const businessId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  await Membership.create({
    businessId,
    userId,
    role: "staff",
  });

  await assert.rejects(
    Membership.create({
      businessId,
      userId,
      role: "manager",
    }),
    /duplicate key/,
  );
});

test("prevents duplicate business invitations", async () => {
  const businessId = new mongoose.Types.ObjectId();
  const invitedBy = new mongoose.Types.ObjectId();

  await Invitation.create({
    businessId,
    email: "staff@example.com",
    role: "staff",
    tokenHash: "first-token-hash",
    expiresAt: new Date(Date.now() + 60_000),
    invitedBy,
  });

  await assert.rejects(
    Invitation.create({
      businessId,
      email: "STAFF@example.com",
      role: "manager",
      tokenHash: "second-token-hash",
      expiresAt: new Date(Date.now() + 60_000),
      invitedBy,
    }),
    /duplicate key/,
  );
});
