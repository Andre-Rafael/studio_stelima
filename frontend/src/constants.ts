import type { CategoriaServico, FormaPagamento, ScheduleStatus, TipoDesconto, TipoResposta, Tone, UUID } from './types';

export const CATEGORIAS: Record<CategoriaServico, string> = {
  ESTETICA: 'Estética',
  BELEZA: 'Beleza',
  BEM_ESTAR: 'Bem-estar',
};

export const TIPOS_RESPOSTA: Record<TipoResposta, string> = {
  TEXTO: 'Texto livre',
  SIM_NAO: 'Sim / Não',
  MULTIPLA_ESCOLHA: 'Múltipla escolha',
};

export const SIM_NAO: Record<string, string> = { SIM: 'Sim', NAO: 'Não' };

export const STATUS: Record<ScheduleStatus, { label: string; tone: Tone }> = {
  AGENDADO: { label: 'Agendado', tone: 'pink' },
  CONCLUIDO: { label: 'Concluído', tone: 'green' },
  CANCELADO: { label: 'Cancelado', tone: 'gray' },
};

/** Desconto em reais (mesma regra do backend: nunca maior que o subtotal). */
export function calcularDesconto(subtotal: number, tipo: TipoDesconto | null, valor: number | null): number {
  if (!tipo || !valor || valor <= 0) return 0;
  const desconto = tipo === 'PERCENTUAL' ? Math.round(subtotal * valor) / 100 : valor;
  return Math.min(Math.round(desconto * 100) / 100, subtotal);
}

/** Texto curto do desconto: "10%" ou "R$ 20,00". */
export function descontoLabel(tipo: TipoDesconto | null, valor: number | null): string {
  if (!tipo || !valor) return '';
  return tipo === 'PERCENTUAL'
    ? `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
    : valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Percentual fixo do sinal (o backend é quem calcula o valor oficial). */
export const SINAL_PERCENTUAL = 0.3;

/** Valor do sinal para um total de serviços, arredondado em centavos. */
export function calcularSinal(total: number): number {
  return Math.round(total * SINAL_PERCENTUAL * 100) / 100;
}

export const FORMAS_PAGAMENTO: Record<FormaPagamento, string> = {
  PIX: 'Pix',
  DINHEIRO: 'Dinheiro',
  CARTAO_DEBITO: 'Cartão de débito',
  CARTAO_CREDITO: 'Cartão de crédito',
};

/** Agendamento em aberto que cobra sinal e ainda não recebeu. */
export function sinalPendente(a: { status: ScheduleStatus; sinalExigido: boolean; sinalPago: boolean }): boolean {
  return a.status === 'AGENDADO' && a.sinalExigido && !a.sinalPago;
}

export interface Sala {
  id: UUID;
  nome: string;
}

/**
 * O backend exige um salaId (UUID), mas ainda não existe cadastro de salas.
 * Por enquanto usamos salas fixas com UUIDs estáveis.
 */
export const SALAS: Sala[] = [
  { id: '00000000-0000-0000-0000-000000000001', nome: 'Sala 1' },
  { id: '00000000-0000-0000-0000-000000000002', nome: 'Sala 2' },
  { id: '00000000-0000-0000-0000-000000000003', nome: 'Sala 3' },
];

export function salaNome(id: UUID | null | undefined): string {
  return SALAS.find((s) => s.id === id)?.nome ?? '—';
}
