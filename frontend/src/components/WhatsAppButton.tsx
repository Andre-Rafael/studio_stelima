import { ChatIcon, CheckIcon } from './Icons';
import { formatDate, todayISO } from '../utils/format';
import type { ISODate } from '../types';

interface WhatsAppButtonProps {
  /** Link wa.me; nulo quando a cliente não tem telefone válido. */
  href: string | null;
  label?: string;
  /** Data em que a mensagem já foi enviada, se foi. */
  sentOn?: ISODate;
  onSent?: () => void;
}

/** Botão que abre o WhatsApp com a mensagem pronta e marca como enviado. */
export default function WhatsAppButton({ href, label = 'Enviar', sentOn, onSent }: WhatsAppButtonProps) {
  if (!href) return <span className="muted small">Sem telefone</span>;
  return (
    <a
      className={`btn btn-sm ${sentOn ? 'btn-ghost' : 'btn-whatsapp'}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onSent}
      title={sentOn ? 'Abrir o WhatsApp de novo' : undefined}
    >
      {sentOn ? <CheckIcon /> : <ChatIcon />}
      {sentOn ? (sentOn === todayISO() ? 'Enviado hoje' : `Enviado ${formatDate(sentOn).slice(0, 5)}`) : label}
    </a>
  );
}
