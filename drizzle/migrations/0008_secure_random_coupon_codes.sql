CREATE OR REPLACE FUNCTION public.coupons_normalize_code()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.code := 'QAP' || upper(encode(extensions.gen_random_bytes(16), 'hex'));
  ELSIF NEW.code IS DISTINCT FROM OLD.code THEN
    RAISE EXCEPTION 'O código do cupom não pode ser alterado.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_secure_code_format CHECK (code ~ '^QAP[A-F0-9]{32}$');