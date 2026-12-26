CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id=r.user_id WHERE r.user_id=_user_id AND r.role=_role AND (u.banned_until IS NULL OR u.banned_until <= now())); $$;

CREATE OR REPLACE FUNCTION public.protect_record_times()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
  IF TG_TABLE_NAME = 'profiles' THEN
    IF TG_OP = 'INSERT' THEN NEW.last_seen_at := NULL;
    ELSIF NEW.last_seen_at IS DISTINCT FROM OLD.last_seen_at THEN NEW.last_seen_at := now(); END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER protect_bulletin_record_times BEFORE INSERT OR UPDATE ON public.bulletins FOR EACH ROW EXECUTE FUNCTION public.protect_record_times();
CREATE TRIGGER protect_profile_record_times BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_record_times();

CREATE OR REPLACE FUNCTION public.validate_knowledge_source_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.bulletins b WHERE b.id=NEW.source_bulletin_id AND b.user_id=NEW.owner_id) THEN
    RAISE EXCEPTION 'Origem do histórico inválida.' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER validate_knowledge_source_owner BEFORE INSERT OR UPDATE ON public.bulletin_knowledge FOR EACH ROW EXECUTE FUNCTION public.validate_knowledge_source_owner();

CREATE OR REPLACE FUNCTION public.sync_bulletin_to_knowledge()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN DELETE FROM public.bulletin_knowledge WHERE source_bulletin_id=OLD.id; RETURN OLD; END IF;
  BEGIN
    IF NEW.status='done' AND NEW.deleted_at IS NULL THEN
      INSERT INTO public.bulletin_knowledge AS bk (source_bulletin_id, owner_id, bulletin_type, category, title, occurrence_address, keywords, context, content)
      VALUES (NEW.id, NEW.user_id, NEW.bulletin_type, NEW.category, NEW.title, NEW.occurrence_address, NEW.keywords, NEW.context, NEW.content)
      ON CONFLICT (source_bulletin_id) DO UPDATE SET owner_id=EXCLUDED.owner_id, bulletin_type=EXCLUDED.bulletin_type, category=EXCLUDED.category, title=EXCLUDED.title, occurrence_address=EXCLUDED.occurrence_address, keywords=EXCLUDED.keywords, context=EXCLUDED.context, content=EXCLUDED.content;
    ELSE DELETE FROM public.bulletin_knowledge WHERE source_bulletin_id=NEW.id; END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'sync_bulletin_to_knowledge falhou: %', SQLERRM;
  END;
  RETURN NEW;
END; $$;

REVOKE INSERT ON public.pix_payment_requests FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_record_times() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_knowledge_source_owner() FROM PUBLIC, anon, authenticated;