CREATE TABLE public.elisa_trial_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_name text NOT NULL DEFAULT 'Elisa',
  times text[] NOT NULL DEFAULT '{}',
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
  lesson_date date NOT NULL,
  week_start date GENERATED ALWAYS AS ((lesson_date - ((EXTRACT(ISODOW FROM lesson_date)::int - 1)))) STORED,
  school_id uuid NOT NULL REFERENCES public.schools(id),
  observation text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT elisa_trial_schedule_teacher_chk CHECK (teacher_name = 'Elisa'),
  CONSTRAINT elisa_trial_schedule_unique UNIQUE (school_id, lesson_date, times)
);
CREATE INDEX elisa_trial_schedule_week_idx ON public.elisa_trial_schedule (week_start, school_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.elisa_trial_schedule TO authenticated;
GRANT ALL ON public.elisa_trial_schedule TO service_role;
ALTER TABLE public.elisa_trial_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read elisa_trial_schedule" ON public.elisa_trial_schedule FOR SELECT TO authenticated
  USING (public.has_school_access(school_id) OR public.has_trial_lessons_all_access());
CREATE POLICY "Insert elisa_trial_schedule" ON public.elisa_trial_schedule FOR INSERT TO authenticated
  WITH CHECK ((public.has_school_access(school_id) OR public.has_trial_lessons_all_access()) AND public.can_manage_trial_lessons());
CREATE POLICY "Update elisa_trial_schedule" ON public.elisa_trial_schedule FOR UPDATE TO authenticated
  USING ((public.has_school_access(school_id) OR public.has_trial_lessons_all_access()) AND public.can_manage_trial_lessons())
  WITH CHECK ((public.has_school_access(school_id) OR public.has_trial_lessons_all_access()) AND public.can_manage_trial_lessons());
CREATE POLICY "Delete elisa_trial_schedule" ON public.elisa_trial_schedule FOR DELETE TO authenticated
  USING ((public.has_school_access(school_id) OR public.has_trial_lessons_all_access()) AND public.can_manage_trial_lessons());
CREATE TRIGGER elisa_trial_schedule_updated_at BEFORE UPDATE ON public.elisa_trial_schedule
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();