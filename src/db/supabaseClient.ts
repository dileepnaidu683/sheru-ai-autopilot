import "dotenv/config";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a server-side Supabase client authenticated with the Secret Key.
 * Keeps credentials strictly in environment variables / GitHub Secrets.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseSecretKey = (
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      "[DB] Missing SUPABASE_URL or SUPABASE_SECRET_KEY. Add both in GitHub Repo -> Settings -> Secrets and variables -> Actions."
    );
  }

  cachedClient = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

export async function logAutopilotEvent(
  stage: string,
  level: "info" | "warn" | "error" | "success",
  message: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("autopilot_logs").insert({
    stage,
    level,
    message,
    metadata,
  });

  if (error) {
    throw new Error(`[DB] Failed to write autopilot_logs: ${error.message}`);
  }
}
