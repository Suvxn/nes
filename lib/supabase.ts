import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class ConfigError extends Error {
  status = 503;
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

function getSupabaseUrl(): string {
  const url = process.env.SUPABASE_URL?.trim();
  if (!url) {
    throw new ConfigError("Missing SUPABASE_URL in environment variables.");
  }
  return url;
}

export function getSupabasePublishableKey(): string {
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();
  if (!key) {
    throw new ConfigError(
      "Missing SUPABASE_PUBLISHABLE_KEY in environment variables."
    );
  }
  return key;
}

let cachedAdminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const url = getSupabaseUrl();
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();

  if (!serviceKey) {
    throw new ConfigError(
      "Missing SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) in .env. Add it from Supabase Dashboard → Project Settings → API so the server can access database tables securely."
    );
  }

  cachedAdminClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}

export function getSupabaseUrlAndAnon() {
  return {
    url: getSupabaseUrl(),
    anonKey: getSupabasePublishableKey(),
  };
}
