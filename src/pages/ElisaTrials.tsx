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
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { sortTimeSlots } from '@/lib/time-slot-order';
import { WEEK_DAYS, addDays, dateForWeekday, fromYmd, toBr, toYmd, weekDates, weekStart, weekdayIndex } from '@/lib/elisa-week';

type Row = { id: string; teacher_name: string; times: string[]; quantity: number; lesson_date: string; school_id: string; observation: string | null };
type Form = { times: string[]; quantity: number; lesson_date: string; school_id: string; observation: string };
const QUANTITIES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const qtyLabel = (n: number) => (n >= 10 ? '10 ou mais' : String(n));
const sortTimes = (t: string[]) => [...t].sort((a, b) => a.localeCompare(b));

function TimesPicker({ value, options, onChange, compact }: { value: string[]; options: string[]; onChange: (v: string[]) => void; compact?: boolean }) {
  const sorted = sortTimes(value);
  const toggle = (t: string) => onChange(sortTimes(value.includes(t) ? value.filter(x => x !== t) : [...value, t]));
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={compact ? 'h-8 px-2 font-medium' : 'w-full justify-start'}>
          {sorted[0] ?? 'Selecionar'}{sorted.length > 1 && <span className="ml-1 text-xs text-muted-foreground">+{sorted.length - 1}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <p className="mb-2 text-xs text-muted-foreground">Horários do dia</p>
        <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto">
          {options.map(t => (
            <label key={t} className="flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted cursor-pointer">
              <Checkbox checked={value.includes(t)} onCheckedChange={() => toggle(t)} /> {t}
            </label>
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
      return sortTimes(Array.from(new Set(sortTimeSlots(data).map(s => s.start_time))));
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
  const errMsg = (e: any) => (e?.code === '23505' ? 'Já existe um registro com esses horários nesse dia e unidade.' : 'Não foi possível salvar.');
  const save = useMutation({
    mutationFn: async ({ id, values }: { id: string | null; values: Partial<Form> }) => {
      const payload = { ...values, ...(values.times ? { times: sortTimes(values.times) } : {}), ...(values.observation !== undefined ? { observation: values.observation || null } : {}) };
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
  const byDay = useMemo(() => days.map(d => filtered.filter(r => r.lesson_date === d).sort((a, b) => (sortTimes(a.times)[0] ?? '').localeCompare(sortTimes(b.times)[0] ?? ''))), [filtered, days]);
  const total = filtered.reduce((s, r) => s + r.quantity, 0);
  const sumBy = (slug: string) => { const id = schools.find(s => s.slug === slug)?.id; return filtered.filter(r => r.school_id === id).reduce((s, r) => s + r.quantity, 0); };
  const daysWith = new Set(filtered.map(r => r.lesson_date)).size;
  const isCurrentWeek = startYmd === toYmd(weekStart(new Date()));

  const openNew = (date?: string) => {
    setEditingId(null);
    setForm({ times: [], quantity: 1, lesson_date: date ?? (isCurrentWeek ? toYmd(new Date()) : startYmd), school_id: unitFilter !== 'all' ? unitFilter : schools[0]?.id ?? '', observation: '' });
    setDialogOpen(true);
  };
  const openEdit = (r: Row) => { setEditingId(r.id); setForm({ times: r.times, quantity: r.quantity, lesson_date: r.lesson_date, school_id: r.school_id, observation: r.observation ?? '' }); setDialogOpen(true); };
  const submit = () => {
    if (!form) return;
    if (!form.times.length) return toast.error('Selecione ao menos um horário.');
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
              <TableHead className="w-28">Quantidade</TableHead>
              <TableHead className="w-40">Dia da semana</TableHead>
              <TableHead className="w-32">Unidade</TableHead>
              <TableHead className="min-w-[180px]">Observação</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : days.map((d, i) => byDay[i].length === 0 ? (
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
                  <Select value={String(r.quantity)} onValueChange={v => save.mutate({ id: r.id, values: { quantity: Number(v) } })}>
                    <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>{QUANTITIES.map(q => <SelectItem key={q} value={String(q)}>{qtyLabel(q)}</SelectItem>)}</SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Select value={String(weekdayIndex(r.lesson_date))} onValueChange={v => save.mutate({ id: r.id, values: { lesson_date: dateForWeekday(start, Number(v)) } })}>
                    <SelectTrigger className="h-8"><SelectValue>{WEEK_DAYS[i]} <span className="text-xs text-muted-foreground">{toBr(d).slice(0, 5)}</span></SelectValue></SelectTrigger>
                    <SelectContent>{WEEK_DAYS.map((w, j) => <SelectItem key={w} value={String(j)}>{w} {toBr(days[j]).slice(0, 5)}</SelectItem>)}</SelectContent>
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
                {form.times.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{sortTimes(form.times).join(', ')}</p>}</div>
              <div><Label>Quantidade</Label>
                <div className="flex flex-wrap gap-1 mt-1">{QUANTITIES.map(q => (
                  <Button key={q} type="button" size="sm" variant={form.quantity === q ? 'default' : 'outline'} onClick={() => setForm({ ...form, quantity: q })}>{qtyLabel(q)}</Button>
                ))}</div></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Dia da semana</Label>
                  <Select value={String(weekdayIndex(form.lesson_date))} onValueChange={v => setForm({ ...form, lesson_date: dateForWeekday(formWeek, Number(v)) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{WEEK_DAYS.map((w, j) => <SelectItem key={w} value={String(j)}>{w}</SelectItem>)}</SelectContent>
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
