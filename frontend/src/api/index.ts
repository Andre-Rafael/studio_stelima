import { BASE_URL, request } from './http';
import type {
  AnamneseForm,
  AnamneseFormRequest,
  AnamneseQuestion,
  AnamneseQuestionRequest,
  Appointment,
  AppointmentPhoto,
  AppointmentRequest,
  FotoTipo,
  Client,
  ClientRequest,
  Offering,
  OfferingRequest,
  Professional,
  ProfessionalRequest,
  UUID,
} from '../types';

/* ---------- Login (/auth) ---------- */
export interface AuthUser {
  id: UUID;
  username: string;
  nome: string;
}

export const authApi = {
  me: () => request<AuthUser>('/auth/me'),
  login: (username: string, password: string, remember: boolean) =>
    request<AuthUser>('/auth/login', { method: 'POST', body: { username, password, remember } }),
  logout: () => request<null>('/auth/logout', { method: 'POST' }),
};

/* ---------- Usuários (/usuarios) ---------- */
export interface AppUser extends AuthUser {
  criadoEm: string;
}

export interface UserCreateRequest {
  username: string;
  nome: string;
  senha: string;
}

export const usersApi = {
  list: () => request<AppUser[]>('/usuarios'),
  create: (data: UserCreateRequest) => request<AppUser>('/usuarios', { method: 'POST', body: data }),
  changeMyPassword: (senhaAtual: string, novaSenha: string) =>
    request<null>('/usuarios/me/senha', { method: 'PUT', body: { senhaAtual, novaSenha } }),
};

/* ---------- Clientes (/client) ---------- */

export const clientsApi = {
  list: () => request<Client[]>('/client'),
  get: (id: UUID) => request<Client>(`/client/${id}`),
  create: (data: ClientRequest) => request<Client>('/client', { method: 'POST', body: data }),
  update: (id: UUID, data: ClientRequest) => request<Client>(`/client/${id}`, { method: 'PUT', body: data }),
  remove: (id: UUID) => request<void>(`/client/${id}`, { method: 'DELETE' }),
};

/* ---------- Profissionais (/profissional) ---------- */

export const professionalsApi = {
  list: () => request<Professional[]>('/profissional'),
  create: (data: ProfessionalRequest) => request<Professional>('/profissional', { method: 'POST', body: data }),
  update: (id: UUID, data: ProfessionalRequest) =>
    request<Professional>(`/profissional/${id}`, { method: 'PUT', body: data }),
  remove: (id: UUID) => request<void>(`/profissional/${id}`, { method: 'DELETE' }),
};

/* ---------- Serviços (/servico) ----------
 * A API recebe { name, description, duration_minutes, price, category }
 * mas devolve { nome, descricao, duracao_min, preco, categoria, ativo }.
 */

export const offeringsApi = {
  list: () => request<Offering[]>('/servico'),
  create: (data: OfferingRequest) => request<Offering>('/servico', { method: 'POST', body: data }),
  update: (id: UUID, data: OfferingRequest) => request<Offering>(`/servico/${id}`, { method: 'PUT', body: data }),
  remove: (id: UUID) => request<void>(`/servico/${id}`, { method: 'DELETE' }),
};

/* ---------- Agendamentos (/agendamento) ---------- */

export const appointmentsApi = {
  list: () => request<Appointment[]>('/agendamento'),
  create: (data: AppointmentRequest) => request<Appointment>('/agendamento', { method: 'POST', body: data }),
  update: (id: UUID, data: AppointmentRequest) =>
    request<Appointment>(`/agendamento/${id}`, { method: 'PUT', body: data }),
  cancel: (id: UUID) => request<void>(`/agendamento/${id}`, { method: 'DELETE' }),
};

/* ---------- Fotos de antes e depois (/agendamento/{id}/fotos) ---------- */

export const photosApi = {
  list: (appointmentId: UUID) => request<AppointmentPhoto[]>(`/agendamento/${appointmentId}/fotos`),
  upload: (appointmentId: UUID, file: Blob, tipo: FotoTipo, descricao?: string) => {
    const fd = new FormData();
    fd.append('file', file, 'foto.jpg');
    fd.append('tipo', tipo);
    if (descricao?.trim()) fd.append('descricao', descricao.trim());
    return request<AppointmentPhoto>(`/agendamento/${appointmentId}/fotos`, { method: 'POST', body: fd });
  },
  remove: (photoId: UUID) => request<void>(`/agendamento/fotos/${photoId}`, { method: 'DELETE' }),
  /** URL da imagem, para usar em <img src>. */
  fileUrl: (photoId: UUID) => `${BASE_URL}/agendamento/fotos/${photoId}/arquivo`,
};

/* ---------- Anamnese (/anamnese) ---------- */

export const anamneseQuestionsApi = {
  list: (onlyActive = false) => request<AnamneseQuestion[]>(`/anamnese/pergunta${onlyActive ? '?ativas=true' : ''}`),
  create: (data: AnamneseQuestionRequest) =>
    request<AnamneseQuestion>('/anamnese/pergunta', { method: 'POST', body: data }),
  update: (id: UUID, data: AnamneseQuestionRequest) =>
    request<AnamneseQuestion>(`/anamnese/pergunta/${id}`, { method: 'PUT', body: data }),
  deactivate: (id: UUID) => request<void>(`/anamnese/pergunta/${id}`, { method: 'DELETE' }),
  /** Recebe os ids na nova ordem. */
  reorder: (ids: UUID[]) => request<AnamneseQuestion[]>('/anamnese/pergunta/ordem', { method: 'PUT', body: ids }),
};

export const anamneseFormsApi = {
  listByClient: (clientId: UUID) => request<AnamneseForm[]>(`/anamnese/cliente/${clientId}`),
  create: (clientId: UUID, data: AnamneseFormRequest) =>
    request<AnamneseForm>(`/anamnese/cliente/${clientId}`, { method: 'POST', body: data }),
  update: (id: UUID, data: AnamneseFormRequest) =>
    request<AnamneseForm>(`/anamnese/ficha/${id}`, { method: 'PUT', body: data }),
  remove: (id: UUID) => request<void>(`/anamnese/ficha/${id}`, { method: 'DELETE' }),
};

/** Converte um agendamento vindo da API no formato aceito pelo PUT. */
export function appointmentToRequest(a: Appointment, overrides: Partial<AppointmentRequest> = {}): AppointmentRequest {
  return {
    date: a.date,
    horaInicio: a.horaInicio,
    horaFim: a.horaFim,
    status: a.status,
    obs: a.obs ?? '',
    salaId: a.salaId,
    cliente: { id: a.cliente?.id },
    profissional: { id: a.profissional?.id },
    offerings: (a.servicos ?? []).map((o) => ({ id: o.id })),
    descontoTipo: a.descontoTipo ?? null,
    descontoValor: a.descontoValor ?? null,
    sinalExigido: !!a.sinalExigido,
    sinalPago: !!a.sinalPago,
    formaPagamento: a.formaPagamento ?? null,
    ...overrides,
  };
}

/** Carrega tudo que o dashboard e a agenda precisam. */
export async function loadStudioData() {
  const [appointments, clients, professionals, offerings] = await Promise.all([
    appointmentsApi.list(),
    clientsApi.list(),
    professionalsApi.list(),
    offeringsApi.list(),
  ]);
  return { appointments, clients, professionals, offerings };
}

export type StudioData = Awaited<ReturnType<typeof loadStudioData>>;
