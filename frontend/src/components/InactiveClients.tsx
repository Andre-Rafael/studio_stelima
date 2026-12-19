import { appointmentsApi } from '../api';
import { useFetch } from '../hooks/useFetch';
import { useSentMarks } from '../hooks/useSentMarks';
import { EmptyState, ErrorState, Loading } from './ui';
import { HistoryIcon } from './Icons';
import WhatsAppButton from './WhatsAppButton';
import { formatDate, initials, parseISODate, todayISO } from '../utils/format';
import { missYouMessage, whatsappLink } from '../utils/whatsapp';
import type { Client } from '../types';

interface InactiveClientsProps {
  /** Clientes já filtradas pela busca. */
  clients: Client[];
  /** Dias sem visita para considerar a cliente sumida. */
  days: number;
  onHistory: (c: Client) => void;
}

const DAY_MS = 86_400_000;

/**
 * Clientes que já vieram ao studio, não voltam há `days` dias ou mais e
 * não têm horário marcado. Ordem: quem sumiu há menos tempo primeiro, que é
 * quem tem mais chance de voltar.
 */
export default function InactiveClients({ clients, days, onHistory }: InactiveClientsProps) {
  const { data: appointments, loading, error, reload } = useFetch(appointmentsApi.list);
  const sent = useSentMarks('sumida');

  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const today = todayISO();
  const todayTime = parseISODate(today)!.getTime();
  const stats = new Map<string, { last: string; visits: number; booked: boolean }>();
  for (const a of appointments ?? []) {
    const id = a.cliente?.id;
    if (!id) continue;
    const s = stats.get(id) ?? { last: '', visits: 0, booked: false };
    if (a.status === 'CONCLUIDO') {
      s.visits += 1;
      if (a.date > s.last) s.last = a.date;
    }
    if (a.status === 'AGENDADO' && a.date >= today) s.booked = true;
    stats.set(id, s);
  }

  const rows = clients
    .map((c) => {
      const s = stats.get(c.id);
      if (!s || !s.last || s.booked) return null;
      const away = Math.round((todayTime - parseISODate(s.last)!.getTime()) / DAY_MS);
      return away >= days ? { client: c, last: s.last, visits: s.visits, away } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => a.away - b.away);

  if (rows.length === 0) {
    return (
      <EmptyState
        title="Nenhuma cliente sumida"
        text={`Todas as clientes vieram nos últimos ${days} dias ou já têm horário marcado.`}
      />
    );
  }

  return (
    <>
      <p className="muted small list-hint">
        {rows.length} {rows.length === 1 ? 'cliente não vem' : 'clientes não vêm'} há {days} dias ou mais e{' '}
        {rows.length === 1 ? 'não tem' : 'não têm'} horário marcado.
      </p>
      <div className="card table-card">
        <table className="table table-stack">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Última visita</th>
              <th className="hide-sm num">Visitas</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ client: c, last, visits, away }) => (
              <tr key={c.id}>
                <td>
                  <div className="cell-person">
                    <span className="avatar avatar-sm">{initials(c.name)}</span>
                    <div>
                      <div className="strong">{c.name}</div>
                      <div className="muted small">{c.phone || 'Sem telefone'}</div>
                    </div>
                  </div>
                </td>
                <td className="stack-meta">
                  <div>{formatDate(last)}</div>
                  <div className="muted small">há {away} dias</div>
                </td>
                <td className="hide-sm num">{visits}</td>
                <td className="stack-actions">
                  <div className="row-actions">
                    <button
                      className="icon-btn"
                      onClick={() => onHistory(c)}
                      aria-label="Histórico de atendimentos"
                      title="Histórico de atendimentos"
                    >
                      <HistoryIcon />
                    </button>
                    <WhatsAppButton
                      href={whatsappLink(c.phone, missYouMessage(c.name))}
                      label="Chamar"
                      sentOn={sent.sentOn(c.id)}
                      onSent={() => sent.markSent(c.id)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
