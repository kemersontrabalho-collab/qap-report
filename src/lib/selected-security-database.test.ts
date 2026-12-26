import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";

const db = new PGlite();
const owner = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";
const report = "00000000-0000-0000-0000-000000000003";
async function asUser(sql: string) {
  await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub='${owner}';`);
  try { return await db.query(sql); } finally { await db.exec("RESET ROLE;"); }
}

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, banned_until timestamptz);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE TYPE app_role AS ENUM ('fundador','admin','usuario');
    CREATE TABLE user_roles(user_id uuid,role app_role);
    CREATE TABLE notifications(id uuid DEFAULT gen_random_uuid(),title text);
    CREATE TABLE community_knowledge(id uuid DEFAULT gen_random_uuid(),content text);
    CREATE TABLE profiles(id uuid PRIMARY KEY,created_at timestamptz DEFAULT now(),last_seen_at timestamptz,full_name text);
    CREATE TABLE bulletins(id uuid PRIMARY KEY,user_id uuid,created_at timestamptz DEFAULT now(),status text,deleted_at timestamptz,
      bulletin_type text,category text,title text,occurrence_address text,keywords text,context text,content text);
    CREATE TABLE bulletin_knowledge(source_bulletin_id uuid UNIQUE,owner_id uuid,bulletin_type text,category text,title text,
      occurrence_address text,keywords text,context text,content text);
    CREATE TABLE pix_payment_requests(id uuid DEFAULT gen_random_uuid(),user_id uuid,plan text,amount_brl numeric,user_email text,
      status text DEFAULT 'aguardando_aprovacao',decided_at timestamptz,decided_by uuid,admin_note text);
    GRANT SELECT,INSERT,UPDATE,DELETE ON notifications,community_knowledge,profiles,bulletins,bulletin_knowledge,pix_payment_requests TO authenticated;
    GRANT ALL ON pix_payment_requests TO service_role;
    ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
    CREATE POLICY own_profiles ON profiles FOR ALL TO authenticated USING(id=auth.uid()) WITH CHECK(id=auth.uid());
    ALTER TABLE bulletins ENABLE ROW LEVEL SECURITY;
    CREATE POLICY own_bulletins ON bulletins FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
    ALTER TABLE bulletin_knowledge ENABLE ROW LEVEL SECURITY;
    CREATE POLICY own_knowledge ON bulletin_knowledge FOR ALL TO authenticated USING(owner_id=auth.uid()) WITH CHECK(owner_id=auth.uid());
    INSERT INTO auth.users VALUES ('${owner}','owner@example.invalid',NULL),('${other}','other@example.invalid',NULL);
    INSERT INTO user_roles VALUES ('${owner}','fundador');`);
  await db.exec(readFileSync(new URL("../../drizzle/migrations/0009_protect_selected_access_and_audit_records.sql", import.meta.url), "utf8"));
  await db.exec(`ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
    CREATE POLICY founder_notices ON notifications FOR ALL TO authenticated USING(has_role(auth.uid(),'fundador')) WITH CHECK(has_role(auth.uid(),'fundador'));
    ALTER TABLE community_knowledge ENABLE ROW LEVEL SECURITY;
    CREATE POLICY founder_community ON community_knowledge FOR ALL TO authenticated USING(has_role(auth.uid(),'fundador')) WITH CHECK(has_role(auth.uid(),'fundador'));
    CREATE TRIGGER sync_knowledge AFTER INSERT OR UPDATE ON bulletins FOR EACH ROW EXECUTE FUNCTION sync_bulletin_to_knowledge();`);
  // The actual service-only Pix function, not a substitute implementation.
  await db.exec(readFileSync(new URL("../../drizzle/migrations/0001_plano_mensal_10_reais.sql", import.meta.url), "utf8"));
});
afterAll(() => db.close());

it.each(["notifications", "community_knowledge"])("bloqueio de fundador impede escrita em %s com a mesma identidade", async (table) => {
  const field = table === "notifications" ? "title" : "content";
  await asUser(`INSERT INTO ${table}(${field}) VALUES ('permitido')`);
  await db.exec(`UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id='${owner}'`);
  try {
    await expect(asUser(`INSERT INTO ${table}(${field}) VALUES ('bloqueado')`)).rejects.toThrow(/row-level security/);
  } finally { await db.exec(`UPDATE auth.users SET banned_until=NULL WHERE id='${owner}'`); }
});

