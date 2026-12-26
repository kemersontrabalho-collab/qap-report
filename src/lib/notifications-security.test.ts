import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { markVisibleNotificationsRead } from "./notifications.server";

function client(data: { id: string }[], readError: object | null = null, writeError: object | null = null) {
  const upsert = vi.fn().mockResolvedValue({ error: writeError });
  const query = {
    select: vi.fn().mockReturnThis(), or: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data, error: readError }).then(resolve),
  };
  const sb = { from: vi.fn((table: string) => table === "notifications" ? query : { upsert }) };
  return { sb: sb as unknown as SupabaseClient<Database>, query, upsert };
}

it("IDs inexistentes ou invisíveis não são gravados como lidos", async () => {
  const c = client([]);
  expect(await markVisibleNotificationsRead(c.sb, "caller", ["missing"])).toEqual({ ok: true });
  expect(c.query.or).toHaveBeenCalledWith("audience.eq.all,target_user_id.eq.caller");
  expect(c.query.in).toHaveBeenCalledWith("id", ["missing"]);
  expect(c.upsert).not.toHaveBeenCalled();
});

it("somente avisos visíveis retornados pela consulta são marcados", async () => {
  const c = client([{ id: "visible" }]);
  await markVisibleNotificationsRead(c.sb, "caller", ["visible", "missing"]);
  expect(c.upsert).toHaveBeenCalledWith([{ notification_id: "visible", user_id: "caller" }], { onConflict: "notification_id,user_id" });
});

it("marcar todas mantém o filtro do destinatário", async () => {
  const c = client([{ id: "visible" }]);
  await markVisibleNotificationsRead(c.sb, "caller");
  expect(c.query.or).toHaveBeenCalledWith("audience.eq.all,target_user_id.eq.caller");
  expect(c.query.in).not.toHaveBeenCalled();
  expect(c.upsert).toHaveBeenCalledOnce();
});

it.each(["read", "write"])("erros de %s não revelam tabelas nem restrições", async (stage) => {
  const internal = { message: 'notification_reads violates constraint notification_reads_notification_id_fkey' };
  const c = client([{ id: "visible" }], stage === "read" ? internal : null, stage === "write" ? internal : null);
  await expect(markVisibleNotificationsRead(c.sb, "caller", ["visible"])).rejects.toThrow(
    "Não foi possível marcar as notificações como lidas. Tente novamente.",
  );
});