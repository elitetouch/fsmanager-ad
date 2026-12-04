/**
 * Permission catalogue + role-default resolution for the admin portal.
 *
 * Source of truth on the backend side:
 *   - app/Models/AdminUser.php       — rolePermissions()
 *   - app/Http/Middleware/RequireAdminPermission.php
 *
 * We mirror both here so the <PermissionPicker /> can show admins:
 *   1. Every available capability key, grouped by module, with a
 *      human-readable label + tooltip-style description.
 *   2. Which of those keys are ALREADY granted by the chosen role
 *      (so the admin can't accidentally "un-grant" them via overrides —
 *      role grants are additive on the backend).
 *   3. Which keys the admin is choosing to grant as per-admin overrides
 *      on top of the role default.
 *
 * Keep this file in sync with the backend whenever a new permission key
 * is introduced. If they drift, the worst outcome is the picker hiding a
 * capability the backend supports — the API still enforces every key.
 */

export type PermissionDef = {
  /** Canonical dot-namespaced permission key, e.g. "users.suspend". */
  key: string;
  /** Short human-friendly label shown next to the checkbox. */
  label: string;
  /** One-line explanation shown below the label in muted text. */
  description: string;
};

export type PermissionGroup = {
  /** Module name shown as the group header. */
  name: string;
  /** Brief description of the module shown under the header. */
  description: string;
  items: PermissionDef[];
};

/**
 * Canonical role names as used on the backend.
 */
export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'support'
  | 'analyst'
  | 'read_only'
  | 'social_media_manager'
  | 'veterinarian';

/**
 * Permission key → metadata, grouped by module for display.
 */
