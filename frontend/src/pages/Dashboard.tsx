import { Link } from 'react-router-dom';
import { loadStudioData } from '../api';
import { useFetch } from '../hooks/useFetch';
import { Loading, ErrorState, EmptyState } from '../components/ui';
import AppointmentRow from '../components/AppointmentRow';
import { formatDateLong, formatMoney, parseISODate, todayISO } from '../utils/format';
import WhatsAppButton from '../components/WhatsAppButton';
import { addDays } from '../components/WeekView';
import { useSentMarks } from '../hooks/useSentMarks';
import { birthdayMessage, whatsappLink, whatsappReminderLink } from '../utils/whatsapp';
import type { Appointment, Client } from '../types';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

const byTime = (a: Appointment, b: Appointment) =>
  `${a.date} ${a.horaInicio}`.localeCompare(`${b.date} ${b.horaInicio}`);

/** Aniversariantes do mês atual, por dia. */
function birthdaysOf(clients: Client[], today: string) {
  const [year, month] = today.split('-').map(Number);
  return clients
    .filter((c) => c.birthDate && Number(c.birthDate.slice(5, 7)) === month)
    .map((c) => {
      const day = Number(c.birthDate!.slice(8, 10));
      const birthYear = Number(c.birthDate!.slice(0, 4));
      return { client: c, day, age: birthYear > 1900 ? year - birthYear : null };
    })
    .sort((a, b) => a.day - b.day || a.client.name.localeCompare(b.client.name));
}

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(loadStudioData);
  const today = todayISO();
  const reminders = useSentMarks('lembrete');
  const parabens = useSentMarks(`aniversario-${today.slice(0, 4)}`);

  const appts = data?.appointments ?? [];
  const todays = appts.filter((a) => a.date === today && a.status !== 'CANCELADO').sort(byTime);
  const upcoming = appts.filter((a) => a.date > today && a.status === 'AGENDADO').sort(byTime).slice(0, 6);

  // Próximo dia (até 3 dias à frente) com horários a confirmar.
  const confirmDay = [1, 2, 3]
    .map((n) => addDays(today, n))
    .find((d) => appts.some((a) => a.date === d && a.status === 'AGENDADO'));
  const toConfirm = confirmDay
    ? appts.filter((a) => a.date === confirmDay && a.status === 'AGENDADO').sort(byTime)
    : [];
  const confirmLabel =
    confirmDay === addDays(today, 1) ? 'amanhã' : confirmDay ? formatDateLong(confirmDay).split(',')[0].toLowerCase() : '';
  // Só conta quem dá para chamar (tem telefone).
  const pendingReminders = toConfirm.filter((a) => whatsappReminderLink(a) && !reminders.sentOn(a.id)).length;

  const birthdays = birthdaysOf(data?.clients ?? [], today);
  const todayDay = Number(today.slice(8, 10));
  const monthName = parseISODate(today)!.toLocaleDateString('pt-BR', { month: 'long' });

  const month = today.slice(0, 7);
  const revenue = appts
    .filter((a) => a.status === 'CONCLUIDO' && a.date?.startsWith(month))
    .reduce((sum, a) => sum + (a.valorTotal ?? 0), 0);

  // A previsão a receber fica na página de Relatórios.
  const stats: { label: string; value: string | number; note?: string; title?: string }[] = [
    { label: 'Atendimentos hoje', value: todays.length },
    { label: 'Próximos agendados', value: appts.filter((a) => a.date >= today && a.status === 'AGENDADO').length },
    { label: 'Clientes', value: data?.clients.length ?? 0 },
    { label: 'Faturado no mês', value: formatMoney(revenue) },
  ];

  return (
    <>
      <header className="hero">
        <div>
          <p className="hero-kicker">{formatDateLong(today)}</p>
          <h1>{greeting()}! ✿</h1>
          <p className="muted">Aqui está o resumo do Studio Stelima.</p>
        </div>
        <Link to="/agendamentos" className="btn btn-primary">Ver agenda</Link>
      </header>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className="stats">
            {stats.map((s) => (
              <div key={s.label} className="card stat" title={s.title}>
                <span className="stat-value">{s.value}</span>
                <span className="muted">{s.label}</span>
                {s.note && <span className="stat-note">{s.note}</span>}
              </div>
            ))}
          </div>

          <div className="dash-grid">
            <section>
              <h2 className="section-title">Agenda de hoje</h2>
              {todays.length === 0 ? (
                <div className="card">
                  <EmptyState title="Dia livre" text="Nenhum atendimento marcado para hoje." />
                </div>
              ) : (
                <div className="card agenda-list">
                  {todays.map((a) => (
                    <AppointmentRow key={a.id} appointment={a} compact />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="section-title">Próximos dias</h2>
              {upcoming.length === 0 ? (
                <div className="card">
                  <EmptyState title="Nada por enquanto" text="Sem agendamentos futuros." />
                </div>
              ) : (
                <div className="card agenda-list">
                  {upcoming.map((a) => (
                    <div key={a.id} className="upcoming">
                      <span className="upcoming-date">{formatDateLong(a.date).split(',')[1]?.trim()}</span>
                      <AppointmentRow appointment={a} compact />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="dash-grid dash-grid-more">
            <section>
              <h2 className="section-title">
                Confirmar horários{confirmLabel && <> de {confirmLabel}</>}
                {toConfirm.length > 0 && (
                  <span className="section-count">
                    {pendingReminders === 0 ? 'todos enviados ✓' : `${pendingReminders} a enviar`}
                  </span>
                )}
              </h2>
              {toConfirm.length === 0 ? (
                <div className="card">
                  <EmptyState title="Nada a confirmar" text="Sem horários marcados nos próximos 3 dias." />
                </div>
              ) : (
                <div className="card contact-list">
                  {toConfirm.map((a) => (
                    <div key={a.id} className="contact-row">
                      <span className="contact-when">{a.horaInicio}</span>
                      <div className="contact-main">
                        <span className="strong">{a.cliente?.name ?? 'Cliente'}</span>
                        <span className="muted small">{(a.servicos ?? []).map((o) => o.nome).join(' + ')}</span>
                      </div>
                      <WhatsAppButton
                        href={whatsappReminderLink(a)}
                        label="Lembrar"
                        sentOn={reminders.sentOn(a.id)}
                        onSent={() => reminders.markSent(a.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="section-title">Aniversariantes de {monthName}</h2>
              {birthdays.length === 0 ? (
                <div className="card">
                  <EmptyState title="Ninguém este mês" text="Nenhuma cliente faz aniversário neste mês." />
                </div>
              ) : (
                <div className="card contact-list">
                  {birthdays.map(({ client: c, day, age }) => (
                    <div
                      key={c.id}
                      className={`contact-row${day === todayDay ? ' is-today' : day < todayDay ? ' is-past' : ''}`}
                    >
                      <span className="contact-when">{String(day).padStart(2, '0')}</span>
                      <div className="contact-main">
                        <span className="strong">
                          {c.name}
                          {day === todayDay && <span className="today-pill">Hoje 🎉</span>}
                        </span>
                        {age !== null && <span className="muted small">{day < todayDay ? 'fez' : 'faz'} {age} anos</span>}
                      </div>
                      <WhatsAppButton
                        href={whatsappLink(c.phone, birthdayMessage(c.name))}
                        label="Parabéns"
                        sentOn={parabens.sentOn(c.id)}
                        onSent={() => parabens.markSent(c.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
