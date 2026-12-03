// Pure guard for the dev-only login endpoint. Kept free of Nuxt/Nitro auto-imports so it can be unit tested.
export interface DevLoginGuardInput {
  nodeEnv?: string;
  devLoginEnabled?: boolean;
}

/**
 * The dev login may run ONLY outside production AND when DEV_LOGIN=1 was set
 * in the server environment (exposed as runtimeConfig.devLoginEnabled).
 */
export function isDevLoginAllowed(env: { NODE_ENV?: string }, config: { devLoginEnabled?: boolean }): boolean {
  if (env.NODE_ENV === "production") return false;
  return config.devLoginEnabled === true;
}

export const DEV_ACCOUNTS = {
  admin: { email: "dev-admin@mazinshop.test", fullName: "ادمین تست", role: "admin" },
  user: { email: "dev-user@mazinshop.test", fullName: "کاربر تست", role: "user" },
} as const;

export type DevLoginRole = keyof typeof DEV_ACCOUNTS;

export function parseDevRole(value: unknown): DevLoginRole | null {
  return value === "admin" || value === "user" ? value : null;
}
