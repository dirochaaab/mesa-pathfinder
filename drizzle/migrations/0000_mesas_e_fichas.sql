CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 6)),
  master_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.campaign_members (
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_id, user_id)
);
CREATE TABLE public.sheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  player_name text,
  character_name text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT SELECT, DELETE ON public.campaign_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sheets TO authenticated;
GRANT ALL ON public.campaigns, public.campaign_members, public.sheets TO service_role;

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sheets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_campaign_master(_cid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.campaigns WHERE id = _cid AND master_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_campaign_member(_cid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.campaign_members WHERE campaign_id = _cid AND user_id = auth.uid())
$$;

CREATE POLICY "see own or joined campaigns" ON public.campaigns FOR SELECT TO authenticated
  USING (master_id = auth.uid() OR public.is_campaign_member(id));
CREATE POLICY "create own campaigns" ON public.campaigns FOR INSERT TO authenticated
  WITH CHECK (master_id = auth.uid());
CREATE POLICY "master updates campaign" ON public.campaigns FOR UPDATE TO authenticated
  USING (master_id = auth.uid()) WITH CHECK (master_id = auth.uid());
CREATE POLICY "master deletes campaign" ON public.campaigns FOR DELETE TO authenticated
  USING (master_id = auth.uid());

CREATE POLICY "see own membership or master sees all" ON public.campaign_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_master(campaign_id));
CREATE POLICY "leave or master removes" ON public.campaign_members FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_master(campaign_id));

CREATE POLICY "own sheet or master" ON public.sheets FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_master(campaign_id));
CREATE POLICY "member creates own sheet" ON public.sheets FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_campaign_member(campaign_id));
CREATE POLICY "own sheet or master updates" ON public.sheets FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_master(campaign_id))
  WITH CHECK (user_id = auth.uid() OR public.is_campaign_master(campaign_id));
CREATE POLICY "own sheet or master deletes" ON public.sheets FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_campaign_master(campaign_id));

CREATE OR REPLACE FUNCTION public.join_campaign(_code text, _display_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _cid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT id INTO _cid FROM public.campaigns WHERE code = upper(trim(_code));
  IF _cid IS NULL THEN RAISE EXCEPTION 'Mesa não encontrada'; END IF;
  INSERT INTO public.campaign_members (campaign_id, user_id, display_name)
  VALUES (_cid, auth.uid(), _display_name) ON CONFLICT DO NOTHING;
  RETURN _cid;
END $$;
REVOKE EXECUTE ON FUNCTION public.join_campaign(text, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.join_campaign(text, text) TO authenticated;