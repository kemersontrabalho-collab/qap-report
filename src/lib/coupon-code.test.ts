import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { COUPON_CODE_PATTERN, normalizeCouponCode } from "./coupon-code";

const db = new PGlite({ extensions: { pgcrypto } });
const user = "00000000-0000-0000-0000-000000000001";
beforeAll(async () => {
  await db.exec(`CREATE SCHEMA extensions; CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
    CREATE TABLE coupons(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text UNIQUE NOT NULL,
      duration_months int DEFAULT 1, max_uses int DEFAULT 1, used_count int DEFAULT 0,
      grants_lifetime boolean DEFAULT false, active boolean DEFAULT true, expires_at timestamptz);
    CREATE TABLE subscriptions(id uuid DEFAULT gen_random_uuid(), user_id uuid UNIQUE, status text,
      plan text, current_period_start timestamptz, current_period_end timestamptz, canceled_at timestamptz);
    CREATE TABLE coupon_redemptions(coupon_id uuid,user_id uuid,subscription_id uuid);`);
  await db.exec(readFileSync(new URL("../../drizzle/migrations/0008_secure_random_coupon_codes.sql", import.meta.url), "utf8"));
  await db.exec(`CREATE TRIGGER normalize BEFORE INSERT OR UPDATE ON coupons FOR EACH ROW EXECUTE FUNCTION coupons_normalize_code();`);
  const redemption = readFileSync(new URL("../../supabase/migrations/20260729021919_c81dc183-cdb6-4225-b158-79c81d3f6a2f.sql", import.meta.url), "utf8");
  await db.exec(redemption.split("DROP FUNCTION IF EXISTS")[0] ?? "");
});
afterAll(() => db.close());

it("códigos curtos não passam pela validação de resgate", () => {
  expect(COUPON_CODE_PATTERN.test(normalizeCouponCode("QAPFREE30"))).toBe(false);
  expect(COUPON_CODE_PATTERN.test(normalizeCouponCode("qap " + "a1".repeat(16)))).toBe(true);
});

it("o banco substitui códigos escolhidos por códigos aleatórios distintos", async () => {
  const { rows } = await db.query<{ code: string }>(`INSERT INTO coupons(code) VALUES ('FREE'),('FREE') RETURNING code`);
  expect(rows).toHaveLength(2);
  for (const row of rows) expect(row.code).toMatch(COUPON_CODE_PATTERN);
  expect(rows[0]?.code).not.toBe(rows[1]?.code);
});

it("editar um cupom não permite substituir o código nem muda o código ao desativar", async () => {
  const { rows } = await db.query<{ code: string }>(`INSERT INTO coupons(code) VALUES ('ADMIN') RETURNING code`);
  const code = rows[0]?.code;
  expect(code).toMatch(COUPON_CODE_PATTERN);
  await expect(db.query(`UPDATE coupons SET code='FREE' WHERE code=$1`, [code])).rejects.toThrow("não pode ser alterado");
  const updated = await db.query<{ code: string; active: boolean }>(`UPDATE coupons SET active=false WHERE code=$1 RETURNING code,active`, [code]);
  expect(updated.rows[0]).toEqual({ code, active: false });
});

it("somente o código aleatório correto concede acesso, sem alterar regras de duração ou duplicidade", async () => {
  await expect(db.query(`SELECT redeem_coupon($1,'FREE')`, [user])).rejects.toThrow("Código inválido");
  expect((await db.query(`SELECT * FROM subscriptions`)).rows).toHaveLength(0);
  const coupon = await db.query<{ code: string }>(`INSERT INTO coupons(code) VALUES ('FREE') RETURNING code`);
  const code = coupon.rows[0]?.code;
  const res = await db.query<{ result: { ok: boolean } }>(`SELECT redeem_coupon($1,$2) AS result`, [user, code]);
  expect(res.rows[0]?.result.ok).toBe(true);
  const sub = await db.query<{ plan: string; status: string; duration: boolean }>(`SELECT plan,status,current_period_end=current_period_start+interval '1 month' AS duration FROM subscriptions`);
  expect(sub.rows[0]).toEqual({ plan: "premium", status: "active", duration: true });
  await expect(db.query(`SELECT redeem_coupon($1,$2)`, [user, code])).rejects.toThrow("limite de usos");
});