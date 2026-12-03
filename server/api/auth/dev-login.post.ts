import type { H3Event } from "h3";
import { randomBytes } from "node:crypto";
import { getAdminClient } from "~/server/utils/supabaseAdmin";
import { DEV_ACCOUNTS, isDevLoginAllowed, parseDevRole } from "~/server/utils/devLogin";

// DEV ONLY: logs in as one of two fixed test accounts. Responds 404 in production
// or whenever DEV_LOGIN=1 is not set on the server. Nothing from the request can enable it.
export default defineEventHandler(async (event: H3Event) => {
  const config = useRuntimeConfig();
  if (!isDevLoginAllowed(process.env, config)) {
    throw createError({ statusCode: 404 });
  }

  const body = await readBody<{ role?: unknown }>(event).catch(() => null);
  const role = parseDevRole(body?.role);
  if (!role) throw createError({ statusCode: 400, statusMessage: "نقش نامعتبر است." });

  const account = DEV_ACCOUNTS[role];
  const admin = getAdminClient();
  const password = randomBytes(24).toString("base64");

  // find existing test user by email (test accounts only)
  let userId: string | null = null;
  for (let page = 1; page <= 10 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw createError({ statusCode: 500, statusMessage: "خطا در خواندن کاربران" });
    userId = data.users.find((u) => u.email?.toLowerCase() === account.email)?.id ?? null;
    if (data.users.length < 200) break;
  }

  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) throw createError({ statusCode: 500, statusMessage: "خطا در به‌روزرسانی کاربر تست" });
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      email_confirm: true,
      password,
      user_metadata: { full_name: account.fullName },
    });
    if (error || !data.user) throw createError({ statusCode: 500, statusMessage: "خطا در ایجاد کاربر تست" });
    userId = data.user.id;
  }

  const { error: profErr } = await admin.from("profiles").upsert({ id: userId, full_name: account.fullName, role: account.role });
  if (profErr) throw createError({ statusCode: 500, statusMessage: "خطا در ذخیره پروفایل تست" });

  const tokens = await $fetch(`${config.public.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: config.supabaseAnonKey as string, "Content-Type": "application/json" },
    body: { email: account.email, password },
  });
  return { success: true, tokens };
});
