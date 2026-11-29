import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "backend_unconfigured" as const, user: null };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { error: "unauthorized" as const, user: null };
  return { user: data.user, error: null };
}