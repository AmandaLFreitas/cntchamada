import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, CalendarDays, Minus, X } from 'lucide-react';
import { toast } from 'sonner';
import { sortTimeSlots } from '@/lib/time-slot-order';
import { CLASS_DAYS, applyQuantity, isValidTime, lessonTotal, maskTime, uniqueTimes, WEEK_DAYS, addDays, dateForWeekday, fromYmd, toBr, toYmd, weekDates, weekStart, weekdayIndex } from '@/lib/elisa-week';

type Row = { id: string; teacher_name: string; times: string[]; quantity: number; extra_lessons: number; lesson_date: string; school_id: string; observation: string | null };
type Form = { times: string[]; extra_lessons: number; lesson_date: string; school_id: string; observation: string };
const sortTimes = (t: string[]) => [...t].sort((a, b) => a.localeCompare(b));

function TimesPicker({ value, options, onChange, compact }: { value: string[]; options: string[]; onChange: (v: string[]) => void; compact?: boolean }) {
  const [typed, setTyped] = useState('');
  const sorted = uniqueTimes(value);
  const set = (v: string[]) => onChange(uniqueTimes(v));
  const toggle = (t: string) => set(sorted.includes(t) ? sorted.filter(x => x !== t) : [...sorted, t]);
  const addTyped = () => {
    if (!isValidTime(typed)) { toast.error('Digite o horário no formato HH:MM.'); return; }
    set([...sorted, typed]); setTyped('');
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={compact ? 'h-8 px-2 font-medium' : 'w-full justify-start'}>
          {sorted[0] ?? 'Selecionar'}{sorted.length > 1 && <span className="ml-1 text-xs text-muted-foreground">+{sorted.length - 1}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        <div className="flex gap-1 mb-2">
          <Input aria-label="Digitar horário" placeholder="HH:MM" inputMode="numeric" className="h-8" value={typed}
            onChange={e => setTyped(maskTime(e.target.value))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTyped(); } }} />
          <Button type="button" size="sm" className="h-8" onClick={addTyped}>Adicionar</Button>
        </div>
        {sorted.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {sorted.map(t => (
              <span key={t} className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs font-medium">
                {t}<button type="button" aria-label={`Remover ${t}`} onClick={() => toggle(t)}><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        )}
        <p className="mb-1 text-xs text-muted-foreground">Horários prontos</p>
        <div className="grid grid-cols-3 gap-1 max-h-56 overflow-y-auto">
          {options.map(t => (
            <Button key={t} type="button" size="sm" variant={sorted.includes(t) ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => toggle(t)}>{t}</Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ExtraStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center gap-1">
      <Button type="button" variant="outline" size="icon" className="h-7 w-7" aria-label="Remover aula extra" disabled={value <= 0} onClick={() => onChange(value - 1)}><Minus className="h-3 w-3" /></Button>
      <span className="w-6 text-center text-sm">{value}</span>
      <Button type="button" variant="outline" size="icon" className="h-7 w-7" aria-label="Adicionar aula extra" onClick={() => onChange(value + 1)}><Plus className="h-3 w-3" /></Button>
    </div>
  );
}

const QTY_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15];

/** Quantity can be clicked like the times, or typed and added. */
function QuantityPicker({ value, onChange, compact }: { value: number; onChange: (v: number) => void; compact?: boolean }) {
  const [typed, setTyped] = useState('');
  const addTyped = () => {
    if (!/^\d+$/.test(typed.trim()) || Number(typed) < 1) { toast.error('Digite a quantidade de aulas.'); return; }
    onChange(Number(typed)); setTyped('');
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={compact ? 'h-8 w-14 px-2 font-bold text-primary' : 'w-full justify-between font-medium'}>
          {value}{compact ? null : <span className="text-xs text-muted-foreground">aula(s)</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-2" align="start">
        <div className="flex gap-1 mb-2">
          <Input aria-label="Digitar quantidade" placeholder="Nº de aulas" inputMode="numeric" className="h-8" value={typed}
            onChange={e => setTyped(e.target.value.replace(/\D/g, '').slice(0, 3))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTyped(); } }} />
          <Button type="button" size="sm" className="h-8" onClick={addTyped}>Adicionar</Button>
        </div>
        <p className="mb-1 text-xs text-muted-foreground">Quantidades</p>
        <div className="grid grid-cols-4 gap-1">
          {QTY_OPTIONS.map(n => (
            <Button key={n} type="button" size="sm" variant={value === n ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => onChange(n)}>{n}</Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function ElisaTrials() {
  const qc = useQueryClient();
  const [start, setStart] = useState(() => weekStart(new Date()));
  const [unitFilter, setUnitFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const days = weekDates(start);
  const startYmd = days[0];

  const { data: schools = [] } = useQuery({
    queryKey: ['elisa_schools'],
    queryFn: async () => { const { data, error } = await supabase.from('schools').select('id,name,slug').order('name'); if (error) throw error; return data; },
  });
  const { data: timeOptions = [] } = useQuery({
    queryKey: ['elisa_time_options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('time_slots').select('id,day_of_week,start_time,end_time,max_students');
      if (error) throw error;
      return uniqueTimes([...sortTimeSlots(data).flatMap(s => [s.start_time, s.end_time]).filter(t => t <= '12:00' || data.some(x => x.start_time === t)), '12:00']);
    },
  });
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['elisa_trial_schedule', startYmd],
    queryFn: async () => {
      const { data, error } = await supabase.from('elisa_trial_schedule').select('*').eq('week_start', startYmd);
      if (error) throw error;
      return data as Row[];
    },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['elisa_trial_schedule'] });
  const errMsg = (e: any) => (e?.message === 'sunday' ? 'Não há aulas experimentais aos domingos.' : e?.message === 'empty' ? 'Informe ao menos um horário ou aula extra.' : e?.code === '23505' ? 'Já existe um registro com esses horários nesse dia e unidade.' : 'Não foi possível salvar.');
  const save = useMutation({
    mutationFn: async ({ id, values }: { id: string | null; values: Partial<Form> }) => {
      if (values.lesson_date && weekdayIndex(values.lesson_date) === 6) throw new Error('sunday');
      const current = id ? rows.find(r => r.id === id) : undefined;
      const times = uniqueTimes(values.times ?? current?.times ?? []);
      const extra = values.extra_lessons ?? current?.extra_lessons ?? 0;
      if (lessonTotal(times, extra) < 1) throw new Error('empty');
      const payload = { ...values, times, extra_lessons: extra, quantity: lessonTotal(times, extra), ...(values.observation !== undefined ? { observation: values.observation || null } : {}) };
      const q = id ? supabase.from('elisa_trial_schedule').update(payload).eq('id', id) : supabase.from('elisa_trial_schedule').insert({ ...(payload as Form), teacher_name: 'Elisa' });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: e => toast.error(errMsg(e)),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('elisa_trial_schedule').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { invalidate(); toast.success('Registro excluído.'); },
    onError: () => toast.error('Não foi possível excluir.'),
  });

  const schoolName = (id: string) => schools.find(s => s.id === id)?.name ?? '—';
  const filtered = rows.filter(r => unitFilter === 'all' || r.school_id === unitFilter);
  const byDay = useMemo(() => days.slice(0, 6).map(d => filtered.filter(r => r.lesson_date === d).sort((a, b) => (sortTimes(a.times)[0] ?? '').localeCompare(sortTimes(b.times)[0] ?? ''))), [filtered, days]);
  const total = filtered.reduce((s, r) => s + lessonTotal(r.times, r.extra_lessons), 0);
  const sumBy = (slug: string) => { const id = schools.find(s => s.slug === slug)?.id; return filtered.filter(r => r.school_id === id).reduce((s, r) => s + lessonTotal(r.times, r.extra_lessons), 0); };
  const daysWith = new Set(filtered.map(r => r.lesson_date)).size;
  const isCurrentWeek = startYmd === toYmd(weekStart(new Date()));

  const openNew = (date?: string) => {
    setEditingId(null);
    const today = toYmd(new Date());
    setForm({ times: [], extra_lessons: 0, lesson_date: date ?? (isCurrentWeek && weekdayIndex(today) < 6 ? today : startYmd), school_id: unitFilter !== 'all' ? unitFilter : schools[0]?.id ?? '', observation: '' });
    setDialogOpen(true);
  };
  const openEdit = (r: Row) => { setEditingId(r.id); setForm({ times: r.times, extra_lessons: r.extra_lessons, lesson_date: r.lesson_date, school_id: r.school_id, observation: r.observation ?? '' }); setDialogOpen(true); };
  const submit = () => {
    if (!form) return;
    if (!uniqueTimes(form.times).length) return toast.error('Informe ao menos um horário.');
    if (weekdayIndex(form.lesson_date) === 6) return toast.error('Não há aulas experimentais aos domingos.');
    if (!form.school_id) return toast.error('Selecione a unidade.');
    save.mutate({ id: editingId, values: form }, { onSuccess: () => { setDialogOpen(false); toast.success(editingId ? 'Registro atualizado.' : 'Cadastro realizado.'); } });
  };
  const formWeek = form ? weekStart(fromYmd(form.lesson_date)) : start;

  return (
    <div className="space-y-4 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Experimentais Elisa</h1>
        <Button onClick={() => openNew()}><Plus className="h-4 w-4 mr-1" /> Nova Aula Experimental</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Semana anterior" onClick={() => setStart(addDays(start, -7))}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="font-medium text-sm sm:text-base">Semana de {toBr(days[0])} a {toBr(days[6])}</span>
        <Button variant="outline" size="icon" aria-label="Próxima semana" onClick={() => setStart(addDays(start, 7))}><ChevronRight className="h-4 w-4" /></Button>
        <Button variant="ghost" size="sm" disabled={isCurrentWeek} onClick={() => setStart(weekStart(new Date()))}><CalendarDays className="h-4 w-4 mr-1" /> Semana atual</Button>
        <div className="ml-auto w-40">
          <Select value={unitFilter} onValueChange={setUnitFilter}>
            <SelectTrigger aria-label="Filtrar unidade"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[['Total da semana', total], ['Toledo', sumBy('toledo')], ['Cascavel', sumBy('cascavel')], ['Dias com aulas', daysWith]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">{l}</p>
            <p className="text-xl font-bold text-primary">{v}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Prof</TableHead>
              <TableHead className="w-24">Horário</TableHead>
              <TableHead className="w-36">Quantidade</TableHead>
              <TableHead className="w-40">Dia da semana</TableHead>
              <TableHead className="w-32">Unidade</TableHead>
              <TableHead className="min-w-[180px]">Observação</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : days.slice(0, 6).map((d, i) => byDay[i].length === 0 ? (
              <TableRow key={d} className="text-muted-foreground">
                <TableCell>—</TableCell><TableCell>—</TableCell><TableCell>—</TableCell>
                <TableCell><span className="font-medium">{WEEK_DAYS[i]}</span> <span className="text-xs">{toBr(d)}</span></TableCell>
                <TableCell colSpan={2} className="text-xs">Sem aulas experimentais</TableCell>
                <TableCell><Button variant="ghost" size="icon" aria-label={`Adicionar em ${WEEK_DAYS[i]}`} onClick={() => openNew(d)}><Plus className="h-4 w-4" /></Button></TableCell>
              </TableRow>
            ) : byDay[i].map(r => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">Elisa</TableCell>
                <TableCell><TimesPicker compact value={r.times} options={timeOptions} onChange={v => v.length && save.mutate({ id: r.id, values: { times: v } })} /></TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <QuantityPicker compact value={lessonTotal(r.times, r.extra_lessons)} onChange={q => save.mutate({ id: r.id, values: applyQuantity(q, r.times) })} />
                    <ExtraStepper value={r.extra_lessons} onChange={v => save.mutate({ id: r.id, values: { extra_lessons: v } })} />
                  </div>
                </TableCell>
                <TableCell>
                  <Select value={String(weekdayIndex(r.lesson_date))} onValueChange={v => save.mutate({ id: r.id, values: { lesson_date: dateForWeekday(start, Number(v)) } })}>
                    <SelectTrigger className="h-8"><SelectValue>{WEEK_DAYS[i]} <span className="text-xs text-muted-foreground">{toBr(d).slice(0, 5)}</span></SelectValue></SelectTrigger>
                    <SelectContent>{CLASS_DAYS.map((w, j) => <SelectItem key={w} value={String(j)}>{w} {toBr(days[j]).slice(0, 5)}</SelectItem>)}</SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Select value={r.school_id} onValueChange={v => save.mutate({ id: r.id, values: { school_id: v } })}>
                    <SelectTrigger className="h-8"><SelectValue>{schoolName(r.school_id)}</SelectValue></SelectTrigger>
                    <SelectContent>{schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Input key={`${r.id}-${r.observation}`} className="h-8" defaultValue={r.observation ?? ''} placeholder="Observação"
                    onBlur={e => { if (e.target.value !== (r.observation ?? '')) save.mutate({ id: r.id, values: { observation: e.target.value } }, { onSuccess: () => toast.success('Observação salva.') }); }} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" aria-label="Excluir" onClick={() => setDeleteId(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </TableCell>
              </TableRow>
            )))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[95vw] max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>{editingId ? 'Editar aula experimental' : 'Nova aula experimental'}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div><Label>Professor</Label><Input value="Elisa" disabled /></div>
              <div><Label>Horários</Label><TimesPicker value={form.times} options={timeOptions} onChange={v => setForm({ ...form, times: v })} />
                {form.times.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{uniqueTimes(form.times).join(', ')}</p>}</div>
              <div><Label>Quantidade</Label>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <div className="w-32"><QuantityPicker value={lessonTotal(form.times, form.extra_lessons)} onChange={q => setForm({ ...form, ...applyQuantity(q, form.times) })} /></div>
                  <span className="inline-flex items-center gap-1 text-sm">Extras: <ExtraStepper value={form.extra_lessons} onChange={v => setForm({ ...form, extra_lessons: v })} /></span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Pelos horários: <b>{uniqueTimes(form.times).length}</b> · Total: <b className="text-primary">{lessonTotal(form.times, form.extra_lessons)}</b></p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Dia da semana</Label>
                  <Select value={String(weekdayIndex(form.lesson_date))} onValueChange={v => setForm({ ...form, lesson_date: dateForWeekday(formWeek, Number(v)) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CLASS_DAYS.map((w, j) => <SelectItem key={w} value={String(j)}>{w}</SelectItem>)}</SelectContent>
                  </Select></div>
                <div><Label htmlFor="elisa-date">Data</Label><Input id="elisa-date" type="date" value={form.lesson_date} onChange={e => e.target.value && setForm({ ...form, lesson_date: e.target.value })} /></div>
              </div>
              <div><Label>Unidade</Label>
                <Select value={form.school_id} onValueChange={v => setForm({ ...form, school_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                  <SelectContent>{schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select></div>
              <div><Label htmlFor="elisa-obs">Observação</Label><Textarea id="elisa-obs" value={form.observation} onChange={e => setForm({ ...form, observation: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button><Button onClick={submit} disabled={save.isPending}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir registro?</AlertDialogTitle><AlertDialogDescription>Essa ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { if (deleteId) remove.mutate(deleteId); setDeleteId(null); }}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
