import { useEffect, useState } from 'react';
import Modal from './Modal';
import { FORMAS_PAGAMENTO } from '../constants';
import { formatMoney } from '../utils/format';
import type { Appointment, FormaPagamento } from '../types';

interface CompleteDialogProps {
  appointment: Appointment | null;
  busy?: boolean;
  onConfirm: (forma: FormaPagamento) => void;
  onClose: () => void;
}

/** Conclui o atendimento pedindo a forma de pagamento. */
export default function CompleteDialog({ appointment: a, busy, onConfirm, onClose }: CompleteDialogProps) {
  const [forma, setForma] = useState<FormaPagamento | null>(null);

  useEffect(() => setForma(null), [a]);

  const sinal = a?.sinalExigido && a.sinalPago ? a.sinalValor ?? 0 : 0;
  const restante = Math.max((a?.valorTotal ?? 0) - sinal, 0);

  return (
    <Modal
      open={!!a}
      title="Concluir atendimento"
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Voltar
          </button>
          <button className="btn btn-primary" onClick={() => forma && onConfirm(forma)} disabled={busy || !forma}>
            {busy ? 'Salvando…' : 'Concluir'}
          </button>
        </>
      }
    >
      {a && (
        <div className="complete">
          <p>
            <strong>{a.cliente?.name ?? 'Cliente'}</strong> · {(a.servicos ?? []).map((o) => o.nome).join(' + ')}
          </p>
          <div className="complete-total">
            <span className="muted">{sinal > 0 ? 'A receber agora' : 'Total'}</span>
            <strong>{formatMoney(restante)}</strong>
            {sinal > 0 && (
              <span className="muted small">
                {formatMoney(a.valorTotal)} menos sinal de {formatMoney(sinal)} já pago
              </span>
            )}
          </div>
          <p className="muted small">Como a cliente pagou?</p>
          <div className="pay-options" role="radiogroup" aria-label="Forma de pagamento">
            {(Object.entries(FORMAS_PAGAMENTO) as [FormaPagamento, string][]).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={forma === k}
                className={`chip${forma === k ? ' chip-active' : ''}`}
                onClick={() => setForma(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
