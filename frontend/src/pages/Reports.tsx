import { useMemo, useState } from 'react';
import { loadStudioData } from '../api';
import { useFetch } from '../hooks/useFetch';
import { PageHeader, Loading, ErrorState, EmptyState } from '../components/ui';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/Icons';
import { formatMoney, todayISO } from '../utils/format';
import { FORMAS_PAGAMENTO } from '../constants';
import type { Appointment } from '../types';

/** 'yyyy-MM' somado de n meses. */
function addMonths(key: string, n: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = key.split('-').map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: style, year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface Row {
  label: string;
  count: number;
  value: number;
}

/**
 * Divide o total do agendamento (já com desconto) entre os serviços,
 * na proporção do preço de cada um.
 */
function splitByService(a: Appointment): { nome: string; value: number }[] {
  const servicos = a.servicos ?? [];
  const subtotal = servicos.reduce((s, o) => s + o.preco, 0);
  return servicos.map((o) => ({
    nome: o.nome,
    value: subtotal > 0 ? (o.preco / subtotal) * (a.valorTotal ?? 0) : 0,
  }));
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <span className="bar" aria-hidden="true">
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}

function BreakdownTable({ title, unit, rows }: { title: string; unit: string; rows: Row[] }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  return (
    <section>
      <h2 className="section-title">{title}</h2>
      {rows.length === 0 ? (
        <div className="card">
          <EmptyState title="Sem dados" text="Nenhum atendimento concluído neste mês." />
        </div>
      ) : (
        <div className="card table-card">
          <table className="table">
            <thead>
              <tr>
                <th>{unit}</th>
                <th className="num">Qtd.</th>
                <th className="num">Valor</th>
                <th className="bar-col hide-sm" aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td className="num">{r.count}</td>
                  <td className="num">{formatMoney(r.value)}</td>
                  <td className="bar-col hide-sm">
                    <Bar value={r.value} max={max} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Reports() {
  const { data, loading, error, reload } = useFetch(loadStudioData);
  const currentMonth = todayISO().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);

  const report = useMemo(() => {
    const appts = data?.appointments ?? [];
    const inMonth = (a: Appointment, key: string) => a.date?.startsWith(key);
    const done = appts.filter((a) => a.status === 'CONCLUIDO' && inMonth(a, month));
    const revenue = done.reduce((s, a) => s + (a.valorTotal ?? 0), 0);
    const discounts = done.reduce((s, a) => s + (a.valorDesconto ?? 0), 0);
    // Previsão a receber: agendamentos do mês ainda em aberto, já com desconto.
    // O sinal já pago não entra, porque esse dinheiro já foi recebido.
    const open = appts.filter((a) => a.status === 'AGENDADO' && inMonth(a, month));
    const expected = open.reduce(
      (s, a) => s + Math.max((a.valorTotal ?? 0) - (a.sinalPago ? (a.sinalValor ?? 0) : 0), 0),
      0
    );
    // Sinal entra no mês em que foi pago, não no mês do atendimento.
    const sinais = appts
      .filter((a) => a.sinalExigido && a.sinalPago && a.sinalPagoEm?.startsWith(month))
      .reduce((s, a) => s + (a.sinalValor ?? 0), 0);

    const byService = new Map<string, Row>();
    for (const a of done) {
      for (const { nome, value } of splitByService(a)) {
        const r = byService.get(nome) ?? { label: nome, count: 0, value: 0 };
        r.count += 1;
        r.value += value;
        byService.set(nome, r);
      }
    }
    const byProfessional = new Map<string, Row>();
    for (const a of done) {
      const nome = a.profissional?.name ?? 'Sem profissional';
      const r = byProfessional.get(nome) ?? { label: nome, count: 0, value: 0 };
      r.count += 1;
      r.value += a.valorTotal ?? 0;
      byProfessional.set(nome, r);
    }

    const history = Array.from({ length: 6 }, (_, i) => addMonths(month, i - 5)).map((key) => {
      const list = appts.filter((a) => a.status === 'CONCLUIDO' && inMonth(a, key));
      return { key, count: list.length, value: list.reduce((s, a) => s + (a.valorTotal ?? 0), 0) };
    });

    const byPayment = new Map<string, Row>();
    for (const a of done) {
      const nome = a.formaPagamento ? FORMAS_PAGAMENTO[a.formaPagamento] : 'Não informada';
      const r = byPayment.get(nome) ?? { label: nome, count: 0, value: 0 };
      r.count += 1;
      r.value += a.valorTotal ?? 0;
      byPayment.set(nome, r);
    }

    const sortRows = (m: Map<string, Row>) => [...m.values()].sort((a, b) => b.value - a.value);
    return {
      revenue,
      expected,
      openCount: open.length,
      count: done.length,
      ticket: done.length ? revenue / done.length : 0,
      discounts,
      sinais,
      byService: sortRows(byService),
      byProfessional: sortRows(byProfessional),
      byPayment: sortRows(byPayment),
      history,
    };
  }, [data, month]);

  const historyMax = Math.max(0, ...report.history.map((h) => h.value));

  return (
    <>
      <PageHeader
        title="Relatórios"
        subtitle="Faturamento dos atendimentos concluídos"
        action={
          <div className="month-nav">
            <button className="icon-btn" onClick={() => setMonth((m) => addMonths(m, -1))} aria-label="Mês anterior">
              <ChevronLeftIcon />
            </button>
            <span className="month-nav-label">{monthLabel(month)}</span>
            <button className="icon-btn" onClick={() => setMonth((m) => addMonths(m, 1))} aria-label="Próximo mês">
              <ChevronRightIcon />
            </button>
            {month !== currentMonth && (
              <button className="btn btn-ghost btn-sm" onClick={() => setMonth(currentMonth)}>
                Mês atual
              </button>
            )}
          </div>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <div className="stats stats-3">
            <div className="card stat">
              <span className="stat-value">{formatMoney(report.revenue)}</span>
              <span className="muted">Faturado</span>
            </div>
            <div
              className="card stat"
              title="Soma dos agendamentos do mês ainda em aberto, já com desconto. Sinais já pagos não entram, pois já foram recebidos."
            >
              <span className="stat-value">{formatMoney(report.expected)}</span>
              <span className="muted">Previsão a receber</span>
              <span className="stat-note">
                {report.openCount} {report.openCount === 1 ? 'agendamento em aberto' : 'agendamentos em aberto'}
              </span>
            </div>
            <div className="card stat">
              <span className="stat-value">{report.count}</span>
              <span className="muted">Atendimentos</span>
            </div>
            <div className="card stat">
              <span className="stat-value">{report.count ? formatMoney(report.ticket) : '—'}</span>
              <span className="muted">Ticket médio</span>
            </div>
            <div className="card stat">
              <span className="stat-value">{formatMoney(report.discounts)}</span>
              <span className="muted">Descontos dados</span>
            </div>
            <div className="card stat" title="Sinais pagos neste mês, de qualquer agendamento.">
              <span className="stat-value">{formatMoney(report.sinais)}</span>
              <span className="muted">Sinais recebidos</span>
            </div>
          </div>

          <section className="report-section">
            <h2 className="section-title">Últimos 6 meses</h2>
            <div className="card table-card">
              <table className="table">
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th className="num">Atendimentos</th>
                    <th className="num">Faturado</th>
                    <th className="bar-col hide-sm" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {report.history.map((h) => (
                    <tr key={h.key} className={h.key === month ? 'row-current' : undefined}>
                      <td>{monthLabel(h.key, 'short')}</td>
                      <td className="num">{h.count}</td>
                      <td className="num">{formatMoney(h.value)}</td>
                      <td className="bar-col hide-sm">
                        <Bar value={h.value} max={historyMax} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="dash-grid">
            <BreakdownTable title="Por serviço" unit="Serviço" rows={report.byService} />
            <BreakdownTable title="Por profissional" unit="Profissional" rows={report.byProfessional} />
            <BreakdownTable title="Por forma de pagamento" unit="Forma" rows={report.byPayment} />
          </div>
          {report.byService.length > 0 && (
            <p className="muted small report-foot">
              Em agendamentos com desconto, o valor é dividido entre os serviços na proporção do preço de cada um.
            </p>
          )}
        </>
      )}
    </>
  );
}
