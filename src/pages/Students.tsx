import { resolveCourseName, parseScheduleText, scheduleToDayKeys } from '@/lib/enrollment-form-parse';
import { useState, useEffect, useMemo, useRef, type ChangeEvent } from 'react';
import { useStudents, useCourses, useTimeSlots, useCreateStudent, useUpdateStudent, useDeleteStudent, useCompletions } from '@/hooks/use-supabase-data';
import { supabase } from '@/integrations/supabase/client';
import { DateInput } from '@/components/DateInput';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useSchool } from '@/contexts/SchoolContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DAYS_OF_WEEK, getMaxStudentsForSchool } from '@/lib/constants';
import { Plus, Pencil, Trash2, Search, History, BookOpen, BarChart3, Camera, MessageSquare, LifeBuoy } from 'lucide-react';
import { StudentObservationsDialog } from '@/components/StudentObservationsDialog';
import { StudentDetailsDialog } from '@/components/StudentDetailsDialog';
import { StudentFrequencyDialog } from '@/components/StudentFrequencyDialog';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { PhotoLightbox } from '@/components/PhotoLightbox';
import { openWhatsApp, formatPhoneMask, formatCpfMask, formatCepMask } from '@/lib/utils';
import { lookupCepByAddress, type CepMatch } from '@/lib/cep-lookup';
import { ScanLine, Loader2, MapPin } from 'lucide-react';

interface StudentForm {
  full_name: string; street: string; house_number: string; birth_date: string;
  cpf: string; guardian_name: string; guardian_phone: string;
  phone: string;
  cep: string; neighborhood: string; city: string; state: string;
  photo_url: string;
  material_sent: boolean;
  // Course data
  course_id: string; custom_course_name: string;
  enrollment_date: string; first_class_date: string;
  workload: number; status: string; payment_method: string;
  // Schedules
  daySchedules: Record<string, string[]>;
  show_guardian: boolean;
  customScheduleMode: boolean;
}

const PAYMENT_OPTIONS = [
  { value: 'a_vista', label: 'À vista' },
  { value: 'cartao', label: 'Cartão' },
  { value: 'boleto', label: 'Boleto' },
];

const emptyForm: StudentForm = {
  full_name: '', street: '', house_number: '', birth_date: '',
  cpf: '', guardian_name: '', guardian_phone: '',
  phone: '',
  cep: '', neighborhood: '', city: '', state: '',
  photo_url: '',
  material_sent: false,
  course_id: '', custom_course_name: '',
  enrollment_date: '', first_class_date: '',
  workload: 48, status: 'em_andamento', payment_method: '',
  daySchedules: {},
  show_guardian: false,
  customScheduleMode: false,
};

const WEEKDAY_TIMES = [
  { start: '08:00', end: '09:00', label: '08:00 às 09:00' },
  { start: '09:00', end: '10:00', label: '09:00 às 10:00' },
  { start: '10:00', end: '11:00', label: '10:00 às 11:00' },
  { start: '11:00', end: '12:00', label: '11:00 às 12:00' },
  { start: '13:30', end: '14:30', label: '13:30 às 14:30' },
  { start: '14:30', end: '15:30', label: '14:30 às 15:30' },
  { start: '15:30', end: '16:30', label: '15:30 às 16:30' },
  { start: '16:30', end: '17:30', label: '16:30 às 17:30' },
];

const SATURDAY_TIMES = [
  { start: '08:00', end: '09:00', label: '08:00 às 09:00' },
  { start: '09:00', end: '10:00', label: '09:00 às 10:00' },
  { start: '10:00', end: '11:00', label: '10:00 às 11:00' },
  { start: '11:00', end: '12:00', label: '11:00 às 12:00' },
  { start: '13:30', end: '14:30', label: '13:30 às 14:30' },
  { start: '14:30', end: '15:30', label: '14:30 às 15:30' },
];

const STATUS_OPTIONS = [
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'finalizado', label: 'Finalizado' },
  { value: 'desistiu', label: 'Desistiu' },
];

