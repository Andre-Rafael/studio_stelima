import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { appointmentsApi, appointmentToRequest, loadStudioData } from '../api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import Modal, { ConfirmDialog } from '../components/Modal';
import { PageHeader, Loading, ErrorState, EmptyState, Field, SearchInput } from '../components/ui';
import { ChevronLeftIcon, ChevronRightIcon, GridIcon, ListIcon, PlusIcon } from '../components/Icons';
import AppointmentRow from '../components/AppointmentRow';
import PhotosModal from '../components/PhotosModal';
import CompleteDialog from '../components/CompleteDialog';
import WeekView, { addDays, startOfWeek, weekLabel } from '../components/WeekView';
import { DateInputBR, TimeInputBR } from '../components/DateTimeInputs';
import { FORMAS_PAGAMENTO, SALAS, STATUS, calcularDesconto, calcularSinal, salaNome, sinalPendente } from '../constants';
import { addMinutes, formatDateLong, formatMoney, formatDuration, todayISO } from '../utils/format';
import { findConflict } from '../utils/schedule';
import type { Appointment, AppointmentRequest, FormaPagamento, ISODate, ScheduleStatus, TipoDesconto, Time, UUID } from '../types';

type Period = 'PROXIMOS' | 'HOJE' | 'TODOS';
/** ATIVOS = todos os status, menos cancelado (padrão da agenda). */
type StatusFilter = ScheduleStatus | 'ATIVOS' | 'SINAL_PENDENTE';

interface AppointmentForm {
  date: ISODate;
  horaInicio: Time;
  horaFim: Time;
  status: ScheduleStatus;
  obs: string;
  salaId: UUID;
  clienteId: UUID;
  profissionalId: UUID;
  offeringIds: UUID[];
  descontoTipo: TipoDesconto;
  /** Texto do campo (vazio = sem desconto). */
  descontoValor: string;
  sinalExigido: boolean;
  sinalPago: boolean;
  formaPagamento: FormaPagamento | '';
}

type FormField = Exclude<keyof AppointmentForm, 'offeringIds' | 'sinalExigido' | 'sinalPago'>;

