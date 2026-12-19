import { sinalPendente } from '../constants';
import { formatMoney, parseISODate, todayISO } from './format';
import type { Appointment } from '../types';

/** Telefone no formato do wa.me (DDI 55 + DDD + número), ou null se inválido. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const d = (phone ?? '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return d;
  return null;
}

/** Link wa.me com a mensagem pronta, ou null se o telefone não é válido. */
export function whatsappLink(phone: string | null | undefined, text: string): string | null {
  const number = whatsappNumber(phone);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null;
}

export function firstName(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

/** "hoje", "amanhã" ou "sexta-feira, 15 de dezembro". */
function quando(date: string): string {
  const today = parseISODate(todayISO())!;
  const d = parseISODate(date)!;
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return 'hoje';
  if (diff === 1) return 'amanhã';
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Mensagem de lembrete/confirmação do horário. */
export function reminderMessage(a: Appointment): string {
  const nome = firstName(a.cliente?.name);
  const servicos = (a.servicos ?? []).map((o) => o.nome).join(' + ');
  const lines = [
    `Olá${nome ? `, ${nome}` : ''}! Passando para lembrar do seu horário no Studio Stelima:`,
    `📅 ${quando(a.date)} às ${a.horaInicio}`,
  ];
  if (servicos) lines.push(`✨ ${servicos}`);
  if (sinalPendente(a) && a.sinalValor) {
    lines.push('', `Para confirmar o horário, falta o sinal de ${formatMoney(a.sinalValor)}.`);
  }
  lines.push('', 'Pode confirmar sua presença? ✿');
  return lines.join('\n');
}

/** Link que abre o WhatsApp com o lembrete, ou null se a cliente não tem telefone válido. */
export function whatsappReminderLink(a: Appointment): string | null {
  return whatsappLink(a.cliente?.phone, reminderMessage(a));
}

/** Parabéns de aniversário. */
export function birthdayMessage(name: string): string {
  const nome = firstName(name);
  return [
    `Feliz aniversário${nome ? `, ${nome}` : ''}! 🎉`,
    '',
    'Toda a equipe do Studio Stelima deseja um novo ciclo cheio de saúde, alegria e autocuidado. Obrigada por fazer parte da nossa história! ✿',
  ].join('\n');
}

/** Convite para quem não aparece há um tempo. */
export function missYouMessage(name: string): string {
  const nome = firstName(name);
  return [
    `Olá${nome ? `, ${nome}` : ''}! Tudo bem? 😊`,
    '',
    'Estamos com saudade de você aqui no Studio Stelima. Que tal reservar um horário para se cuidar? É só responder esta mensagem que vemos as datas disponíveis. ✿',
  ].join('\n');
}
