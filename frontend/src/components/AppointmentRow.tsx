import { Badge } from './ui';
import { CheckIcon, CoinIcon, EditIcon, XIcon } from './Icons';
import { STATUS, descontoLabel, salaNome, sinalPendente } from '../constants';
import { formatMoney } from '../utils/format';
import type { Appointment, Tone } from '../types';

interface AppointmentRowProps {
  appointment: Appointment;
  onEdit?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
  /** Marca o sinal como pago (só aparece quando há sinal pendente). */
  onSinalPago?: () => void;
  compact?: boolean;
}

export default function AppointmentRow({ appointment: a, onEdit, onComplete, onCancel, onSinalPago, compact }: AppointmentRowProps) {
  const status: { label: string; tone: Tone } = STATUS[a.status] ?? { label: a.status, tone: 'gray' };
  const open = a.status === 'AGENDADO';
  const pendente = sinalPendente(a);

  return (
    <div className={`appt status-${a.status?.toLowerCase()}`}>
      <div className="appt-time">
        <strong>{a.horaInicio}</strong>
        <span className="muted">{a.horaFim}</span>
      </div>
      <div className="appt-main">
        <div className="appt-title">
          <span className="strong">{a.cliente?.name ?? 'Cliente removida'}</span>
          <Badge tone={status.tone}>{status.label}</Badge>
          {a.descontoTipo && a.valorDesconto > 0 && (
            <Badge tone="pink">Desconto {descontoLabel(a.descontoTipo, a.descontoValor)}</Badge>
          )}
          {pendente && <Badge tone="amber">Aguardando sinal · {formatMoney(a.sinalValor)}</Badge>}
          {a.sinalExigido && a.sinalPago && (
            <Badge tone="green">Sinal pago{a.sinalValor != null && <> · {formatMoney(a.sinalValor)}</>}</Badge>
          )}
        </div>
        <div className="muted small">
          {a.servicos?.length ? a.servicos.map((o) => o.nome).join(' + ') : 'Serviço'} · {a.profissional?.name ?? '—'}
          {!compact && <> · {salaNome(a.salaId)}</>}
        </div>
        {!compact && a.obs && <div className="appt-obs small">“{a.obs}”</div>}
      </div>
      {!compact && (
        <div className="row-actions">
          {pendente && onSinalPago && (
            <button
              className="icon-btn icon-btn-warning"
              onClick={onSinalPago}
              aria-label="Marcar sinal como pago"
              title="Marcar sinal como pago"
            >
              <CoinIcon />
            </button>
          )}
          {open && (
            <button className="icon-btn icon-btn-success" onClick={onComplete} aria-label="Concluir" title="Concluir">
              <CheckIcon />
            </button>
          )}
          <button className="icon-btn" onClick={onEdit} aria-label="Editar" title="Editar">
            <EditIcon />
          </button>
          {open && (
            <button className="icon-btn icon-btn-danger" onClick={onCancel} aria-label="Cancelar" title="Cancelar">
              <XIcon />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
