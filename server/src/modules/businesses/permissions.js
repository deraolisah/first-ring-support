export const ROLE_PERMISSIONS = {
  business_owner: new Set([
    "business.read",
    "business.update",
    "members.read",
    "members.invite",
    "members.update",
    "members.remove",
    "agents.read",
    "agents.update",
    "phoneNumbers.manage",
  ]),
  business_admin: new Set([
    "business.read",
    "business.update",
    "members.read",
    "members.invite",
    "members.update",
    "members.remove",
    "agents.read",
    "agents.update",
    "phoneNumbers.manage",
  ]),
  manager: new Set(["business.read", "members.read", "agents.read"]),
  staff: new Set(["business.read"]),
  read_only: new Set(["business.read"]),
};

export function hasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.has(permission) || false;
}
