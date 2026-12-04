DROP POLICY IF EXISTS "Authenticated can read templates" ON public.bulletin_templates;
CREATE POLICY "Active subscribers can read templates" ON public.bulletin_templates
FOR SELECT TO authenticated
USING ((select public.is_premium_user((select auth.uid()))));