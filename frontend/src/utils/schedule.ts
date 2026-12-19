import type { Appointment, ISODate, Time, UUID } from '../types';

/** Minutos desde 00:00 de um horário 'HH:mm'. */
export function toMinutes(time: Time): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Dois intervalos [início, fim) se sobrepõem. */
export function overlaps(aStart: Time, aEnd: Time, bStart: Time, bEnd: Time): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export interface ScheduleCandidate {
  id?: UUID;
  date: ISODate;
  horaInicio: Time;
  horaFim: Time;
  profissionalId: UUID;
  salaId: UUID;
}

export interface ScheduleConflict {
  kind: 'profissional' | 'sala';
  with: Appointment;
}

/**
 * Mesmo critério do backend: outro agendamento não cancelado, no mesmo dia,
 * com horário sobreposto e a mesma profissional ou a mesma sala.
 */
export function findConflict(appointments: Appointment[], c: ScheduleCandidate): ScheduleConflict | null {
  if (!c.date || !c.horaInicio || !c.horaFim || c.horaFim <= c.horaInicio) return null;
  for (const a of appointments) {
    if (a.id === c.id || a.status === 'CANCELADO' || a.date !== c.date) continue;
    if (!overlaps(c.horaInicio, c.horaFim, a.horaInicio, a.horaFim)) continue;
    if (c.profissionalId && a.profissional?.id === c.profissionalId) return { kind: 'profissional', with: a };
    if (c.salaId && a.salaId === c.salaId) return { kind: 'sala', with: a };
  }
  return null;
}
