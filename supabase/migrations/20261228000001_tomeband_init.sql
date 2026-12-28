-- Tomeband Supabase Schema & Row Level Security Migration
-- Run this migration in your Supabase SQL Editor (or via `supabase db push`).
-- Security model:
--   - RLS enabled on every public table
--   - Explicit GRANTs to `authenticated` ONLY (zero grants to `anon`)
--   - Every row isolated to `(select auth.uid()) = user_id`
--   - ON DELETE CASCADE from `auth.users(id)`
--   - `delete_my_account()` deletes ONLY the currently authenticated user

-- 1. User profile summary table
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  target_band numeric(2,1) NOT NULL DEFAULT 7.5,
  exam_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Full synced study state (no API keys are ever stored here)
CREATE TABLE IF NOT EXISTS public.user_study_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  client_updated_at bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Keep `updated_at` current automatically
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_study_state_updated_at ON public.user_study_state;
CREATE TRIGGER trg_user_study_state_updated_at
  BEFORE UPDATE ON public.user_study_state
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security on every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_study_state ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke access from anon / PUBLIC and grant ONLY to authenticated
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.user_study_state FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_study_state TO authenticated;

-- RLS Policies: profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
  ON public.profiles FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- RLS Policies: user_study_state
DROP POLICY IF EXISTS "study_state_select_own" ON public.user_study_state;
CREATE POLICY "study_state_select_own"
  ON public.user_study_state FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "study_state_insert_own" ON public.user_study_state;
CREATE POLICY "study_state_insert_own"
  ON public.user_study_state FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "study_state_update_own" ON public.user_study_state;
CREATE POLICY "study_state_update_own"
  ON public.user_study_state FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "study_state_delete_own" ON public.user_study_state;
CREATE POLICY "study_state_delete_own"
  ON public.user_study_state FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Self-service account deletion RPC:
-- Deletes ONLY the currently authenticated user; ON DELETE CASCADE removes all rows in public tables.
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
