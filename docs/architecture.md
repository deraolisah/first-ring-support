# Architecture

First Ring Support uses a modular monolith for the initial release.

## Workspaces

- `client/`: React and Vite customer-facing application.
- `server/`: Express API and future background worker entry points.
- `shared/`: Reserved for cross-workspace contracts as they become necessary.

The root npm workspace installs and runs both applications. Provider SDK calls
must remain behind adapters, and business-owned records must resolve tenant
context from authenticated membership rather than browser-supplied IDs.

## Runtime

The API is organized around a testable Express app factory in
`server/src/app.js`. `server/server.js` loads and validates environment
configuration, connects MongoDB, and starts the HTTP listener.

The liveness endpoint is `GET /api/v1/health`. The database readiness endpoint
is `GET /api/v1/ready`. Readiness returns `503` until MongoDB is connected.

Authentication routes are mounted at `/api/v1/auth`. Sessions are stored in
MongoDB in production and use HttpOnly, Secure-in-production, SameSite cookies.
State-changing requests require a CSRF token obtained from
`GET /api/v1/auth/csrf`.

Business workspace routes are mounted at `/api/v1/businesses`. The active
business ID is stored in the authenticated session, but every business request
resolves the user's active membership from MongoDB. Role permissions are
checked server-side before business reads or writes. Sensitive membership
actions are written to the audit log.

The customer app uses `BusinessProvider` to load the active workspace and
membership. Workspace switching calls the server-side selection endpoint,
which verifies membership before updating session context. The onboarding
wizard saves server-authorized step drafts to the business document. Activation
is gated by persisted progress and cannot be completed by a browser-only
status flag.

Agent configuration is provider-neutral. `Agent` and `KnowledgeBase` documents
are tenant-owned and resolved through the active business membership.
Knowledge items are approved or draft; previews include only approved content.
Agent activation is server-gated and cannot claim routing or test-call success
without provider-authorized state from voice and telephony setup.

Platform admin routes are mounted at `/api/v1/admin`. They require a
server-side platform role and use the same session/CSRF protections as other
state-changing routes. The seed command creates or refreshes the initial
platform super admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; it never embeds
credentials in source.

Voice provider operations live behind `server/src/providers/vapi`. Agent sync
stores Vapi's assistant ID and sync metadata. Test calls are scoped by the
authenticated active business and agent, store the destination's final four
digits, and fetch call status server-side. Activation requires a persisted test
call with caller and assistant messages. Configure the private Vapi API key and
test phone number ID in the server environment; do not put either value in the
client environment. Test-call records preserve Vapi's scheduled, queued,
ringing, in-progress, and forwarding lifecycle before mapping an ended call to
completed or failed based on whether both caller and assistant messages exist.

Twilio number search and purchase live behind `server/src/providers/twilio`.
Candidate and acquired number records are business-scoped. A purchase first
claims an available record atomically, creates the Twilio number, then imports
it into Vapi with the synced assistant. The database keeps provider IDs and a
safe error code, never Twilio credentials. A failed Vapi import can be retried
without issuing another Twilio purchase.

Existing-number forwarding uses a tenant-scoped `PhoneConnectionRequest`.
Carrier instructions and a user-reported test outcome are persisted separately
from provider-confirmed state. A self-reported successful call remains
`test_reported` and does not activate routing; Slice 8 call events are needed
for provider-backed verification.

## Configuration

Use `.env` files as templates. Do not commit real credentials.

- Root and server examples contain server variables.
- `client/.env` contains browser-visible Vite variables only.
- `VITE_*` variables are public and must never contain secrets.
- `SESSION_SECRET` is required and must be long, random, and environment-specific.

## Quality gates

Run `npm run check` from the repository root. It runs client/server lint,
format checking, server tests, and the client production build.
