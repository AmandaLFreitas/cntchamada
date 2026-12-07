ALTER TABLE public.elisa_trial_schedule ADD COLUMN extra_lessons integer NOT NULL DEFAULT 0;
UPDATE public.elisa_trial_schedule SET extra_lessons = GREATEST(quantity - cardinality(times), 0);
ALTER TABLE public.elisa_trial_schedule DROP CONSTRAINT elisa_trial_schedule_quantity_check;
ALTER TABLE public.elisa_trial_schedule ADD CONSTRAINT elisa_trial_schedule_quantity_check CHECK (quantity >= 1 AND extra_lessons >= 0);
ALTER TABLE public.elisa_trial_schedule ADD CONSTRAINT elisa_trial_schedule_no_sunday CHECK (EXTRACT(ISODOW FROM lesson_date) <> 7) NOT VALID;