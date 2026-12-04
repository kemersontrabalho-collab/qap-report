import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type ErrorCategory = "frontend" | "server_function" | "security" | "performance";
export type ErrorSeverity = "info" | "warning" | "error" | "critical";

export type LogErrorInput = {
  category: ErrorCategory;
  severity?: ErrorSeverity;
  message: string;
  stack?: string | null;
  route?: string | null;
  userId?: string | null;
  metadata?: Record<string, unknown>;
  userAgent?: string | null;
  ip?: string | null;
};

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/** Remove endereços de email de qualquer texto/objeto antes de gravar em logs. */
export function redactPII<T>(value: T, depth = 0): T {
  if (typeof value === "string") return value.replace(EMAIL_RE, "[email]") as T;
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => redactPII(v, depth + 1)) as T;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[redactPII(k)] = redactPII(v, depth + 1);
  }
  return out as T;
}

export async function logError(input: LogErrorInput): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from("error_logs").insert({
      category: input.category,
      severity: input.severity ?? "error",
      message: redactPII(input.message ?? "unknown").slice(0, 4000),
      stack: input.stack ? redactPII(String(input.stack)).slice(0, 8000) : null,
      route: input.route ? redactPII(input.route) : null,
      user_id: input.userId ?? null,
      metadata: redactPII(input.metadata ?? {}) as never,
      user_agent: input.userAgent ? String(input.userAgent).slice(0, 512) : null,
      ip_hash: hashIp(input.ip ?? null),
    });
    if (error) throw error;
  } catch (err) {
    console.error("[monitoring] failed to persist error log:", err);
  }
}
