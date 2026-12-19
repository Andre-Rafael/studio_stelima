/**
 * Tipos que espelham os DTOs do backend (estetica.stelima.dto).
 * Datas chegam como 'yyyy-MM-dd', horários como 'HH:mm' e
 * timestamps (LocalDateTime) como string ISO.
 */

export type UUID = string;
/** Data no formato 'yyyy-MM-dd'. */
export type ISODate = string;
/** Horário no formato 'HH:mm'. */
export type Time = string;

/* ---------- Enums ---------- */

export type ScheduleStatus = 'AGENDADO' | 'CANCELADO' | 'CONCLUIDO';
export type CategoriaServico = 'ESTETICA' | 'BELEZA' | 'BEM_ESTAR';

/* ---------- Clientes ---------- */

/** ClientResponseDTO */
export interface Client {
  id: UUID;
  name: string;
  phone: string;
  email: string | null;
  cpf: string;
  birthDate: ISODate | null;
  createAt: string | null;
  updateAt: string | null;
}

/** ClientSummaryDTO */
export type ClientSummary = Pick<Client, 'id' | 'name' | 'phone'>;

/** ClientRequestDTO */
export interface ClientRequest {
  name: string;
  phone: string;
  email: string;
  cpf: string;
  birthDate: ISODate;
}

/* ---------- Profissionais ---------- */

/** ProfessionalResponseDTO */
export interface Professional {
  id: UUID;
  name: string;
  specialty: string;
  phone: string;
  email: string;
  professionalLicense: string;
  technicalResponsible: boolean | null;
  active: boolean | null;
  createdAt: string | null;
}

/** ProfessionalSummaryDTO */
export type ProfessionalSummary = Pick<
  Professional,
  'id' | 'name' | 'specialty' | 'phone' | 'technicalResponsible'
>;

/** ProfessionalRequestDTO */
export interface ProfessionalRequest {
  name: string;
  specialty: string;
  phone: string;
  email: string;
  professionalLicense: string;
  technicalResponsible: boolean;
}

/* ---------- Serviços ----------
 * A API recebe { name, description, duration_minutes, price, category }
 * mas devolve { nome, descricao, duracao_min, preco, categoria, ativo }.
 */

/** OfferingResponseDTO */
export interface Offering {
  id: UUID;
  nome: string;
  descricao: string;
  duracao_min: number;
  preco: number;
  categoria: CategoriaServico;
  ativo: boolean;
}

/** OfferingRequestDTO */
export interface OfferingRequest {
  name: string;
  description: string;
  duration_minutes: number;
  price: number;
  category: CategoriaServico;
}

/* ---------- Agendamentos ---------- */

export type TipoDesconto = 'PERCENTUAL' | 'VALOR';

/** Como a cliente pagou; só existe em atendimento concluído. */
export type FormaPagamento = 'PIX' | 'DINHEIRO' | 'CARTAO_DEBITO' | 'CARTAO_CREDITO';

/* ---------- Fotos de antes e depois ---------- */

export type FotoTipo = 'ANTES' | 'DEPOIS';

/** PhotoResponseDTO — a imagem é servida em /agendamento/fotos/{id}/arquivo. */
export interface AppointmentPhoto {
  id: UUID;
  /** Nulo em fotos antigas, de antes da separação entre antes e depois. */
  tipo: FotoTipo | null;
  descricao: string | null;
  createdAt: string | null;
}

/** AppointmentResponseDTO */
export interface Appointment {
  id: UUID;
  date: ISODate;
  horaInicio: Time;
  horaFim: Time;
  status: ScheduleStatus;
  obs: string | null;
  salaId: UUID;
  cliente: ClientSummary | null;
  profissional: ProfessionalSummary | null;
  servicos: Offering[];
  /** Desconto opcional: tipo e valor informados (null = sem desconto). */
  descontoTipo: TipoDesconto | null;
  descontoValor: number | null;
  /** Soma dos preços dos serviços. */
  subtotal: number;
  /** Desconto em reais. */
  valorDesconto: number;
  /** Subtotal menos desconto. */
  valorTotal: number;
  /** Sinal: pagamento antecipado de 30% do total para confirmar o horário. */
  sinalExigido: boolean;
  /** Valor do sinal; congelado depois de pago. */
  sinalValor: number | null;
  sinalPago: boolean;
  sinalPagoEm: string | null;
  formaPagamento: FormaPagamento | null;
  criadoEm: string | null;
  atualizadoEm: string | null;
}

/** AppointmentRequestDTO — entidades relacionadas vão apenas com o id. */
export interface AppointmentRequest {
  date: ISODate;
  horaInicio: Time;
  horaFim: Time;
  status: ScheduleStatus;
  obs: string;
  salaId: UUID;
  cliente: { id: UUID | undefined };
  profissional: { id: UUID | undefined };
  offerings: { id: UUID }[];
  descontoTipo: TipoDesconto | null;
  descontoValor: number | null;
  sinalExigido: boolean;
  sinalPago: boolean;
  /** Ignorado pelo backend se o status não for CONCLUIDO. */
  formaPagamento: FormaPagamento | null;
}

/* ---------- Anamnese ---------- */

export type TipoResposta = 'TEXTO' | 'SIM_NAO' | 'MULTIPLA_ESCOLHA';

/** AnamneseQuestionResponseDTO */
export interface AnamneseQuestion {
  id: UUID;
  texto: string;
  tipo: TipoResposta;
  opcoes: string[];
  ordem: number;
  ativa: boolean;
}

/** AnamneseQuestionRequestDTO — a ordem é alterada pelo endpoint de reordenação. */
export interface AnamneseQuestionRequest {
  texto: string;
  tipo: TipoResposta;
  opcoes: string[];
  ativa?: boolean;
}

/** Resposta de uma ficha: guarda o texto da pergunta como era quando foi respondida. */
export interface AnamneseAnswer {
  id: UUID;
  perguntaId: UUID | null;
  pergunta: string;
  tipo: TipoResposta;
  opcoes: string[];
  ordem: number;
  resposta: string | null;
}

/** AnamneseFormResponseDTO */
export interface AnamneseForm {
  id: UUID;
  clienteId: UUID;
  observacoes: string | null;
  criadoEm: string;
  atualizadoEm: string;
  respostas: AnamneseAnswer[];
}

/** AnamneseFormRequestDTO — respostas em branco não são gravadas. */
export interface AnamneseFormRequest {
  observacoes: string;
  respostas: { perguntaId: UUID; resposta: string }[];
}

/* ---------- UI ---------- */

export type Tone = 'pink' | 'green' | 'gray' | 'amber';
