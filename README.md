# First Ring Support — Starter

Initial foundation for the First Ring Support AI receptionist SaaS.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB Atlas connection string or local MongoDB

## Setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a
   long random `SESSION_SECRET`.
3. Copy `client/.env.example` to `client/.env` when a custom API URL is needed.
4. Seed the initial platform admin (the password must be at least 12 characters):

   ```powershell
   $env:ADMIN_EMAIL = "admin@example.com"
   $env:ADMIN_PASSWORD = "replace-with-a-long-password"
   npm run seed:admin
   ```

5. Start both apps:

   ```bash
   npm run dev
   ```

Frontend: http://localhost:3300
API health: http://localhost:5555/api/v1/health
API readiness: http://localhost:5555/api/v1/ready

The API requires `MONGODB_URI`. Invalid or missing required configuration stops
startup with a clear error.

## Authentication

The API provides email/password authentication under `/api/v1/auth`:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `GET /auth/me`
- `POST /auth/verify-email`
- `POST /auth/verify-email/resend`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

Sessions use an HttpOnly, SameSite cookie and CSRF token. The development email
adapter accepts verification and reset mail without requiring a third-party
provider. Production email delivery must be configured before release.

## Business workspaces

The API provides tenant-isolated business workspace routes under
`/api/v1/businesses`:

- `POST /businesses` creates a workspace and assigns the authenticated user as
  owner.
- `GET /businesses` lists the authenticated user's workspaces.
- `POST /businesses/current/select` selects a workspace after server-side
  membership verification.
- `GET/PATCH /businesses/current` reads or updates the active workspace.
- `GET/PUT /businesses/current/hours` reads or replaces operating hours.
- `GET/PATCH/DELETE /businesses/current/members/:membershipId` manages
  workspace members.
- `GET/POST /businesses/current/invitations` lists or creates invitations.
- `POST /businesses/current/invitations/:invitationId/revoke` revokes an
  invitation.
- `POST /businesses/invitations/accept` accepts an invitation for the
  authenticated account.

State-changing business routes require the CSRF token issued by
`GET /api/v1/auth/csrf`. Active business context is resolved from the session
and authenticated membership; browser-supplied business IDs are never trusted
as authorization.

## AI receptionist configuration

The API provides tenant-isolated agent configuration under `/api/v1/agents`:

- `GET/POST /agents`
- `GET/PATCH /agents/:agentId`
- `GET/PUT /agents/:agentId/knowledge`
- `GET /agents/:agentId/preview`
- `POST /agents/:agentId/sync`
- `POST /agents/:agentId/test-calls`
- `GET /agents/:agentId/test-calls/:testCallId`
- `POST /agents/:agentId/activate`

The preview endpoint includes only approved knowledge and generates
provider-neutral instructions. It does not call a model or provider. Activation
is server-gated by configuration completeness, phone routing readiness, and a
provider-authorized test-call state. Slice 6 syncs the saved assistant with
Vapi, starts a test call to a US number entered by an authorized workspace
member, and refreshes provider status through the server. Configure
`VAPI_API_KEY` and `VAPI_TEST_PHONE_NUMBER_ID` in `server/.env`; these values
never go to the browser. A completed test requires provider call messages from
both the assistant and caller. The customer app exposes the receptionist
configuration, voice, knowledge, instructions, and test-call routes under
`/app/receptionist`.

The authenticated application shell is available at `/app`. It loads the
current workspace, supports business switching, and provides a persisted
onboarding flow at `/app/onboarding`. The wizard stores setup drafts on the
server and gates activation until required setup and a provider-authorized test
call are complete.

## Phone number provisioning

The customer app lists tenant-scoped phone numbers at `/app/phone-numbers`.
`GET /api/v1/phone-numbers/available?areaCode=312` searches Twilio's US local
inventory for voice-capable numbers and excludes inventory that requires a
regulatory address not configured for this account. `POST
/api/v1/phone-numbers/purchase` accepts the server-issued candidate record ID
and receptionist ID, purchases it through Twilio, then imports it into Vapi
with the synced assistant. Provider credentials are server-only. If Twilio
purchase succeeds but Vapi import fails, the number stays in an error state
with its Twilio SID and can retry the Vapi import without purchasing again.
Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `VAPI_API_KEY` in
`server/.env`. `TWILIO_ADDRESS_SID` is optional for account setups that require
a regulatory address.

For a number the business already owns, `/app/phone-numbers` saves a
carrier-neutral forwarding checklist pointing to an active First Ring number.
Members record their carrier steps and the result of a real test call. A
successful self-reported test is labelled `test_reported`; it is not marked
provider-verified and does not change agent routing state. Call-event
verification will be connected with Slice 8.

## Platform administration

The initial platform admin is created or refreshed by `npm run seed:admin`.
The command requires `ADMIN_EMAIL` and
`ADMIN_PASSWORD`, and requires `MONGODB_URI` and `SESSION_SECRET` from
`server/.env`. The seed command updates the matching account to
`platform_super_admin`, verifies its email, and revokes existing sessions.

Admin UI routes are `/admin`, `/admin/businesses`, and `/admin/users`. The
backend exposes live platform data at `/api/v1/admin`; mutations require the
authenticated super-admin role and a CSRF token.

## Quality commands

From the repository root:

```bash
npm run lint
npm run format:check
npm run test
npm run build
npm run check
```

Use `npm run format` to apply repository formatting.

See [docs/architecture.md](docs/architecture.md) for the current runtime and
workspace structure.

## Notes

- This is a foundation scaffold, not a production-ready authentication system.
- Do not commit `.env`.
- The health endpoint is liveness-only. Readiness reports MongoDB state.
- Slice 4 remains in progress; provider-authorized test-call completion is
  pending Slice 6.
