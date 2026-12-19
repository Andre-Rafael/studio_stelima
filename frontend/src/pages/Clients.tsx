import { useState, type ChangeEvent, type FormEvent } from 'react';
import { clientsApi } from '../api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import Modal, { ConfirmDialog } from '../components/Modal';
import AnamneseModal from '../components/AnamneseModal';
import ClientHistoryModal from '../components/ClientHistoryModal';
import InactiveClients from '../components/InactiveClients';
import { DateInputBR } from '../components/DateTimeInputs';
import { PageHeader, Loading, ErrorState, EmptyState, Field, SearchInput } from '../components/ui';
import { PlusIcon, EditIcon, TrashIcon, ClipboardIcon, HistoryIcon } from '../components/Icons';
import { formatDate, initials, maskCPF, maskPhone, type Mask } from '../utils/format';
import type { Client, ClientRequest } from '../types';

const empty: ClientRequest = {
  name: '',
  phone: '',
  email: '',
  cpf: '',
  birthDate: '',
};

const FORM_KEYS = Object.keys(empty) as (keyof ClientRequest)[];

export default function Clients() {
  const { data, loading, error, reload } = useFetch(clientsApi.list);
  const notify = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Client | 'new' | null>(null);
  const [form, setForm] = useState<ClientRequest>(empty);
  const [saving, setSaving] = useState(false);
  const [toRemove, setToRemove] = useState<Client | null>(null);
  const [anamneseClient, setAnamneseClient] = useState<Client | null>(null);
  const [historyClient, setHistoryClient] = useState<Client | null>(null);
  const [mode, setMode] = useState<'todas' | 'sumidas'>('todas');
  const [awayDays, setAwayDays] = useState(60);

  const open = (client: Client | null) => {
    setForm(
      client
        ? (Object.fromEntries(FORM_KEYS.map((k) => [k, client[k] ?? ''])) as unknown as ClientRequest)
        : empty
    );
    setEditing(client ?? 'new');
  };
  const close = () => setEditing(null);
  const set = (k: keyof ClientRequest, mask?: Mask) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: mask ? mask(e.target.value) : e.target.value }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing === 'new') await clientsApi.create(form);
      else await clientsApi.update(editing.id, form);
      notify(editing === 'new' ? 'Cliente cadastrada!' : 'Cliente atualizada!');
      close();
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!toRemove) return;
    setSaving(true);
    try {
      await clientsApi.remove(toRemove.id);
      notify('Cliente removida.');
      setToRemove(null);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const q = search.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '');
  const list = (data ?? [])
    .filter((c) => {
      if (!q) return true;
      if (`${c.name} ${c.email ?? ''}`.toLowerCase().includes(q)) return true;
      return !!qDigits && `${c.cpf} ${c.phone}`.replace(/\D/g, '').includes(qDigits);
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle={data ? `${data.length} cadastrada(s)` : 'Cadastro de clientes'}
        action={
          <button className="btn btn-primary" onClick={() => open(null)}>
            <PlusIcon /> Nova cliente
          </button>
        }
      />

      <div className="toolbar">
        <div className="chips">
          <button className={`chip${mode === 'todas' ? ' chip-active' : ''}`} onClick={() => setMode('todas')}>
            Todas
          </button>
          <button className={`chip${mode === 'sumidas' ? ' chip-active' : ''}`} onClick={() => setMode('sumidas')}>
            Sumidas
          </button>
        </div>
        {mode === 'sumidas' && (
          <select
            className="select-inline"
            value={awayDays}
            onChange={(e) => setAwayDays(Number(e.target.value))}
            aria-label="Tempo sem visita"
          >
            {[30, 60, 90, 180].map((d) => (
              <option key={d} value={d}>Sem visita há {d}+ dias</option>
            ))}
          </select>
        )}
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nome, CPF ou telefone…" />
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : mode === 'sumidas' ? (
        <InactiveClients clients={list} days={awayDays} onHistory={setHistoryClient} />
      ) : list.length === 0 ? (
        <EmptyState title="Nenhuma cliente encontrada" text={q ? 'Tente outro termo de busca.' : 'Cadastre a primeira cliente.'} />
      ) : (
        <div className="card table-card">
          <table className="table table-stack">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Telefone</th>
                <th className="hide-sm">CPF</th>
                <th className="hide-sm">Nascimento</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="cell-person">
                      <span className="avatar avatar-sm">{initials(c.name)}</span>
                      <div>
                        <div className="strong">{c.name}</div>
                        <div className="muted small">{c.email || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="stack-meta">{c.phone || 'Sem telefone'}</td>
                  <td className="hide-sm">{c.cpf}</td>
                  <td className="hide-sm">{formatDate(c.birthDate)}</td>
                  <td className="stack-actions">
                    <div className="row-actions">
                      <button className="icon-btn" onClick={() => setHistoryClient(c)} aria-label="Histórico de atendimentos" title="Histórico de atendimentos">
                        <HistoryIcon />
                      </button>
                      <button className="icon-btn" onClick={() => setAnamneseClient(c)} aria-label="Ficha de anamnese" title="Ficha de anamnese">
                        <ClipboardIcon />
                      </button>
                      <button className="icon-btn" onClick={() => open(c)} aria-label="Editar">
                        <EditIcon />
                      </button>
                      <button className="icon-btn icon-btn-danger" onClick={() => setToRemove(c)} aria-label="Remover">
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Nova cliente' : 'Editar cliente'}
        onClose={close}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" onClick={close}>Cancelar</button>
            <button className="btn btn-primary" type="submit" form="client-form" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="client-form" className="form-grid" onSubmit={submit}>
          <Field label="Nome completo" required full>
            <input value={form.name} onChange={set('name')} required />
          </Field>
          <Field label="CPF" required>
            <input value={form.cpf} onChange={set('cpf', maskCPF)} required placeholder="000.000.000-00" inputMode="numeric" />
          </Field>
          <Field label="Data de nascimento" required>
            <DateInputBR value={form.birthDate} onChange={(v) => setForm((f) => ({ ...f, birthDate: v }))} required />
          </Field>
          <Field label="Telefone" required>
            <input value={form.phone} onChange={set('phone', maskPhone)} required placeholder="(00) 00000-0000" inputMode="tel" />
          </Field>
          <Field label="E-mail">
            <input type="email" value={form.email} onChange={set('email')} />
          </Field>
        </form>
      </Modal>

      <AnamneseModal client={anamneseClient} onClose={() => setAnamneseClient(null)} />
      <ClientHistoryModal client={historyClient} onClose={() => setHistoryClient(null)} />

      <ConfirmDialog
        open={!!toRemove}
        title="Remover cliente"
        message={`Tem certeza que deseja remover ${toRemove?.name}? As fichas de anamnese dela também serão apagadas. Essa ação não pode ser desfeita.`}
        confirmLabel="Remover"
        danger
        busy={saving}
        onConfirm={remove}
        onClose={() => setToRemove(null)}
      />
    </>
  );
}
