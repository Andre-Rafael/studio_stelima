import { useCallback, useEffect, useState } from 'react';
import { appointmentsApi } from '../api';
import Modal from './Modal';
import { Badge, EmptyState, ErrorState, Loading } from './ui';
import { STATUS } from '../constants';
import { formatDate, formatDateLong, formatMoney, todayISO } from '../utils/format';
import type { Appointment, Client } from '../types';

interface ClientHistoryModalProps {
  client: Client | null;
  onClose: () => void;
}

/** Histórico de atendimentos de uma cliente, com um resumo no topo. */
export default function ClientHistoryModal({ client, onClose }: ClientHistoryModalProps) {
  const [appointments, setAppointments] = useState<Appointment[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    if (!client) return;
    setError(null);
    try {
      const all = await appointmentsApi.list();
      setAppointments(all.filter((a) => a.cliente?.id === client.id));
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [client]);

  useEffect(() => {
    setAppointments(null);
    load();
  }, [load]);

  const today = todayISO();
  const list = [...(appointments ?? [])].sort((a, b) =>
    `${b.date} ${b.horaInicio}`.localeCompare(`${a.date} ${a.horaInicio}`)
  );
  const done = list.filter((a) => a.status === 'CONCLUIDO');
  const spent = done.reduce((s, a) => s + (a.valorTotal ?? 0), 0);
  const lastVisit = done[0];
  const next = [...list]
    .reverse()
    .find((a) => a.status === 'AGENDADO' && a.date >= today);
  const cancelled = list.filter((a) => a.status === 'CANCELADO').length;

  // Serviços mais feitos (só atendimentos concluídos).
  const counts = new Map<string, number>();
  for (const a of done) for (const o of a.servicos ?? []) counts.set(o.nome, (counts.get(o.nome) ?? 0) + 1);
  const topServices = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <Modal open={!!client} title={`Histórico · ${client?.name ?? ''}`} onClose={onClose} size="lg">
      {error ? (
        <ErrorState error={error} onRetry={load} />
      ) : !appointments ? (
        <Loading />
      ) : (
        <div className="history">
          <div className="mini-stats">
            <div className="mini-stat">
              <span className="mini-stat-value">{done.length}</span>
              <span className="muted small">{done.length === 1 ? 'atendimento' : 'atendimentos'}</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-value">{formatMoney(spent)}</span>
              <span className="muted small">total gasto</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-value">{lastVisit ? formatDate(lastVisit.date) : '—'}</span>
              <span className="muted small">última visita</span>
            </div>
            <div className="mini-stat">
              <span className="mini-stat-value">{done.length ? formatMoney(spent / done.length) : '—'}</span>
              <span className="muted small">ticket médio</span>
            </div>
          </div>

          {next && (
            <div className="notice">
              <strong>Próximo horário:</strong> {formatDateLong(next.date)} às {next.horaInicio} ·{' '}
              {(next.servicos ?? []).map((o) => o.nome).join(' + ')}
            </div>
          )}

          {(topServices.length > 0 || cancelled > 0) && (
            <div className="history-tags">
              {topServices.map(([nome, n]) => (
                <Badge key={nome} tone="pink">
                  {nome} × {n}
                </Badge>
              ))}
              {cancelled > 0 && (
                <Badge tone="gray">
                  {cancelled} {cancelled === 1 ? 'cancelamento' : 'cancelamentos'}
                </Badge>
              )}
            </div>
          )}

          {list.length === 0 ? (
            <EmptyState title="Sem atendimentos" text="Esta cliente ainda não tem agendamentos." />
          ) : (
            <div className="card table-card">
              <table className="table table-stack">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Serviços</th>
                    <th className="hide-sm">Profissional</th>
                    <th>Status</th>
                    <th className="num">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => {
                    const st = STATUS[a.status];
                    return (
                      <tr key={a.id} className={a.status === 'CANCELADO' ? 'is-inactive' : undefined}>
                        <td>
                          <span className="strong">{formatDate(a.date)}</span>{' '}
                          <span className="muted small">{a.horaInicio}</span>
                        </td>
                        <td className="stack-line">{(a.servicos ?? []).map((o) => o.nome).join(' + ') || '—'}</td>
                        <td className="hide-sm">{a.profissional?.name ?? '—'}</td>
                        <td>
                          <Badge tone={st?.tone ?? 'gray'}>{st?.label ?? a.status}</Badge>
                        </td>
                        <td className="num">{formatMoney(a.valorTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
