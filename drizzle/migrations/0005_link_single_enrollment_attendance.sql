CREATE OR REPLACE FUNCTION public.safe_legacy_attendance_enrollment(student uuid, school uuid, lesson date)
 RETURNS uuid LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
 WITH enrollments AS (
 SELECT sc.id, public.attendance_enrollment_date(sc.enrollment_date) AS starts, sc.status,
 (SELECT count(*) FROM public.completions c WHERE c.student_id=student AND c.school_id=school AND c.course_name=coalesce(co.name,sc.custom_course_name)) AS completion_count,
 (SELECT max(c.end_date) FROM public.completions c WHERE c.student_id=student AND c.school_id=school AND c.course_name=coalesce(co.name,sc.custom_course_name)) AS ends
 FROM public.student_courses sc LEFT JOIN public.courses co ON co.id=sc.course_id WHERE sc.student_id=student AND sc.school_id=school
 ), candidates AS (
 SELECT id FROM enrollments WHERE starts IS NOT NULL AND starts <= lesson AND
 (status='em_andamento' OR (status='finalizado' AND completion_count=1 AND ends>=lesson))
 )
 SELECT CASE
  WHEN (SELECT count(*) FROM enrollments)=1 THEN (SELECT id FROM enrollments LIMIT 1)
  WHEN (SELECT count(*) FROM candidates)=1 AND NOT EXISTS (SELECT 1 FROM enrollments WHERE starts IS NULL OR (starts<=lesson AND status NOT IN ('em_andamento','finalizado')) OR (starts<=lesson AND status='finalizado' AND completion_count<>1)) THEN (SELECT id FROM candidates LIMIT 1)
  ELSE NULL END;
$function$;

UPDATE public.attendance a SET student_course_id = public.safe_legacy_attendance_enrollment(a.student_id,a.school_id,a.date)
WHERE a.student_course_id IS NULL AND public.safe_legacy_attendance_enrollment(a.student_id,a.school_id,a.date) IS NOT NULL;