function isMinor(birthDate: string): boolean {
  if (!birthDate) return false;
  const parts = birthDate.split('/');
  let date: Date | null = null;
  if (parts.length === 3) {
    date = new Date(+parts[2], +parts[1] - 1, +parts[0]);
  } else {
    date = new Date(birthDate);
  }
  if (isNaN(date.getTime())) return false;
  const age = (Date.now() - date.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return age < 18;
}

function timeKey(start: string, end: string) {
  return `${start}-${end}`;
}

export default function Students() {
  const { isAdmin } = useAuth();
  const { schoolId, school } = useSchool();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null); // student_course id
  const [form, setForm] = useState<StudentForm>(emptyForm);
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);
  const [addCourseStudentId, setAddCourseStudentId] = useState<string | null>(null);
  const [frequencyStudentId, setFrequencyStudentId] = useState<string | null>(null);
  const [observationsStudentId, setObservationsStudentId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [detailsStudentId, setDetailsStudentId] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fichaInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [lowConfidence, setLowConfidence] = useState<Set<string>>(new Set());
  const [cepLoading, setCepLoading] = useState(false);
  const [cepMatches, setCepMatches] = useState<CepMatch[]>([]);
  const [cepDialogOpen, setCepDialogOpen] = useState(false);

  const highlightCls = (field: string) =>
    lowConfidence.has(field) ? 'border-amber-500 ring-1 ring-amber-500 bg-amber-50 dark:bg-amber-950/30' : '';

  const applyCepMatch = (m: CepMatch) => {
    setForm(f => ({
      ...f,
      cep: formatCepMask(m.cep),
      neighborhood: f.neighborhood || m.bairro,
      city: f.city || m.localidade,
      state: f.state || m.uf,
    }));
    setCepDialogOpen(false);
  };

  const handleCepLookup = async (matches?: CepMatch[]) => {
    const list = matches ?? null;
    if (list) {
      if (list.length === 0) { toast.info('CEP não encontrado para este endereço. Preencha manualmente.'); return; }
      if (list.length === 1) { applyCepMatch(list[0]); toast.success('CEP localizado!'); return; }
      setCepMatches(list);
      setCepDialogOpen(true);
      return;
    }
    if (!form.street.trim() || !form.city.trim() || !form.state.trim()) {
      toast.info('Informe rua, cidade e UF para localizar o CEP.');
      return;
    }
    setCepLoading(true);
    try {
      const found = await lookupCepByAddress(form.state, form.city, form.street);
      if (found.length === 0) { toast.info('CEP não encontrado para este endereço. Preencha manualmente.'); return; }
      // Não sobrescreve um CEP já preenchido sem confirmação
      if (form.cep.trim()) {
        const exact = found.find(m => formatCepMask(m.cep) === form.cep.trim());
        if (!exact && !window.confirm('O CEP encontrado é diferente do informado. Substituir?')) return;
      }
      if (found.length === 1) { applyCepMatch(found[0]); toast.success('CEP localizado!'); return; }
      setCepMatches(found);
      setCepDialogOpen(true);
    } catch {
      toast.error('Serviço de CEP indisponível no momento. Preencha manualmente.');
    } finally {
      setCepLoading(false);
    }
  };

  const handleFichaFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande (máx. 10 MB).');
      return;
    }
    setOcrLoading(true);
    setLowConfidence(new Set());
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
        reader.onerror = () => reject(new Error('read error'));
        reader.readAsDataURL(file);
      });
      const { data, error } = await supabase.functions.invoke('read-enrollment-form', {
        body: { fileData: base64, mimeType: file.type || 'image/jpeg' },
      });
      if (error || !data?.fields) {
        toast.error(data?.error || 'Não foi possível processar o documento. Tente novamente ou preencha manualmente.');
        return;
      }
      const F = data.fields as Record<string, { value: string; confidence: string }>;
      const low = new Set<string>();
      const get = (k: string) => {
        const f = F[k];
        if (!f || !f.value) return '';
        if (f.confidence !== 'alta') low.add(k);
        return f.value;
      };
      const cpf = get('cpf').replace(/\D/g, '');
      const cep = get('cep').replace(/\D/g, '');
      const phone = get('phone').replace(/\D/g, '');
      const gPhone = get('guardian_phone').replace(/\D/g, '');
      const workload = parseInt(get('workload').replace(/\D/g, ''), 10);
      const courseName = get('course');
      const matchedCourse = courseName && courses ? resolveCourseName(courseName, courses) : undefined;
      const scheduleRaw = [get('schedule_text'), `${get('weekdays')} ${get('class_times')}`].find(t => t.trim()) ?? '';
      let parsedDays = scheduleToDayKeys(parseScheduleText(scheduleRaw), timeSlots ?? []);
      if (!Object.keys(parsedDays).length && get('schedule_text')) {
        parsedDays = scheduleToDayKeys(parseScheduleText(`${get('weekdays')} ${get('class_times')}`), timeSlots ?? []);
      }
      const hasParsedSchedule = Object.keys(parsedDays).length > 0;
      const guardianName = get('guardian_name');

      setForm(f => ({
        ...f,
        full_name: get('full_name') || f.full_name,
        cpf: cpf ? formatCpfMask(cpf) : f.cpf,
        birth_date: get('birth_date') || f.birth_date,
        phone: phone ? formatPhoneMask(phone) : f.phone,
        guardian_name: guardianName || f.guardian_name,
        guardian_phone: gPhone ? formatPhoneMask(gPhone) : f.guardian_phone,
        street: get('street') || f.street,
        house_number: get('house_number') || f.house_number,
        neighborhood: get('neighborhood') || f.neighborhood,
        city: get('city') || f.city,
        state: get('state') || f.state,
        cep: cep ? formatCepMask(cep) : f.cep,
        enrollment_date: get('enrollment_date') || f.enrollment_date,
        first_class_date: get('start_date') || f.first_class_date,
        daySchedules: hasParsedSchedule ? parsedDays : f.daySchedules,
        customScheduleMode: hasParsedSchedule ? true : f.customScheduleMode,
        workload: Number.isFinite(workload) && workload > 0 ? workload : f.workload,
        course_id: matchedCourse ? matchedCourse.id : f.course_id,
        custom_course_name: matchedCourse ? '' : (courseName || f.custom_course_name),
        show_guardian: f.show_guardian || !!guardianName,
      }));
      setLowConfidence(low);

      // Integração com CEP: se a ficha não trouxe CEP confiável mas trouxe endereço, tenta localizar
      if (!cep && get('street') && get('city') && get('state')) {
        try {
          const found = await lookupCepByAddress(get('state'), get('city'), get('street'));
          if (found.length === 1) {
            applyCepMatch(found[0]);
          } else if (found.length > 1) {
            setCepMatches(found);
            setCepDialogOpen(true);
          }
        } catch { /* CEP manual */ }
      }

      toast.success('Leitura concluída! Revise os campos destacados antes de salvar.');
    } catch {
      toast.error('Não foi possível processar o documento. Tente novamente ou preencha manualmente.');
    } finally {
      setOcrLoading(false);
    }
  };

  const { data: students } = useStudents(false); // all students
  const { data: courses } = useCourses();
  const { data: timeSlots } = useTimeSlots();
  const { data: completions } = useCompletions();
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const deleteStudent = useDeleteStudent();
  const qc = useQueryClient();

  // Fetch which students have observations
  const studentIds = students?.map((s: any) => s.id) ?? [];
  const { data: studentsWithObs } = useQuery({
    queryKey: ['students_with_obs', studentIds, schoolId],
    enabled: studentIds.length > 0 && !!schoolId,
    queryFn: async () => {
      const { data } = await supabase
        .from('student_observations')
        .select('student_id')
        .eq('school_id', schoolId!)
        .in('student_id', studentIds);
      const set = new Set<string>();
      data?.forEach(r => set.add(r.student_id));
      return set;
    },
  });

  // Fetch which student_courses are flagged for Rescue
  const { data: rescueFlagged } = useQuery({
    queryKey: ['rescue_flags', schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from('student_courses')
        .select('id, student_id')
        .eq('school_id', schoolId!)
        .eq('rescue_flagged', true);
      const byStudent = new Set<string>();
      const byCourse = new Set<string>();
      (data ?? []).forEach((r: any) => { byStudent.add(r.student_id); byCourse.add(r.id); });
      return { byStudent, byCourse };
    },
  });

  const toggleRescueStudent = useMutation({
    mutationFn: async ({ studentId, value }: { studentId: string; value: boolean }) => {
      // Toggle on the student's first active course (or first course if none active)
      const { data: scs } = await (supabase as any)
        .from('student_courses')
        .select('id, is_active')
        .eq('school_id', schoolId!)
        .eq('student_id', studentId);
      const target = (scs ?? []).find((sc: any) => sc.is_active) ?? (scs ?? [])[0];
      if (!target) return;
      const { error } = await (supabase as any)
        .from('student_courses')
        .update({ rescue_flagged: value })
        .eq('id', target.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['rescue_flags'] });
      qc.invalidateQueries({ queryKey: ['rescue'] });
      qc.invalidateQueries({ queryKey: ['slot_students'] });
      toast.success('Atualizado');
    },
  });

  const slotLookup = useMemo(() => {
    const map: Record<string, string> = {};
    timeSlots?.forEach(ts => {
      map[`${ts.day_of_week}|${timeKey(ts.start_time, ts.end_time)}`] = ts.id;
    });
    return map;
  }, [timeSlots]);

  const reverseSlotLookup = useMemo(() => {
    const map: Record<string, { day: string; time: string }> = {};
    timeSlots?.forEach(ts => {
      map[ts.id] = { day: ts.day_of_week, time: timeKey(ts.start_time, ts.end_time) };
    });
    return map;
  }, [timeSlots]);

  // Load schedules when editing a student_course
  const { data: editSchedules } = useQuery({
    queryKey: ['edit_schedules_sc', editingCourseId],
    enabled: !!editingCourseId,
    queryFn: async () => {
      const { data } = await supabase.from('student_schedules')
        .select('time_slot_id')
        .eq('student_course_id', editingCourseId!);
      return data?.map(s => s.time_slot_id) ?? [];
    },
  });

  useEffect(() => {
    if (editingCourseId && editSchedules && Object.keys(reverseSlotLookup).length > 0) {
      const daySchedules: Record<string, string[]> = {};
      editSchedules.forEach(tsId => {
        const info = reverseSlotLookup[tsId];
        if (info) {
          if (!daySchedules[info.day]) daySchedules[info.day] = [];
          if (!daySchedules[info.day].includes(info.time)) {
            daySchedules[info.day].push(info.time);
          }
        }
      });

      // Auto-detect if custom schedule mode is needed
      // Check if paired days have matching times (Segunda↔Quarta, Terça↔Quinta)
      const pairs: [string, string][] = [['Segunda', 'Quarta'], ['Terça', 'Quinta']];
      let isCustom = false;
      for (const [a, b] of pairs) {
        const timesA = (daySchedules[a] || []).sort().join(',');
        const timesB = (daySchedules[b] || []).sort().join(',');
        if (timesA !== timesB) {
          isCustom = true;
          break;
        }
      }
      // If any non-paired day has schedules (e.g., only Sábado without matching pair structure)
      const hasSabado = (daySchedules['Sábado'] || []).length > 0;
      const hasWeekday = Object.keys(daySchedules).some(d => d !== 'Sábado');
      // Check if only one day of a pair has schedules
      for (const [a, b] of pairs) {
        const hasA = (daySchedules[a] || []).length > 0;
        const hasB = (daySchedules[b] || []).length > 0;
        if (hasA !== hasB) {
          isCustom = true;
          break;
        }
      }

      setForm(f => ({ ...f, daySchedules, customScheduleMode: isCustom }));
    }
  }, [editingCourseId, editSchedules, reverseSlotLookup]);

  // Filter students - show each student once
  const filtered = useMemo(() => {
    const list = students ?? [];
    if (!search) return list;
    return list.filter((s: any) =>
      s.full_name?.toLowerCase().includes(search.toLowerCase())
    );
  }, [students, search]);

  const openNew = () => {
    setEditingStudentId(null);
    setEditingCourseId(null);
    setAddCourseStudentId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const fetchPii = async (studentId: string) => {
    if (!isAdmin) return null;
    const { data } = await (supabase as any).rpc('get_student_pii', { _id: studentId });
    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  };

  const openAddCourse = async (studentId: string, student: any) => {
    setEditingStudentId(null);
    setEditingCourseId(null);
    setAddCourseStudentId(studentId);
    const pii = await fetchPii(studentId);
    setForm({
      ...emptyForm,
      full_name: student.full_name ?? '',
      street: pii?.street ?? student.street ?? '',
      house_number: pii?.house_number ?? student.house_number ?? '',
      birth_date: student.birth_date ?? '',
      cpf: formatCpfMask(pii?.cpf ?? student.cpf ?? ''),
      guardian_name: pii?.guardian_name ?? student.guardian_name ?? '',
      guardian_phone: pii?.guardian_phone ?? student.guardian_phone ?? '',
      cep: formatCepMask(pii?.cep ?? student.cep ?? ''),
      neighborhood: pii?.neighborhood ?? student.neighborhood ?? '',
      city: pii?.city ?? student.city ?? '',
      state: pii?.state ?? student.state ?? '',
      show_guardian: !!(pii?.guardian_name ?? student.guardian_name) || isMinor(student.birth_date ?? ''),
    });
    setLowConfidence(new Set());
    setDialogOpen(true);
  };

  const openEditCourse = async (student: any, sc: any) => {
    setEditingStudentId(student.id);
    setEditingCourseId(sc.id);
    setAddCourseStudentId(null);
    const [pii, schedRes] = await Promise.all([
      fetchPii(student.id),
      supabase.from('student_schedules').select('time_slot_id').eq('student_course_id', sc.id),
    ]);
    let paymentMethod = sc.payment_method ?? '';
    if (isAdmin && !paymentMethod) {
      const { data: pm } = await (supabase as any).rpc('get_student_course_payment', { _id: sc.id });
      if (pm) paymentMethod = pm;
    }

    // Build daySchedules directly from DB so the dialog opens with horários pre-selected
    const tsIds = (schedRes.data ?? []).map((r: any) => r.time_slot_id);
    const daySchedules: Record<string, string[]> = {};
    tsIds.forEach((tsId: string) => {
      const info = reverseSlotLookup[tsId];
      if (!info) return;
      if (!daySchedules[info.day]) daySchedules[info.day] = [];
      if (!daySchedules[info.day].includes(info.time)) daySchedules[info.day].push(info.time);
    });
    const pairs: [string, string][] = [['Segunda', 'Quarta'], ['Terça', 'Quinta']];
    let isCustom = false;
    for (const [a, b] of pairs) {
      const tA = (daySchedules[a] || []).slice().sort().join(',');
      const tB = (daySchedules[b] || []).slice().sort().join(',');
      if (tA !== tB) { isCustom = true; break; }
    }

    setForm({
      full_name: student.full_name ?? '',
      street: pii?.street ?? student.street ?? '',
      house_number: pii?.house_number ?? student.house_number ?? '',
      birth_date: student.birth_date ?? '',
      cpf: formatCpfMask(pii?.cpf ?? student.cpf ?? ''),
      guardian_name: pii?.guardian_name ?? student.guardian_name ?? '',
      guardian_phone: pii?.guardian_phone ?? student.guardian_phone ?? '',
      phone: formatPhoneMask((student as any).phone ?? ''),
      cep: formatCepMask(pii?.cep ?? (student as any).cep ?? ''),
      neighborhood: pii?.neighborhood ?? (student as any).neighborhood ?? '',
      city: pii?.city ?? (student as any).city ?? '',
      state: pii?.state ?? (student as any).state ?? '',
      photo_url: student.photo_url ?? '',
      material_sent: (student as any).material_sent ?? false,
      course_id: sc.course_id ?? '',
      custom_course_name: sc.custom_course_name ?? '',
      enrollment_date: sc.enrollment_date ?? '',
      first_class_date: sc.first_class_date ?? '',
      workload: sc.workload ?? 48,
      status: sc.status || 'em_andamento',
      payment_method: paymentMethod,
      daySchedules,
      show_guardian: !!(pii?.guardian_name ?? student.guardian_name) || isMinor(student.birth_date ?? ''),
      customScheduleMode: isCustom,
    });
    setDialogOpen(true);
  };

  const computeScheduleIds = (daySchedules: Record<string, string[]>): string[] => {
    const ids: string[] = [];
    for (const [day, times] of Object.entries(daySchedules)) {
      for (const time of times) {
        const id = slotLookup[`${day}|${time}`];
        if (id) ids.push(id);
      }
    }
    return ids;
  };

  const checkDuplicate = async (name: string): Promise<{ id: string; student: any } | null> => {
    if (!name.trim() || !schoolId) return null;
    const { data } = await supabase
      .from('students')
      .select('*')
      .eq('school_id', schoolId)
      .ilike('full_name', name.trim());
    if (data && data.length > 0) return { id: data[0].id, student: data[0] };
    return null;
  };

  const handleSave = async () => {
    const schedules = computeScheduleIds(form.daySchedules);
    const shouldDeactivate = form.status === 'finalizado' || form.status === 'desistiu';

    // Enforce per-school slot capacity for new enrollments
    if (!shouldDeactivate && schedules.length > 0 && schoolId) {
      const max = getMaxStudentsForSchool(school?.slug);
      // Which slots are new (not already occupied by this student_course)?
      const existingIds = new Set<string>((editSchedules ?? []).map((r: any) => r.time_slot_id));
      const newSlotIds = schedules.filter(id => !existingIds.has(id));
      if (newSlotIds.length > 0) {
        const { data: occ } = await supabase
          .from('student_schedules')
          .select('time_slot_id, student_id')
          .eq('school_id', schoolId)
          .in('time_slot_id', newSlotIds);
        const counts = new Map<string, Set<string>>();
        (occ ?? []).forEach((r: any) => {
          if (editingStudentId && r.student_id === editingStudentId) return;
          if (!counts.has(r.time_slot_id)) counts.set(r.time_slot_id, new Set());
          counts.get(r.time_slot_id)!.add(r.student_id);
        });
        const full = newSlotIds.find(id => (counts.get(id)?.size ?? 0) >= max);
        if (full) {
          const slot = timeSlots?.find((s: any) => s.id === full);
          toast.error(`Horário lotado (${max} alunos): ${slot ? `${slot.day_of_week} ${slot.start_time}` : ''}. Escolha outro horário.`);
          return;
        }
      }
    }


    const guardianVisible = form.show_guardian || isMinor(form.birth_date);
    const personalData: any = {
      full_name: form.full_name || null,
      birth_date: form.birth_date || null,
      guardian_name: guardianVisible ? (form.guardian_name?.trim() || null) : null,
      guardian_phone: guardianVisible ? (form.guardian_phone?.trim() ? formatPhoneMask(form.guardian_phone) : null) : null,
      phone: form.phone ? formatPhoneMask(form.phone) : null,
      photo_url: form.photo_url || null,
      material_sent: form.material_sent,
    };
    if (isAdmin) {
      personalData.street = form.street || null;
      personalData.house_number = form.house_number || null;
      personalData.cpf = form.cpf ? form.cpf.replace(/\D/g, '') : null;
      personalData.cep = form.cep ? form.cep.replace(/\D/g, '') : null;
      personalData.neighborhood = form.neighborhood || null;
      personalData.city = form.city || null;
      personalData.state = form.state ? form.state.toUpperCase().slice(0, 2) : null;
    }

    // Adding a new course to existing student
    if (addCourseStudentId) {
      createStudent.mutate({
        ...personalData,
        existingStudentId: addCourseStudentId,
        course_id: form.course_id || null,
        custom_course_name: form.custom_course_name || null,
        enrollment_date: form.enrollment_date || null,
        first_class_date: form.first_class_date || null,
        workload: form.workload,
        status: form.status,
        payment_method: isAdmin ? form.payment_method || null : undefined,
        schedules: shouldDeactivate ? [] : schedules,
      }, {
        onSuccess: () => { toast.success('Curso adicionado ao aluno!'); setDialogOpen(false); },
        onError: () => toast.error('Erro ao adicionar curso'),
      });
      return;
    }

    // Editing existing student + course
    if (editingStudentId && editingCourseId) {
      updateStudent.mutate({
        id: editingStudentId,
        studentCourseId: editingCourseId,
        ...personalData,
        course_id: form.course_id || null,
        custom_course_name: form.custom_course_name || null,
        enrollment_date: form.enrollment_date || null,
        first_class_date: form.first_class_date || null,
        workload: form.workload,
        status: form.status,
        payment_method: isAdmin ? form.payment_method || null : undefined,
        is_active: !shouldDeactivate,
        schedules: shouldDeactivate ? [] : schedules,
      }, {
        onSuccess: () => { toast.success('Aluno atualizado!'); setDialogOpen(false); },
        onError: () => toast.error('Erro ao atualizar aluno'),
      });
      return;
    }

    // Creating new student - check for duplicate
    if (form.full_name.trim()) {
      const existing = await checkDuplicate(form.full_name);
      if (existing) {
        const confirmed = confirm(
          `Já existe um aluno com o nome "${form.full_name}". Deseja adicionar um novo curso a este aluno?`
        );
        if (confirmed) {
          createStudent.mutate({
            ...personalData,
            existingStudentId: existing.id,
            course_id: form.course_id || null,
            custom_course_name: form.custom_course_name || null,
            enrollment_date: form.enrollment_date || null,
            first_class_date: form.first_class_date || null,
            workload: form.workload,
            status: form.status,
            payment_method: isAdmin ? form.payment_method || null : undefined,
            schedules: shouldDeactivate ? [] : schedules,
          }, {
            onSuccess: () => { toast.success('Curso adicionado ao aluno existente!'); setDialogOpen(false); },
            onError: () => toast.error('Erro ao adicionar curso'),
          });
          return;
        } else {
          return;
        }
      }
    }

    // Create new student + course
    createStudent.mutate({
      ...personalData,
      course_id: form.course_id || null,
      custom_course_name: form.custom_course_name || null,
      enrollment_date: form.enrollment_date || null,
      first_class_date: form.first_class_date || null,
      workload: form.workload,
      status: form.status,
      payment_method: isAdmin ? form.payment_method || null : undefined,
      schedules: shouldDeactivate ? [] : schedules,
    }, {
      onSuccess: () => { toast.success('Aluno cadastrado!'); setDialogOpen(false); },
      onError: () => toast.error('Erro ao cadastrar aluno'),
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este aluno e todos os seus cursos?')) {
      deleteStudent.mutate(id, {
        onSuccess: () => toast.success('Aluno excluído!'),
      });
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!schoolId) { toast.error('Nenhuma unidade selecionada'); return; }
    setUploadingPhoto(true);
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${schoolId}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('student-photos')
        .upload(fileName, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('student-photos').getPublicUrl(fileName);
      setForm(f => ({ ...f, photo_url: urlData.publicUrl }));
      toast.success('Foto enviada!');
    } catch (err) {
      toast.error('Erro ao enviar foto');
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const getPairedDay = (day: string): string | null => {
    const pairs: Record<string, string> = {
      'Segunda': 'Quarta', 'Quarta': 'Segunda',
      'Terça': 'Quinta', 'Quinta': 'Terça',
    };
    return pairs[day] || null;
  };

  const toggleDayTime = (day: string, time: string) => {
    setForm(f => {
      const newDaySchedules = { ...f.daySchedules };
      const applyToggle = (d: string) => {
        const current = newDaySchedules[d] || [];
        const updated = current.includes(time)
          ? current.filter(t => t !== time)
          : [...current, time];
        if (updated.length === 0) {
          delete newDaySchedules[d];
        } else {
          newDaySchedules[d] = updated;
        }
      };
      applyToggle(day);
      if (!f.customScheduleMode) {
        const paired = getPairedDay(day);
        if (paired) applyToggle(paired);
      }
      return { ...f, daySchedules: newDaySchedules };
    });
  };

  const showGuardian = form.show_guardian || isMinor(form.birth_date);

  const historyStudent = students?.find((s: any) => s.id === historyStudentId);
  const studentCompletions = completions?.filter(c => c.student_id === historyStudentId) ?? [];

  const getStatusLabel = (status: string) => {
    return STATUS_OPTIONS.find(o => o.value === status)?.label || status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'finalizado': return 'text-green-600';
      case 'desistiu': return 'text-destructive';
      default: return 'text-primary';
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <h1 className="text-xl sm:text-2xl font-bold">Alunos</h1>
        <Button onClick={openNew} className="w-full sm:w-auto"><Plus className="h-4 w-4 mr-1" /> Novo Aluno</Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar aluno..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="grid gap-2">
        {filtered.map((s: any) => (
          <div key={s.id} className="bg-card border rounded-lg px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Avatar className="h-8 w-8 shrink-0 cursor-pointer" onClick={() => s.photo_url && setLightboxUrl(s.photo_url)}>
                {s.photo_url && <AvatarImage src={s.photo_url} alt={s.full_name} />}
                <AvatarFallback className="text-xs">{(s.full_name || '?')[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => setDetailsStudentId(s.id)}
                className="font-medium truncate text-sm sm:text-base text-left hover:underline flex items-center gap-1.5 min-w-0"
                title="Ver dados do aluno"
              >
                <span className="truncate">{s.full_name || 'Sem nome'}</span>
                {studentsWithObs?.has(s.id) && (
                  <span className="shrink-0 h-2 w-2 rounded-full bg-destructive" title="Possui observações" />
                )}
              </button>
            </div>
            <div className="flex gap-1 ml-auto">
              <Button size="icon" variant="ghost" className="relative" onClick={() => setObservationsStudentId(s.id)} title="Observações">
                <MessageSquare className="h-4 w-4" />
                {studentsWithObs?.has(s.id) && (
                  <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-destructive border-2 border-card" />
                )}
              </Button>
              <Button size="icon" variant="ghost" onClick={() => setFrequencyStudentId(s.id)} title="Frequência">
                <BarChart3 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => setHistoryStudentId(s.id)} title="Histórico">
                <History className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => toggleRescueStudent.mutate({ studentId: s.id, value: !rescueFlagged?.byStudent.has(s.id) })} title={rescueFlagged?.byStudent.has(s.id) ? 'Remover do Resgate' : 'Enviar para Resgate'}>
                <LifeBuoy className={`h-4 w-4 ${rescueFlagged?.byStudent.has(s.id) ? 'text-orange-600 fill-orange-100' : 'text-muted-foreground'}`} />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => {
                const activeSc = (s.student_courses ?? []).find((sc: any) => sc.is_active);
                if (activeSc) {
                  openEditCourse(s, activeSc);
                } else if (s.student_courses?.length > 0) {
                  openEditCourse(s, s.student_courses[0]);
                } else {
                  openAddCourse(s.id, s);
                }
              }} title="Editar">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => handleDelete(s.id)} title="Excluir">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-muted-foreground text-center py-8">Nenhum aluno encontrado.</p>}
      </div>

      {/* Course History Dialog */}
      <Dialog open={!!historyStudentId} onOpenChange={() => setHistoryStudentId(null)}>
        <DialogContent className="max-w-lg w-[95vw] max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Histórico - {historyStudent?.full_name || 'Aluno'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Button size="sm" variant="outline" onClick={() => { if (historyStudentId && historyStudent) { openAddCourse(historyStudentId, historyStudent); setHistoryStudentId(null); } }}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Curso
            </Button>

            {historyStudent?.student_courses?.filter((sc: any) => sc.is_active).length > 0 && (
              <>
                <p className="text-sm font-medium text-muted-foreground">Cursos Ativos</p>
                {historyStudent.student_courses.filter((sc: any) => sc.is_active).map((sc: any) => (
                  <div key={sc.id} className="border rounded-lg p-3 bg-primary/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{sc.courses?.name || sc.custom_course_name || 'Sem curso'}</p>
                        <p className="text-xs text-muted-foreground">Carga horária: {sc.workload}h</p>
                        {sc.enrollment_date && <p className="text-xs text-muted-foreground">Matrícula: {sc.enrollment_date}</p>}
                        {sc.first_class_date && <p className="text-xs text-muted-foreground">Início: {sc.first_class_date}</p>}
                        <p className={`text-xs font-medium ${getStatusColor(sc.status)}`}>{getStatusLabel(sc.status)}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => { openEditCourse(historyStudent, sc); setHistoryStudentId(null); }} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={async () => {
                          if (!confirm('Remover este curso do histórico?')) return;
                          // Delete schedules first, then student_course
                          await supabase.from('student_schedules').delete().eq('student_course_id', sc.id);
                          const scTableDyn = (supabase as any).from('student_courses');
                          await scTableDyn.delete().eq('id', sc.id);
                          toast.success('Curso removido!');
                          // Force refetch
                          window.location.reload();
                        }} title="Remover">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {historyStudent?.student_courses?.filter((sc: any) => !sc.is_active).length > 0 && (
              <>
                <p className="text-sm font-medium text-muted-foreground">Cursos Inativos</p>
                {historyStudent.student_courses.filter((sc: any) => !sc.is_active).map((sc: any) => (
                  <div key={sc.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{sc.courses?.name || sc.custom_course_name || 'Sem curso'}</p>
                        <p className={`text-xs font-medium ${getStatusColor(sc.status)}`}>{getStatusLabel(sc.status)}</p>
                        {sc.enrollment_date && <p className="text-xs text-muted-foreground">Matrícula: {sc.enrollment_date}</p>}
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" onClick={() => { openEditCourse(historyStudent, sc); setHistoryStudentId(null); }} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={async () => {
                          if (!confirm('Remover este curso do histórico?')) return;
                          await supabase.from('student_schedules').delete().eq('student_course_id', sc.id);
                          const scTableDyn = (supabase as any).from('student_courses');
                          await scTableDyn.delete().eq('id', sc.id);
                          toast.success('Curso removido!');
                          window.location.reload();
                        }} title="Remover">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {studentCompletions.length > 0 && (
              <>
                <p className="text-sm font-medium text-muted-foreground">Cursos Concluídos (histórico)</p>
                {studentCompletions.map(c => (
                  <div key={c.id} className="border rounded-lg p-3">
                    <p className="font-medium">{c.course_name || 'N/A'}</p>
                    <p className="text-xs text-muted-foreground">{c.start_date ?? '-'} → {c.end_date}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Student Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {addCourseStudentId ? 'Adicionar Curso' : editingStudentId ? 'Editar Aluno / Curso' : 'Novo Aluno'}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            {/* Personal Data */}
            {/* Photo Upload */}
            <div className="flex items-center gap-4 mb-2">
              <Avatar className="h-16 w-16 cursor-pointer" onClick={() => form.photo_url && setLightboxUrl(form.photo_url)}>
                {form.photo_url && <AvatarImage src={form.photo_url} alt="Foto" />}
                <AvatarFallback><Camera className="h-6 w-6 text-muted-foreground" /></AvatarFallback>
              </Avatar>
              <div>
                <input type="file" accept="image/*" ref={photoInputRef} onChange={handlePhotoUpload} className="hidden" />
                <Button type="button" variant="outline" size="sm" onClick={() => photoInputRef.current?.click()} disabled={uploadingPhoto}>
                  {uploadingPhoto ? 'Enviando...' : form.photo_url ? 'Trocar foto' : 'Adicionar foto'}
                </Button>
                {form.photo_url && (
                  <Button type="button" variant="ghost" size="sm" className="ml-2 text-destructive" onClick={() => setForm(f => ({ ...f, photo_url: '' }))}>
                    Remover
                  </Button>
                )}
              </div>
            </div>

            {/* Leitura de ficha de matrícula por foto/PDF */}
            <div className="rounded-md border border-border/60 bg-muted/20 px-2.5 py-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-xs font-medium text-muted-foreground">Preenchimento automático</span>
                <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFichaFile} className="hidden" />
                <input type="file" accept="image/*,application/pdf" ref={fichaInputRef} onChange={handleFichaFile} className="hidden" />
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => cameraInputRef.current?.click()} disabled={ocrLoading} title="Enviar foto legível da ficha de matrícula (boa iluminação, sem cortes)">
                  {ocrLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Camera className="h-3 w-3 mr-1" />}
                  Fotografar
                </Button>
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => fichaInputRef.current?.click()} disabled={ocrLoading} title="Enviar imagem ou PDF digitalizado da ficha">
                  {ocrLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <ScanLine className="h-3 w-3 mr-1" />}
                  Imagem / PDF
                </Button>
                {ocrLoading && <span className="text-xs text-muted-foreground">Lendo a ficha...</span>}
              </div>
              {lowConfidence.size > 0 && !ocrLoading && (
                <p className="text-xs text-amber-600 dark:text-amber-500">Campos em laranja: leitura incerta, confira antes de salvar.</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Nome completo</Label><Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} disabled={!!addCourseStudentId} className={highlightCls('full_name')} /></div>
              {isAdmin && (
                <div>
                  <Label>CPF</Label>
                  <Input
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    maxLength={14}
                    value={form.cpf}
                    onChange={e => setForm(f => ({ ...f, cpf: formatCpfMask(e.target.value) }))}
                    className={highlightCls('cpf')}
                  />
                </div>
              )}
              {isAdmin && <div><Label>Rua</Label><Input value={form.street} onChange={e => setForm(f => ({ ...f, street: e.target.value }))} className={highlightCls('street')} /></div>}
              {isAdmin && <div><Label>Número da Casa</Label><Input inputMode="numeric" value={form.house_number} onChange={e => setForm(f => ({ ...f, house_number: e.target.value }))} className={highlightCls('house_number')} /></div>}
              {isAdmin && <div><Label>Bairro</Label><Input value={form.neighborhood} onChange={e => setForm(f => ({ ...f, neighborhood: e.target.value }))} className={highlightCls('neighborhood')} /></div>}
              {isAdmin && <div><Label>Cidade</Label><Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className={highlightCls('city')} /></div>}
              {isAdmin && <div><Label>Estado (UF)</Label><Input maxLength={2} placeholder="PR" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') }))} className={highlightCls('state')} /></div>}
              {isAdmin && (
                <div>
                  <Label>CEP</Label>
                  <div className="flex gap-2">
                    <Input
                      inputMode="numeric"
                      placeholder="00000-000"
                      maxLength={9}
                      value={form.cep}
                      onChange={e => setForm(f => ({ ...f, cep: formatCepMask(e.target.value) }))}
                      className={highlightCls('cep')}
                    />
                    <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={() => handleCepLookup()} disabled={cepLoading} title="Localizar CEP pelo endereço">
                      {cepLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                      <span className="ml-1 hidden sm:inline">Buscar</span>
                    </Button>
                  </div>
                </div>
              )}
              <div>
                <Label>Telefone</Label>
                <Input
                  type="tel"
                  inputMode="numeric"
                  placeholder="(99) 99999-9999"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: formatPhoneMask(e.target.value) }))}
                />
              </div>
              <div><Label>Data de nascimento</Label><DateInput value={form.birth_date} onChange={v => setForm(f => ({ ...f, birth_date: v }))} /></div>
              {isAdmin && <div><Label>Data da matrícula</Label><DateInput value={form.enrollment_date} onChange={v => setForm(f => ({ ...f, enrollment_date: v }))} /></div>}
              <div><Label>Data do primeiro dia de aula</Label><DateInput value={form.first_class_date} onChange={v => setForm(f => ({ ...f, first_class_date: v }))} /></div>
            </div>

            {showGuardian && (
              <div className="border rounded-lg p-4 bg-muted/30">
                <h3 className="font-semibold mb-3">Responsável</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><Label>Nome do responsável</Label><Input value={form.guardian_name} onChange={e => setForm(f => ({ ...f, guardian_name: e.target.value }))} /></div>
                  <div><Label>Telefone do responsável</Label><Input type="tel" inputMode="numeric" placeholder="(99) 99999-9999" value={form.guardian_phone} onChange={e => setForm(f => ({ ...f, guardian_phone: formatPhoneMask(e.target.value) }))} /></div>
                </div>
              </div>
            )}
            {!isMinor(form.birth_date) && !form.show_guardian && (
              <Button variant="outline" size="sm" className="w-fit" onClick={() => setForm(f => ({ ...f, show_guardian: true }))}>
                + Adicionar responsável
              </Button>
            )}

            {/* Course Data */}
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-3">Dados do Curso</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Curso</Label>
                  <Select value={form.course_id} onValueChange={v => setForm(f => ({ ...f, course_id: v === 'custom' ? '' : v, custom_course_name: v === 'custom' ? f.custom_course_name : '' }))}>
                    <SelectTrigger><SelectValue placeholder="Selecionar curso" /></SelectTrigger>
                    <SelectContent>
                      {courses?.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      <SelectItem value="custom">Outro (digitar)</SelectItem>
                    </SelectContent>
                  </Select>
                  {!form.course_id && form.custom_course_name !== undefined && (
                    <Input className="mt-2" placeholder="Nome do curso" value={form.custom_course_name} onChange={e => setForm(f => ({ ...f, custom_course_name: e.target.value }))} />
                  )}
                </div>
                <div>
                  <Label>Carga Horária (horas)</Label>
                  <Input type="number" min={1} value={form.workload} onChange={e => setForm(f => ({ ...f, workload: parseInt(e.target.value) || 48 }))} />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {isAdmin && (
                  <div>
                    <Label>Forma de pagamento</Label>
                    <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                      <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                      <SelectContent>
                        {PAYMENT_OPTIONS.map(o => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            {/* Schedule Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="font-semibold">Dias e Horários</Label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <Switch
                    checked={form.customScheduleMode}
                    onCheckedChange={v => setForm(f => ({ ...f, customScheduleMode: v, daySchedules: {} }))}
                  />
                  Horários personalizados
                </label>
              </div>

              <p className="text-xs text-muted-foreground mb-3">
                {form.customScheduleMode
                  ? 'Modo personalizado: selecione livremente qualquer combinação de dia e horário.'
                  : 'Modo padrão: Segunda↔Quarta e Terça↔Quinta são pareados automaticamente.'}
              </p>

              {!form.customScheduleMode ? (
                <div className="space-y-3">
                  <div className="border rounded-lg p-3">
                    <span className="font-medium text-sm block mb-2">Segunda e Quarta</span>
                    <div className="flex flex-wrap gap-2 ml-2">
                      {WEEKDAY_TIMES.map(t => {
                        const tk = timeKey(t.start, t.end);
                        return (
                          <label key={tk} className="flex items-center gap-1.5 text-sm cursor-pointer">
                            <Checkbox checked={(form.daySchedules['Segunda'] || []).includes(tk)} onCheckedChange={() => toggleDayTime('Segunda', tk)} />
                            {t.label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="border rounded-lg p-3">
                    <span className="font-medium text-sm block mb-2">Terça e Quinta</span>
                    <div className="flex flex-wrap gap-2 ml-2">
                      {WEEKDAY_TIMES.map(t => {
                        const tk = timeKey(t.start, t.end);
                        return (
                          <label key={tk} className="flex items-center gap-1.5 text-sm cursor-pointer">
                            <Checkbox checked={(form.daySchedules['Terça'] || []).includes(tk)} onCheckedChange={() => toggleDayTime('Terça', tk)} />
                            {t.label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="border rounded-lg p-3">
                    <span className="font-medium text-sm block mb-2">Sábado</span>
                    <div className="flex flex-wrap gap-2 ml-2">
                      {SATURDAY_TIMES.map(t => {
                        const tk = timeKey(t.start, t.end);
                        return (
                          <label key={tk} className="flex items-center gap-1.5 text-sm cursor-pointer">
                            <Checkbox checked={(form.daySchedules['Sábado'] || []).includes(tk)} onCheckedChange={() => toggleDayTime('Sábado', tk)} />
                            {t.label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {DAYS_OF_WEEK.map(day => {
                    const dayTimes = form.daySchedules[day] || [];
                    const times = day === 'Sábado' ? SATURDAY_TIMES : WEEKDAY_TIMES;
                    return (
                      <div key={day} className="border rounded-lg p-3">
                        <span className="font-medium text-sm block mb-2">{day}</span>
                        <div className="flex flex-wrap gap-2 ml-2">
                          {times.map(t => {
                            const tk = timeKey(t.start, t.end);
                            return (
                              <label key={tk} className="flex items-center gap-1.5 text-sm cursor-pointer">
                                <Checkbox checked={dayTimes.includes(tk)} onCheckedChange={() => toggleDayTime(day, tk)} />
                                {t.label}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {Object.keys(form.daySchedules).length > 0 && (
                <p className="text-xs text-muted-foreground mt-2">
                  {computeScheduleIds(form.daySchedules).length} combinações de dia/horário serão registradas.
                </p>
              )}
            </div>

            {/* Material Sent */}
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox checked={form.material_sent} onCheckedChange={v => setForm(f => ({ ...f, material_sent: !!v }))} />
              <span className="text-sm">Material enviado</span>
            </label>

            <Button onClick={handleSave} disabled={createStudent.isPending || updateStudent.isPending}>
              {addCourseStudentId ? 'Adicionar Curso' : editingStudentId ? 'Salvar Alterações' : 'Cadastrar Aluno'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Frequency Dialog */}
      <StudentFrequencyDialog
        key={frequencyStudentId || 'closed'}
        open={!!frequencyStudentId}
        onOpenChange={() => setFrequencyStudentId(null)}
        studentId={frequencyStudentId}
        studentName={students?.find((s: any) => s.id === frequencyStudentId)?.full_name || 'Aluno'}
        courseName={(() => {
          const s = students?.find((st: any) => st.id === frequencyStudentId);
          const activeSc = s?.student_courses?.find((sc: any) => sc.is_active);
          return activeSc?.courses?.name || activeSc?.custom_course_name || undefined;
        })()}
      />

      <PhotoLightbox
        open={!!lightboxUrl}
        onOpenChange={() => setLightboxUrl(null)}
        src={lightboxUrl || ''}
        alt="Foto do aluno"
      />

      <StudentObservationsDialog
        open={!!observationsStudentId}
        onOpenChange={() => setObservationsStudentId(null)}
        studentId={observationsStudentId}
        studentName={students?.find((s: any) => s.id === observationsStudentId)?.full_name || 'Aluno'}
      />
      <StudentDetailsDialog
        open={!!detailsStudentId}
        onOpenChange={(o) => { if (!o) setDetailsStudentId(null); }}
        studentId={detailsStudentId}
      />

      {/* CEP options dialog */}
      <Dialog open={cepDialogOpen} onOpenChange={setCepDialogOpen}>
        <DialogContent className="max-w-md w-[95vw]">
          <DialogHeader>
            <DialogTitle>Selecione o endereço correto</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[60vh] overflow-auto">
            {cepMatches.map((m, i) => (
              <button
                key={i}
                type="button"
                className="w-full text-left border rounded-lg p-3 hover:bg-muted/50 transition-colors"
                onClick={() => applyCepMatch(m)}
              >
                <p className="font-medium">{formatCepMask(m.cep)}</p>
                <p className="text-sm text-muted-foreground">{[m.logradouro, m.bairro, m.localidade, m.uf].filter(Boolean).join(' — ')}</p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