export const PERMISSION_CATALOG: PermissionGroup[] = [
  {
    name: 'Dashboard & analytics',
    description: 'Read-only insight surfaces.',
    items: [
      {
        key: 'dashboard.view',
        label: 'View dashboard',
        description: 'KPI snapshot, growth, engagement, support inbox summary.',
      },
      {
        key: 'segmentation.view',
        label: 'View segmentation',
        description: 'Slice users / farms / flocks by country, state, breed, mortality.',
      },
      {
        key: 'audit.view',
        label: 'View audit log',
        description: 'Read the append-only feed of admin actions across the platform.',
      },
    ],
  },
  {
    name: 'Tenant users',
    description: 'Search, suspend, verify, and annotate farmer accounts.',
    items: [
      {
        key: 'users.view',
        label: 'View users',
        description: 'Browse, search, filter and open the profile of any tenant user.',
      },
      {
        key: 'users.suspend',
        label: 'Suspend / unsuspend users',
        description: 'Revoke a user’s sessions and flag the account, or restore it.',
      },
      {
        key: 'users.verify_email',
        label: 'Manually verify email',
        description: 'Stamp email_verified_at when a tenant can’t complete the OTP flow.',
      },
      {
        key: 'users.note',
        label: 'Add notes to users',
        description: 'Attach internal notes (pinned or normal) to a tenant profile.',
      },
    ],
  },
  {
    name: 'Farms',
    description: 'Operational surface for every farm on the platform.',
    items: [
      {
        key: 'farms.view',
        label: 'View farms',
        description: 'List, search, filter, and open the dossier of any farm.',
      },
      {
        key: 'farms.archive',
        label: 'Archive / restore farms',
        description: 'Cascade-archive pens + active flocks, or undo it.',
      },
      {
        key: 'farms.note',
        label: 'Add notes to farms',
        description: 'Attach internal notes to a farm’s dossier.',
      },
    ],
  },
  {
    name: 'Accounts',
    description: 'Billing units that own one or many farms.',
    items: [
      {
        key: 'accounts.view',
        label: 'View accounts',
        description: 'Browse and inspect account balances, ledger, and purchase history.',
      },
    ],
  },
  {
    name: 'Tokens & billing',
    description: 'Pre-paid credits, ledger, manual corrections, and price changes.',
    items: [
      {
        key: 'tokens.view',
        label: 'View tokens',
        description: 'Balances, ledger, prices, purchases — read-only surface.',
      },
      {
        key: 'tokens.adjust',
        label: 'Adjust token balances',
        description: 'Manual credit / debit with required reason. Writes to the ledger.',
      },
      {
        key: 'tokens.manual_purchase',
        label: 'Record offline payments',
        description: 'Bank transfer / cash / USSD / POS — counts as revenue.',
      },
      {
        key: 'tokens.price.manage',
        label: 'Manage token prices',
        description: 'Activate a new unit price; the previous one is deactivated atomically.',
      },
    ],
  },
  {
    name: 'Support inbox',
    description: 'In-house messaging with tenants.',
    items: [
      {
        key: 'support.view',
        label: 'View support threads',
        description: 'Read every thread including internal hand-off notes.',
      },
      {
        key: 'support.reply',
        label: 'Reply to threads',
        description: 'Post messages on behalf of the team. Internal-only or to tenant.',
      },
      {
        key: 'support.assign',
        label: 'Assign threads',
        description: 'Claim threads or hand them off to another admin.',
      },
      {
        key: 'support.status',
        label: 'Change thread status',
        description: 'Move threads between open, pending, resolved, closed.',
      },
    ],
  },
  {
    name: 'Administration',
    description: 'Platform-staff lifecycle. Restricted by default.',
    items: [
      {
        key: 'admin_users.create',
        label: 'Create new admin users',
        description: 'Provision platform staff with a role + optional overrides. Super-admin scope.',
      },
      {
        key: 'admin_users.view',
        label: 'View admin users',
        description: 'List, search, and inspect platform staff accounts.',
      },
      {
        key: 'admin_users.update',
        label: 'Edit admin users',
        description: 'Change name, role, and permission overrides for other admins.',
      },
      {
        key: 'admin_users.suspend',
        label: 'Suspend admin users',
        description: 'Revoke an admin’s Sanctum tokens and mark them suspended; or restore.',
      },
      {
        key: 'admin_users.reset_password',
        label: 'Reset admin password',
        description: 'Generate a one-time password and burn existing sessions.',
      },
      {
        key: 'admin_users.delete',
        label: 'Delete admin users',
        description: 'Soft-archive an admin (status=archived). Audit trail preserved.',
      },
    ],
  },
  {
    name: 'API partners',
    description: 'Outside apps (e.g. EWDSS) that use PENKEEP devices with an API key.',
    items: [
      {
        key: 'partners.view',
        label: 'View API partners',
        description: 'See partners, their keys (masked), allocated devices and activity.',
      },
      {
        key: 'partners.manage',
        label: 'Manage API partners',
        description: 'Create partners, issue / rotate / revoke keys, suspend, and allocate devices.',
      },
    ],
  },
  {
    name: 'Reference data',
    description: 'Manage breeds, hatcheries, and vaccination protocols.',
    items: [
      {
        key: 'reference.breeds.view',
        label: 'View breeds catalog',
        description: 'Browse the global breeds list.',
      },
      {
        key: 'reference.breeds.manage',
        label: 'Manage breeds',
        description: 'Create, edit, and deactivate breeds.',
      },
      {
        key: 'reference.vocabulary.view',
        label: 'View app vocabulary',
        description: 'Browse the words the farmers\u2019 apps have been taught.',
      },
      {
        key: 'reference.vocabulary.manage',
        label: 'Manage app vocabulary',
        description:
          'Teach the apps a word, or switch one off. A term reaches every farmer on their next sync.',
      },
      {
        key: 'reference.hatcheries.view',
        label: 'View hatcheries catalog',
        description: 'Browse the global hatcheries list per country.',
      },
      {
        key: 'reference.hatcheries.manage',
        label: 'Manage hatcheries',
        description: 'Create, edit, and deactivate hatcheries.',
      },
      {
        key: 'reference.protocols.view',
        label: 'View vaccination protocols',
        description: 'Browse country / production-system protocol headers.',
      },
      {
        key: 'reference.protocols.manage',
        label: 'Manage vaccination protocols',
        description: 'Create, edit, and deactivate protocol headers.',
      },
    ],
  },
  {
    name: 'Disease checks',
    description: 'Veterinary review of submitted droppings photos.',
    items: [
      {
        key: 'diagnoses.review',
        label: 'View the review queue',
        description:
          'See submitted photos, the model\'s scores, and the cycle\'s clinical history.',
      },
      {
        key: 'diagnoses.label',
        label: 'Label and reply',
        description:
          'Record what the droppings actually showed, and answer farmers who asked for a vet.',
      },
    ],
  },
  {
    name: 'Operations',
    description: 'Queue health and exports.',
    items: [
      {
        key: 'ops.failed_jobs.view',
        label: 'View failed jobs',
        description: 'Inspect the Laravel failed_jobs table.',
      },
      {
        key: 'ops.failed_jobs.retry',
        label: 'Retry / delete failed jobs',
        description: 'Re-queue a failed job for another attempt, or delete it.',
      },
      {
        key: 'ops.failed_jobs.flush',
        label: 'Flush all failed jobs',
        description: 'Truncate the failed_jobs table. Audit-logged.',
      },
      {
        key: 'system.health',
        label: 'View server health',
        description:
          'Memory, disk, load and the inference service. Its own key rather than dashboard.view — operational detail an analyst has no context to read.',
      },
      {
        key: 'exports.run',
        label: 'Export CSV',
        description: 'Stream filtered lists as CSV (users, farms, ledger, audit, etc.).',
      },
      {
        key: 'notifications.view',
        label: 'View notifications',
        description: 'Read the bell-icon feed of admin notifications.',
      },
    ],
  },
];