/** Lê o valor do campo de desconto aceitando vírgula decimal. */
const parseDesconto = (v: string): number | null => {
  const n = Number(v.replace(',', '.'));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
type InputEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

const PERIODS: [Period, string][] = [
  ['PROXIMOS', 'Próximos'],
  ['HOJE', 'Hoje'],
  ['TODOS', 'Todos'],
];

const emptyForm = (): AppointmentForm => ({
  date: todayISO(),
  horaInicio: '09:00',
  horaFim: '10:00',
  status: 'AGENDADO',
  obs: '',
  salaId: SALAS[0].id,
  clienteId: '',
  profissionalId: '',
  offeringIds: [],
  descontoTipo: 'PERCENTUAL',
  descontoValor: '',
  sinalExigido: false,
  sinalPago: false,
  formaPagamento: '',
});

export default function Appointments() {
  const { data, loading, error, reload } = useFetch(loadStudioData);
  const notify = useToast();

  const [period, setPeriod] = useState<Period>('PROXIMOS');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ATIVOS');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'lista' | 'semana'>('lista');
  const [weekStart, setWeekStart] = useState<ISODate>(() => startOfWeek(todayISO()));
  const [weekProfessional, setWeekProfessional] = useState<UUID | ''>('');

  const [editing, setEditing] = useState<Appointment | 'new' | null>(null);
  const [form, setForm] = useState<AppointmentForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const [photosFor, setPhotosFor] = useState<Appointment | null>(null);
  const [toComplete, setToComplete] = useState<Appointment | null>(null);

  const activeOfferings = (data?.offerings ?? []).filter((o) => o.ativo);
  const activeProfessionals = (data?.professionals ?? []).filter((p) => p.active !== false);

  const openNew = (date?: ISODate, horaInicio?: Time) => {
    const f = emptyForm();
    if (date) f.date = date;
    if (horaInicio) {
      f.horaInicio = horaInicio;
      f.horaFim = addMinutes(horaInicio, 60);
    }
    if (view === 'semana' && weekProfessional) f.profissionalId = weekProfessional;
    setForm(f);
    setEditing('new');
  };
  const openEdit = (a: Appointment) => {
    setForm({
      date: a.date,
      horaInicio: a.horaInicio,
      horaFim: a.horaFim,
      status: a.status,
      obs: a.obs ?? '',
      salaId: a.salaId,
      clienteId: a.cliente?.id ?? '',
      profissionalId: a.profissional?.id ?? '',
      offeringIds: (a.servicos ?? []).map((o) => o.id),
      descontoTipo: a.descontoTipo ?? 'PERCENTUAL',
      descontoValor: a.descontoValor ? String(a.descontoValor).replace('.', ',') : '',
      sinalExigido: !!a.sinalExigido,
      sinalPago: !!a.sinalPago,
      formaPagamento: a.formaPagamento ?? '',
    });
    setEditing(a);
  };
  const close = () => setEditing(null);

  /** Soma a duração dos serviços escolhidos (0 se nenhum). */
  const totalDuration = (ids: UUID[]) =>
    ids.reduce((sum, id) => sum + (data?.offerings.find((o) => o.id === id)?.duracao_min ?? 0), 0);

  const set = (k: FormField) => (e: InputEvent) => setValue(k, e.target.value);

  function setValue(k: FormField, value: string) {
    setForm((f) => {
      const next = { ...f, [k]: value } as AppointmentForm;
      // Recalcula o horário de término com base na duração total dos serviços.
      if (k === 'horaInicio') {
        const minutes = totalDuration(next.offeringIds);
        if (minutes > 0) next.horaFim = addMinutes(next.horaInicio, minutes);
      }
      return next;
    });
  }

  const toggleOffering = (id: UUID) => {
    setForm((f) => {
      const offeringIds = f.offeringIds.includes(id)
        ? f.offeringIds.filter((x) => x !== id)
        : [...f.offeringIds, id];
      const minutes = totalDuration(offeringIds);
      return { ...f, offeringIds, horaFim: minutes > 0 ? addMinutes(f.horaInicio, minutes) : f.horaFim };
    });
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    if (form.offeringIds.length === 0) {
      notify('Selecione ao menos um serviço.', 'error');
      return;
    }
    if (form.horaFim <= form.horaInicio) {
      notify('O horário de término deve ser depois do início.', 'error');
      return;
    }
    const desconto = parseDesconto(form.descontoValor);
    if (form.descontoValor.trim() && desconto === null) {
      notify('Informe um desconto válido.', 'error');
      return;
    }
    if (desconto !== null && form.descontoTipo === 'PERCENTUAL' && desconto > 100) {
      notify('O desconto percentual deve ser de no máximo 100%.', 'error');
      return;
    }
    if (desconto !== null && form.descontoTipo === 'VALOR' && desconto > selectedPrice) {
      notify('O desconto não pode ser maior que o valor dos serviços.', 'error');
      return;
    }
    const payload: AppointmentRequest = {
      date: form.date,
      horaInicio: form.horaInicio,
      horaFim: form.horaFim,
      status: form.status,
      obs: form.obs,
      salaId: form.salaId,
      cliente: { id: form.clienteId },
      profissional: { id: form.profissionalId },
      offerings: form.offeringIds.map((id) => ({ id })),
      descontoTipo: desconto === null ? null : form.descontoTipo,
      descontoValor: desconto,
      sinalExigido: form.sinalExigido,
      sinalPago: form.sinalExigido && form.sinalPago,
      formaPagamento: form.status === 'CONCLUIDO' && form.formaPagamento ? form.formaPagamento : null,
    };
    setSaving(true);
    try {
      if (editing === 'new') await appointmentsApi.create(payload);
      else await appointmentsApi.update(editing.id, payload);
      notify(editing === 'new' ? 'Agendamento criado!' : 'Agendamento atualizado!');
      close();
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function complete(a: Appointment, formaPagamento: FormaPagamento) {
    setSaving(true);
    try {
      await appointmentsApi.update(a.id, appointmentToRequest(a, { status: 'CONCLUIDO', formaPagamento }));
      notify('Atendimento concluído ✿');
      setToComplete(null);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function markSinalPago(a: Appointment) {
    try {
      await appointmentsApi.update(a.id, appointmentToRequest(a, { sinalPago: true }));
      notify('Sinal registrado como pago. Horário confirmado ✿');
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  }

  async function cancel() {
    if (!toCancel) return;
    setSaving(true);
    try {
      await appointmentsApi.cancel(toCancel.id);
      notify('Agendamento cancelado.');
      setToCancel(null);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  // Filtros de status e busca valem para a lista e para a semana.
  const matching = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.appointments ?? [])
      .filter((a) =>
        statusFilter === 'ATIVOS'
          ? a.status !== 'CANCELADO'
          : statusFilter === 'SINAL_PENDENTE'
            ? sinalPendente(a)
            : a.status === statusFilter
      )
      .filter(
        (a) =>
          !q ||
          `${a.cliente?.name ?? ''} ${a.profissional?.name ?? ''} ${(a.servicos ?? []).map((o) => o.nome).join(' ')}`.toLowerCase().includes(q)
      );
  }, [data, statusFilter, search]);

  const groups = useMemo<[ISODate, Appointment[]][]>(() => {
    const today = todayISO();
    const filtered = matching
      .filter((a) => (period === 'HOJE' ? a.date === today : period === 'PROXIMOS' ? a.date >= today : true))
      .sort((a, b) => {
        const cmp = `${a.date} ${a.horaInicio}`.localeCompare(`${b.date} ${b.horaInicio}`);
        return period === 'TODOS' ? -cmp : cmp;
      });

    const map = new Map<ISODate, Appointment[]>();
    for (const a of filtered) {
      const list = map.get(a.date) ?? [];
      list.push(a);
      map.set(a.date, list);
    }
    return [...map.entries()];
  }, [matching, period]);

  const weekAppointments = weekProfessional
    ? matching.filter((a) => a.profissional?.id === weekProfessional)
    : matching;
  const thisWeek = startOfWeek(todayISO());

  const selectedOfferings = (data?.offerings ?? []).filter((o) => form.offeringIds.includes(o.id));
  // Serviços já vinculados que foram desativados continuam visíveis na edição.
  const offeringChoices = [
    ...activeOfferings,
    ...selectedOfferings.filter((o) => !o.ativo),
  ];
  const selectedDuration = selectedOfferings.reduce((s, o) => s + o.duracao_min, 0);
  const selectedPrice = selectedOfferings.reduce((s, o) => s + o.preco, 0);
  // Sinal já pago fica com o valor registrado; senão, 30% do total atual.
  const editingPaid = editing && editing !== 'new' && editing.sinalExigido && editing.sinalPago;
  const descontoPreview = calcularDesconto(selectedPrice, form.descontoTipo, parseDesconto(form.descontoValor));
  const totalPreview = selectedPrice - descontoPreview;
  const sinalPreview = editingPaid && form.sinalPago ? editing.sinalValor ?? 0 : calcularSinal(totalPreview);
  const missingSetup =
    !!data && (data.clients.length === 0 || activeProfessionals.length === 0 || activeOfferings.length === 0);
  // Aviso antecipado; quem bloqueia de fato é o backend.
  const conflict =
    editing && form.status === 'AGENDADO'
      ? findConflict(data?.appointments ?? [], {
          id: editing === 'new' ? undefined : editing.id,
          date: form.date,
          horaInicio: form.horaInicio,
          horaFim: form.horaFim,
          profissionalId: form.profissionalId,
          salaId: form.salaId,
        })
      : null;

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle="Agendamentos do studio"
        action={
          <button className="btn btn-primary" onClick={() => openNew()} disabled={!data}>
            <PlusIcon /> Novo agendamento
          </button>
        }
      />

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Modo de visualização">
          <button
            className={`chip chip-icon${view === 'lista' ? ' chip-active' : ''}`}
            onClick={() => setView('lista')}
            aria-pressed={view === 'lista'}
          >
            <ListIcon /> Lista
          </button>
          <button
            className={`chip chip-icon${view === 'semana' ? ' chip-active' : ''}`}
            onClick={() => setView('semana')}
            aria-pressed={view === 'semana'}
          >
            <GridIcon /> Semana
          </button>
        </div>
        {view === 'lista' ? (
          <div className="chips">
            {PERIODS.map(([k, label]) => (
              <button key={k} className={`chip${period === k ? ' chip-active' : ''}`} onClick={() => setPeriod(k)}>
                {label}
              </button>
            ))}
          </div>
        ) : (
          <select
            className="select-inline"
            value={weekProfessional}
            onChange={(e) => setWeekProfessional(e.target.value)}
            aria-label="Profissional"
          >
            <option value="">Todas as profissionais</option>
            {(data?.professionals ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
        <select
          className="select-inline"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
        >
          <option value="ATIVOS">Todos, menos cancelados</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
          <option value="SINAL_PENDENTE">Aguardando sinal</option>
        </select>
        <SearchInput value={search} onChange={setSearch} placeholder="Cliente, profissional ou serviço…" />
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : view === 'semana' ? (
        <>
          <div className="month-nav week-nav">
            <button className="icon-btn" onClick={() => setWeekStart((w) => addDays(w, -7))} aria-label="Semana anterior">
              <ChevronLeftIcon />
            </button>
            <span className="month-nav-label">{weekLabel(weekStart)}</span>
            <button className="icon-btn" onClick={() => setWeekStart((w) => addDays(w, 7))} aria-label="Próxima semana">
              <ChevronRightIcon />
            </button>
            {weekStart !== thisWeek && (
              <button className="btn btn-ghost btn-sm" onClick={() => setWeekStart(thisWeek)}>
                Esta semana
              </button>
            )}
          </div>
          <WeekView
            weekStart={weekStart}
            appointments={weekAppointments}
            onSelect={openEdit}
            onSlotClick={missingSetup ? undefined : openNew}
          />
        </>
      ) : groups.length === 0 ? (
        <EmptyState
          title="Nenhum agendamento"
          text={period === 'TODOS' ? 'Crie o primeiro agendamento do studio.' : 'Nada marcado para este período.'}
        />
      ) : (
        <div className="agenda">
          {groups.map(([date, items]) => (
            <section key={date} className="agenda-day">
              <h2 className="agenda-date">
                {formatDateLong(date)}
                {date === todayISO() && <span className="today-pill">Hoje</span>}
              </h2>
              <div className="card agenda-list">
                {items.map((a) => (
                  <AppointmentRow
                    key={a.id}
                    appointment={a}
                    onEdit={() => openEdit(a)}
                    onComplete={() => setToComplete(a)}
                    onCancel={() => setToCancel(a)}
                    onSinalPago={() => markSinalPago(a)}
                    onPhotos={() => setPhotosFor(a)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Novo agendamento' : 'Editar agendamento'}
        onClose={close}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" onClick={close}>Cancelar</button>
            <button className="btn btn-primary" type="submit" form="appt-form" disabled={saving || missingSetup}>
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </>
        }
      >
        {missingSetup && (
          <div className="notice">
            Para agendar, é preciso ter ao menos uma cliente, uma profissional ativa e um serviço ativo cadastrados.
          </div>
        )}
        <form id="appt-form" className="form-grid" onSubmit={submit}>
          <Field label="Cliente" required full>
            <select value={form.clienteId} onChange={set('clienteId')} required>
              <option value="">Selecione…</option>
              {[...(data?.clients ?? [])]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((c) => (
                  <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>
                ))}
            </select>
          </Field>
          <div className="field field-full" role="group" aria-labelledby="appt-servicos-label">
            <span className="field-label" id="appt-servicos-label">
              Serviços<span className="req"> *</span>
            </span>
            <div className="check-list">
              {offeringChoices.map((o) => (
                <label key={o.id} className={`check-item${form.offeringIds.includes(o.id) ? ' check-item-on' : ''}`}>
                  <input
                    type="checkbox"
                    checked={form.offeringIds.includes(o.id)}
                    onChange={() => toggleOffering(o.id)}
                  />
                  <span className="check-item-name">{o.nome}</span>
                  <span className="muted small">
                    {formatDuration(o.duracao_min)} · {formatMoney(o.preco)}
                  </span>
                </label>
              ))}
            </div>
            <span className="field-hint">
              {selectedOfferings.length === 0
                ? 'Selecione um ou mais serviços.'
                : `${selectedOfferings.length} serviço(s) · ${formatDuration(selectedDuration)} · ${formatMoney(selectedPrice)}`}
            </span>
          </div>
          <div className="field field-full">
            <span className="field-label">Desconto</span>
            <div className="desconto-row">
              <select
                className="desconto-tipo"
                value={form.descontoTipo}
                onChange={(e) => setForm((f) => ({ ...f, descontoTipo: e.target.value as TipoDesconto }))}
                aria-label="Tipo de desconto"
              >
                <option value="PERCENTUAL">%</option>
                <option value="VALOR">R$</option>
              </select>
              <input
                inputMode="decimal"
                value={form.descontoValor}
                onChange={(e) => setForm((f) => ({ ...f, descontoValor: e.target.value.replace(/[^\d.,]/g, '') }))}
                placeholder={form.descontoTipo === 'PERCENTUAL' ? 'Ex.: 10' : 'Ex.: 20,00'}
                aria-label="Valor do desconto"
              />
            </div>
            <span className="field-hint">
              {descontoPreview > 0
                ? `Subtotal ${formatMoney(selectedPrice)} − desconto ${formatMoney(descontoPreview)} = total ${formatMoney(totalPreview)}`
                : 'Opcional. Por exemplo, um desconto para atrair uma cliente nova.'}
            </span>
          </div>
          <div className="field field-full">
            <div className="sinal-box">
              <label>
                <input
                  type="checkbox"
                  checked={form.sinalExigido}
                  onChange={(e) => setForm((f) => ({ ...f, sinalExigido: e.target.checked, sinalPago: e.target.checked && f.sinalPago }))}
                />
                <span>Cobrar sinal de 30% para confirmar o horário</span>
                {form.sinalExigido && <span className="sinal-valor">{formatMoney(sinalPreview)}</span>}
              </label>
              {form.sinalExigido && (
                <label className="sinal-sub">
                  <input
                    type="checkbox"
                    checked={form.sinalPago}
                    onChange={(e) => setForm((f) => ({ ...f, sinalPago: e.target.checked }))}
                  />
                  <span>Sinal já foi pago</span>
                </label>
              )}
              <span className="field-hint">
                {!form.sinalExigido
                  ? 'Opcional. Use para evitar faltas e golpes: o horário só fica confirmado quando o sinal é pago.'
                  : editingPaid && form.sinalPago
                    ? 'Valor registrado no pagamento; não muda se os serviços mudarem.'
                    : 'Calculado sobre o total dos serviços, já com o desconto.'}
              </span>
            </div>
          </div>
          <Field label="Profissional" required>
            <select value={form.profissionalId} onChange={set('profissionalId')} required>
              <option value="">Selecione…</option>
              {activeProfessionals.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.specialty})</option>
              ))}
            </select>
          </Field>
          <Field label="Sala" required>
            <select value={form.salaId} onChange={set('salaId')} required>
              {SALAS.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          </Field>
          <Field label="Data" required>
            <DateInputBR value={form.date} onChange={(v) => setValue('date', v)} required />
          </Field>
          <div className="field-pair">
            <Field label="Início" required>
              <TimeInputBR value={form.horaInicio} onChange={(v) => setValue('horaInicio', v)} required />
            </Field>
            <Field label="Fim" required>
              <TimeInputBR value={form.horaFim} onChange={(v) => setValue('horaFim', v)} required />
            </Field>
          </div>
          {editing !== 'new' && (
            <Field label="Status" required>
              <select value={form.status} onChange={set('status')}>
                {Object.entries(STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </Field>
          )}
          {form.status === 'CONCLUIDO' && (
            <Field label="Forma de pagamento">
              <select value={form.formaPagamento} onChange={set('formaPagamento')}>
                <option value="">Não informada</option>
                {Object.entries(FORMAS_PAGAMENTO).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Observações" full>
            <textarea rows={3} value={form.obs} onChange={set('obs')} placeholder="Alergias, preferências, etc." />
          </Field>
          {conflict && (
            <div className="notice notice-warn field-full" role="alert">
              <strong>Horário ocupado.</strong>{' '}
              {conflict.kind === 'profissional'
                ? `${conflict.with.profissional?.name ?? 'A profissional'} já tem atendimento`
                : `${salaNome(conflict.with.salaId)} já está ocupada`}{' '}
              das {conflict.with.horaInicio} às {conflict.with.horaFim}
              {conflict.with.cliente ? ` com ${conflict.with.cliente.name}` : ''}. Escolha outro horário
              {conflict.kind === 'profissional' ? ' ou outra profissional' : ' ou outra sala'}.
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toCancel}
        title="Cancelar agendamento"
        message={`Cancelar o horário de ${toCancel?.cliente?.name ?? 'cliente'} às ${toCancel?.horaInicio}?`}
        confirmLabel="Cancelar agendamento"
        danger
        busy={saving}
        onConfirm={cancel}
        onClose={() => setToCancel(null)}
      />

      <PhotosModal appointment={photosFor} onClose={() => setPhotosFor(null)} />
      <CompleteDialog
        appointment={toComplete}
        busy={saving}
        onConfirm={(forma) => toComplete && complete(toComplete, forma)}
        onClose={() => setToComplete(null)}
      />
    </>
  );
}
