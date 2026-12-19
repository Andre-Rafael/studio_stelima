import { useEffect, useRef, type MouseEvent } from 'react';
import { sinalPendente } from '../constants';
import { parseISODate, todayISO } from '../utils/format';
import { toMinutes } from '../utils/schedule';
import type { Appointment, ISODate, Time } from '../types';

const HOUR_PX = 56;
const MIN_BLOCK_PX = 24;
const pad = (n: number) => String(n).padStart(2, '0');

/** Data local em 'yyyy-MM-dd'. */
export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Segunda-feira da semana da data. */
export function startOfWeek(iso: ISODate): ISODate {
  const d = parseISODate(iso)!;
  const offset = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - offset);
  return toISO(d);
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = parseISODate(iso)!;
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** "15 – 21 de dezembro" ou "29 de dezembro – 4 de janeiro". */
export function weekLabel(start: ISODate): string {
  const a = parseISODate(start)!;
  const b = parseISODate(addDays(start, 6))!;
  const month = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'long' });
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} de ${month(b)}`;
  return `${a.getDate()} de ${month(a)} – ${b.getDate()} de ${month(b)}`;
}

interface Placed {
  a: Appointment;
  lane: number;
  lanes: number;
}

/** Distribui atendimentos sobrepostos do mesmo dia lado a lado. */
function layoutDay(items: Appointment[]): Placed[] {
  const sorted = [...items].sort((x, y) => x.horaInicio.localeCompare(y.horaInicio) || y.horaFim.localeCompare(x.horaFim));
  const placed: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = '';
  let laneEnds: Time[] = [];

  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length;
    placed.push(...cluster);
    cluster = [];
    laneEnds = [];
  };

  for (const a of sorted) {
    if (cluster.length && a.horaInicio >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= a.horaInicio);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(a.horaFim);
    } else {
      laneEnds[lane] = a.horaFim;
    }
    cluster.push({ a, lane, lanes: 1 });
    if (cluster.length === 1 || a.horaFim > clusterEnd) clusterEnd = a.horaFim;
  }
  flush();
  return placed;
}

interface WeekViewProps {
  weekStart: ISODate;
  appointments: Appointment[];
  onSelect: (a: Appointment) => void;
  /** Clique num horário vazio: cria um agendamento ali. */
  onSlotClick?: (date: ISODate, time: Time) => void;
}

export default function WeekView({ weekStart, appointments, onSelect, onSlotClick }: WeekViewProps) {
  const today = todayISO();
  const cardRef = useRef<HTMLDivElement>(null);

  // Em tela estreita a grade rola para o lado: abre já mostrando o dia de hoje.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || card.scrollWidth <= card.clientWidth) return;
    const head = card.querySelector<HTMLElement>('.week-day-head.is-today');
    card.scrollLeft = head ? head.offsetLeft - 52 : 0;
  }, [weekStart]);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const inWeek = appointments.filter((a) => a.date >= days[0] && a.date <= days[6]);

  // Faixa de horário: 08h–20h, ampliada se houver atendimento fora dela.
  let startHour = 8;
  let endHour = 20;
  for (const a of inWeek) {
    startHour = Math.min(startHour, Math.floor(toMinutes(a.horaInicio) / 60));
    endHour = Math.max(endHour, Math.ceil(toMinutes(a.horaFim) / 60));
  }
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;
  const top = (t: Time) => ((toMinutes(t) - startHour * 60) / 60) * HOUR_PX;

  const handleSlot = (date: ISODate) => (e: MouseEvent<HTMLDivElement>) => {
    if (!onSlotClick || e.target !== e.currentTarget) return;
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    const minutes = startHour * 60 + Math.floor(((y / HOUR_PX) * 60) / 30) * 30;
    onSlotClick(date, `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`);
  };

  return (
    <div className="card week-card" ref={cardRef}>
      <div className="week">
        <div className="week-head">
          <div className="week-corner" />
          {days.map((d) => {
            const date = parseISODate(d)!;
            return (
              <div key={d} className={`week-day-head${d === today ? ' is-today' : ''}`}>
                <span className="week-dow">{date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                <span className="week-dom">{date.getDate()}</span>
              </div>
            );
          })}
        </div>
        <div className="week-body" style={{ height }}>
          <div className="week-hours">
            {hours.map((h) => (
              <span key={h} className="week-hour" style={{ top: (h - startHour) * HOUR_PX }}>
                {pad(h)}:00
              </span>
            ))}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className={`week-col${d === today ? ' is-today' : ''}${onSlotClick ? ' is-clickable' : ''}`}
              onClick={handleSlot(d)}
              title={onSlotClick ? 'Clique num horário livre para agendar' : undefined}
            >
              {layoutDay(inWeek.filter((a) => a.date === d)).map(({ a, lane, lanes }) => {
                const y = top(a.horaInicio);
                const h = Math.max(top(a.horaFim) - y, MIN_BLOCK_PX);
                const servicos = (a.servicos ?? []).map((o) => o.nome).join(' + ');
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`week-appt status-${a.status.toLowerCase()}${sinalPendente(a) ? ' is-pending' : ''}`}
                    style={{ top: y, height: h, left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` }}
                    onClick={() => onSelect(a)}
                    title={`${a.horaInicio}–${a.horaFim} · ${a.cliente?.name ?? 'Cliente'} · ${servicos} · ${a.profissional?.name ?? ''}`}
                  >
                    <span className="week-appt-time">{a.horaInicio}</span>
                    <span className="week-appt-name">{a.cliente?.name ?? 'Cliente'}</span>
                    {h >= 52 && <span className="week-appt-sub">{servicos}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