/**
 * Role-default capability list — mirrors AdminUser::rolePermissions() on
 * the backend exactly. If you add or change a key here, change it there
 * too (or the picker will drift from reality).
 *
 * "*" means "everything"; a key ending in ".*" is a wildcard suffix
 * (matches any key starting with that prefix).
 */
export const ROLE_DEFAULTS: Record<AdminRole, string[]> = {
  super_admin: ['*'],
  admin: ['*'],
  support: [
    'users.view',
    'users.note',
    'users.suspend',
    'farms.view',
    'farms.note',
    'accounts.view',
    'tokens.view',
    'support.*',
    'audit.view',
    'dashboard.view',
    'segmentation.view',
    'notifications.*',
    'exports.run',
  ],
  analyst: [
    'users.view',
    'farms.view',
    'accounts.view',
    'tokens.view',
    'dashboard.view',
    'segmentation.view',
    'audit.view',
    'exports.run',
    'notifications.*',
  ],
  read_only: [
    'users.view',
    'farms.view',
    'accounts.view',
    'tokens.view',
    'dashboard.view',
    'segmentation.view',
    'support.view',
    'audit.view',
    'notifications.*',
  ],
  // In-house vet. Scoped to the disease-check queue and nothing else on
  // purpose: this role is meant to be given to a practising vet who is
  // not an employee, so it must not carry billing, user PII, or the
  // ability to message anyone outside that queue.
  veterinarian: [
    'diagnoses.review',
    'diagnoses.label',
    'dashboard.view',
  ],
  social_media_manager: [
    'marketing.*',
    'email_prospects.*',
    'email_templates.*',
    'email_campaigns.*',
    'email_tracking.view',
    'kb.view',
    'audit.view',
  ],
};

/**
 * Does the given role's defaults already grant this permission?
 * Implements both exact match and `module.*` wildcard suffix matching
 * (matches the resolution order in RequireAdminPermission middleware).
 */
export function roleGrants(role: AdminRole, permission: string): boolean {
  const list = ROLE_DEFAULTS[role] ?? [];
  for (const granted of list) {
    if (granted === '*' || granted === permission) return true;
    if (granted.endsWith('.*') && permission.startsWith(granted.slice(0, -2) + '.')) {
      return true;
    }
  }
  return false;
}

/**
 * Friendly role label — used in the role-chip selector and the
 * "Already granted by Support role" hint inside the picker.
 */
export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  support: 'Support',
  analyst: 'Analyst',
  read_only: 'Read-only',
  social_media_manager: 'Social media manager',
  veterinarian: 'Veterinarian',
};

/**
 * Convert the picker's checkbox state into the JSON payload the API
 * expects. The backend supports both flat ({"users.suspend": true})
 * and nested ({"users": {"suspend": true}}) shapes — we use flat
 * because it round-trips cleanly to/from React state.
 */
export function checkboxStateToPayload(state: Record<string, boolean>): Record<string, true> {
  const out: Record<string, true> = {};
  for (const [key, value] of Object.entries(state)) {
    if (value === true) out[key] = true;
  }
  return out;
}
