import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export async function markVisibleNotificationsRead(
  supabase: SupabaseClient<Database>,
  userId: string,
  requestedIds?: string[],
) {
  const message = "Não foi possível marcar as notificações como lidas. Tente novamente.";
  let query = supabase.from("notifications").select("id")
    .or(`audience.eq.all,target_user_id.eq.${userId}`)
    .order("created_at", { ascending: false }).limit(50);
  if (requestedIds?.length) query = query.in("id", [...new Set(requestedIds)]);
  const { data, error } = await query;
  if (error) throw new Error(message);
  const rows = (data ?? []).map(({ id }) => ({ notification_id: id, user_id: userId }));
  if (!rows.length) return { ok: true };
  const result = await supabase.from("notification_reads")
    .upsert(rows, { onConflict: "notification_id,user_id" });
  if (result.error) throw new Error(message);
  return { ok: true };
}