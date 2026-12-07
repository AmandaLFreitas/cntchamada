CREATE OR REPLACE FUNCTION public.can_access_elisa_agenda()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND display_name IN ('Amanda', 'Elisa', 'Duda', 'Cris', 'Vanderlei')
  );
$$;

REVOKE ALL ON FUNCTION public.can_access_elisa_agenda() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_elisa_agenda() TO authenticated, service_role;

DROP POLICY IF EXISTS "Read elisa_trial_schedule" ON public.elisa_trial_schedule;
DROP POLICY IF EXISTS "Insert elisa_trial_schedule" ON public.elisa_trial_schedule;
DROP POLICY IF EXISTS "Update elisa_trial_schedule" ON public.elisa_trial_schedule;
DROP POLICY IF EXISTS "Delete elisa_trial_schedule" ON public.elisa_trial_schedule;

CREATE POLICY "Read elisa_trial_schedule" ON public.elisa_trial_schedule
FOR SELECT TO authenticated
USING (
  public.can_access_elisa_agenda()
  AND (public.has_school_access(school_id) OR public.has_trial_lessons_all_access())
);

CREATE POLICY "Insert elisa_trial_schedule" ON public.elisa_trial_schedule
FOR INSERT TO authenticated
WITH CHECK (
  public.can_access_elisa_agenda()
  AND (public.has_school_access(school_id) OR public.has_trial_lessons_all_access())
);

CREATE POLICY "Update elisa_trial_schedule" ON public.elisa_trial_schedule
FOR UPDATE TO authenticated
USING (
  public.can_access_elisa_agenda()
  AND (public.has_school_access(school_id) OR public.has_trial_lessons_all_access())
)
WITH CHECK (
  public.can_access_elisa_agenda()
  AND (public.has_school_access(school_id) OR public.has_trial_lessons_all_access())
);

CREATE POLICY "Delete elisa_trial_schedule" ON public.elisa_trial_schedule
FOR DELETE TO authenticated
USING (
  public.can_access_elisa_agenda()
  AND (public.has_school_access(school_id) OR public.has_trial_lessons_all_access())
);