it("datas de criação de boletins são geradas no servidor e preservadas nas edições", async () => {
  await asUser(`INSERT INTO bulletins(id,user_id,created_at,status) VALUES ('${report}','${owner}','2000-01-01','draft')`);
  await asUser(`UPDATE bulletins SET created_at='2099-01-01' WHERE id='${report}'`);
  const { rows } = await db.query<{ valid: boolean }>(`SELECT created_at BETWEEN now()-interval '1 minute' AND now() AS valid FROM bulletins WHERE id='${report}'`);
  expect(rows[0]?.valid).toBe(true);
});

it("datas de perfis e atividade ignoram valores fabricados sem impedir atualização de presença", async () => {
  await asUser(`INSERT INTO profiles(id,created_at,last_seen_at) VALUES ('${owner}','2000-01-01','2099-01-01')`);
  expect((await db.query<{ last_seen_at: null }>(`SELECT last_seen_at FROM profiles`)).rows[0]?.last_seen_at).toBeNull();
  await asUser(`UPDATE profiles SET created_at='2000-01-01',last_seen_at='2099-01-01' WHERE id='${owner}'`);
  const { rows } = await db.query<{ valid: boolean }>(`SELECT created_at BETWEEN now()-interval '1 minute' AND now() AND last_seen_at BETWEEN now()-interval '1 minute' AND now() AS valid FROM profiles`);
  expect(rows[0]?.valid).toBe(true);
  await asUser(`UPDATE profiles SET full_name='Nome atualizado' WHERE id='${owner}'`);
  expect((await db.query<{ full_name: string }>(`SELECT full_name FROM profiles`)).rows[0]?.full_name).toBe("Nome atualizado");
});

it("históricos não aceitam boletins de outro dono e a sincronização legítima continua funcionando", async () => {
  const victimReport = "00000000-0000-0000-0000-000000000004";
  await db.exec(`INSERT INTO bulletins(id,user_id,status,content) VALUES ('${victimReport}','${other}','draft','Privado')`);
  await expect(asUser(`INSERT INTO bulletin_knowledge(source_bulletin_id,owner_id) VALUES ('${victimReport}','${owner}')`)).rejects.toThrow("Origem do histórico inválida");
  await asUser(`UPDATE bulletins SET status='done',content='Meu histórico' WHERE id='${report}'`);
  await expect(asUser(`UPDATE bulletin_knowledge SET source_bulletin_id='${victimReport}' WHERE source_bulletin_id='${report}'`)).rejects.toThrow("Origem do histórico inválida");
  await asUser(`UPDATE bulletins SET content='Meu histórico corrigido' WHERE id='${report}'`);
  const { rows } = await db.query<{ owner_id: string; content: string }>(`SELECT owner_id,content FROM bulletin_knowledge WHERE source_bulletin_id='${report}'`);
  expect(rows[0]).toEqual({ owner_id: owner, content: "Meu histórico corrigido" });
});

it("usuários não fabricam decisões Pix e o fluxo validado continua criando solicitações pendentes", async () => {
  await expect(asUser(`INSERT INTO pix_payment_requests(user_id,status,decided_at,admin_note) VALUES ('${owner}','aprovado',now(),'Falso')`)).rejects.toThrow(/permission denied/);
  await db.exec(`SET ROLE service_role;`);
  try { await db.query(`SELECT create_pix_payment_request($1,'mensal')`, [owner]); }
  finally { await db.exec("RESET ROLE;"); }
  const { rows } = await db.query<{ status: string; decided_at: null; decided_by: null; admin_note: null; amount_brl: string }>(`SELECT status,decided_at,decided_by,admin_note,amount_brl FROM pix_payment_requests`);
  expect(rows[0]).toEqual({ status: "aguardando_aprovacao", decided_at: null, decided_by: null, admin_note: null, amount_brl: "10.00" });
});