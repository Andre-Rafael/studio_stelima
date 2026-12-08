import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { anamneseFormsApi, anamneseQuestionsApi } from '../api';
import { useToast } from './Toast';
import Modal, { ConfirmDialog } from './Modal';
import { Loading, ErrorState, EmptyState, Field } from './ui';
import { PlusIcon, EditIcon, TrashIcon } from './Icons';
import { SIM_NAO } from '../constants';
import { formatDateTime } from '../utils/format';
import type { AnamneseForm, AnamneseFormRequest, AnamneseQuestion, Client, TipoResposta, UUID } from '../types';

/** Item exibido no formulário: uma resposta já gravada ou uma pergunta ativa ainda sem resposta. */
interface FormItem {
  perguntaId: UUID;
  texto: string;
  tipo: TipoResposta;
  opcoes: string[];
  ordem: number;
  /** Texto atual da pergunta, quando mudou desde a resposta. */
  textoAtual?: string;
  inativa?: boolean;
}

interface AnamneseModalProps {
  client: Client | null;
  onClose: () => void;
}

/**
 * Ficha de anamnese de uma cliente: histórico de fichas, visualização e
 * preenchimento. As respostas são dados de saúde — não registre em console.
 */
export default function AnamneseModal({ client, onClose }: AnamneseModalProps) {
  const notify = useToast();
  const [forms, setForms] = useState<AnamneseForm[] | null>(null);
  const [questions, setQuestions] = useState<AnamneseQuestion[]>([]);
  const [error, setError] = useState<Error | null>(null);
  const [editing, setEditing] = useState<AnamneseForm | 'new' | null>(null);
  const [items, setItems] = useState<FormItem[]>([]);
  const [answers, setAnswers] = useState<Record<UUID, string>>({});
  const [obs, setObs] = useState('');
  const [saving, setSaving] = useState(false);
  const [toRemove, setToRemove] = useState<AnamneseForm | null>(null);

  const load = useCallback(async () => {
    if (!client) return;
    setError(null);
    try {
      const [f, q] = await Promise.all([anamneseFormsApi.listByClient(client.id), anamneseQuestionsApi.list()]);
      setForms(f);
      setQuestions(q);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [client]);

  useEffect(() => {
    setForms(null);
    setEditing(null);
    load();
  }, [load]);

  function openForm(form: AnamneseForm | null) {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const answered = new Set<UUID>();
    const list: FormItem[] = [];
    const values: Record<UUID, string> = {};

    // Respostas já gravadas mantêm o texto e as opções de quando foram respondidas.
    for (const a of form?.respostas ?? []) {
      if (!a.perguntaId) continue;
      answered.add(a.perguntaId);
      const current = byId.get(a.perguntaId);
      list.push({
        perguntaId: a.perguntaId,
        texto: a.pergunta,
        tipo: a.tipo,
        opcoes: a.opcoes,
        ordem: current?.ordem ?? a.ordem,
        textoAtual: current && current.texto !== a.pergunta ? current.texto : undefined,
        inativa: !current?.ativa,
      });
      values[a.perguntaId] = a.resposta ?? '';
    }
    // Perguntas ativas ainda não respondidas nesta ficha.
    for (const q of questions) {
      if (!q.ativa || answered.has(q.id)) continue;
      list.push({ perguntaId: q.id, texto: q.texto, tipo: q.tipo, opcoes: q.opcoes, ordem: q.ordem });
    }
    list.sort((a, b) => a.ordem - b.ordem);

    setItems(list);
    setAnswers(values);
    setObs(form?.observacoes ?? '');
    setEditing(form ?? 'new');
  }

  const setAnswer = (id: UUID, value: string) => setAnswers((a) => ({ ...a, [id]: value }));
  /** Clicar na opção já marcada desmarca. */
  const toggle = (id: UUID, value: string) => setAnswers((a) => ({ ...a, [id]: a[id] === value ? '' : value }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || !editing) return;
    const payload: AnamneseFormRequest = {
      observacoes: obs,
      respostas: items
        .map((it) => ({ perguntaId: it.perguntaId, resposta: (answers[it.perguntaId] ?? '').trim() }))
        .filter((r) => r.resposta),
    };
    if (!payload.respostas.length && !obs.trim()) {
      notify('Responda ao menos uma pergunta ou preencha as observações.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing === 'new') await anamneseFormsApi.create(client.id, payload);
      else await anamneseFormsApi.update(editing.id, payload);
      notify(editing === 'new' ? 'Ficha de anamnese salva!' : 'Ficha de anamnese atualizada!');
      setEditing(null);
      load();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!toRemove) return;
    setSaving(true);
    try {
      await anamneseFormsApi.remove(toRemove.id);
      notify('Ficha de anamnese removida.');
      setToRemove(null);
      load();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const formatAnswer = (tipo: TipoResposta, value: string | null) =>
    !value ? '—' : tipo === 'SIM_NAO' ? SIM_NAO[value] ?? value : value;

  const hasActiveQuestions = questions.some((q) => q.ativa);
  const isEditing = editing !== null;

  return (
    <>
      <Modal
        open={!!client}
        title={
          isEditing
            ? editing === 'new'
              ? `Nova ficha · ${client?.name}`
              : `Editar ficha · ${client?.name}`
            : `Anamnese · ${client?.name}`
        }
        onClose={isEditing ? () => setEditing(null) : onClose}
        size="lg"
        footer={
          isEditing ? (
            <>
              {/* keys distintas: sem elas o React reaproveita o botão "Nova ficha" como
                  submit no meio do clique e envia uma ficha vazia. */}
              <button key="back" className="btn btn-ghost" onClick={() => setEditing(null)}>Voltar</button>
              <button key="save" className="btn btn-primary" type="submit" form="anamnese-form" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar ficha'}
              </button>
            </>
          ) : (
            <>
              <button key="close" className="btn btn-ghost" onClick={onClose}>Fechar</button>
              <button key="new" type="button" className="btn btn-primary" onClick={() => openForm(null)} disabled={!forms || !hasActiveQuestions}>
                <PlusIcon /> Nova ficha
              </button>
            </>
          )
        }
      >
        {error ? (
          <ErrorState error={error} onRetry={load} />
        ) : !forms ? (
          <Loading />
        ) : isEditing ? (
          <form id="anamnese-form" className="anamnese-form" onSubmit={submit}>
            {items.length === 0 && <p className="muted">Nenhuma pergunta ativa. Cadastre perguntas na tela Anamnese.</p>}
            {items.map((it) => {
              const value = answers[it.perguntaId] ?? '';
              return (
                <div key={it.perguntaId} className="anamnese-question">
                  <span className="field-label">{it.texto}</span>
                  {(it.textoAtual || it.inativa) && (
                    <span className="field-hint">
                      {it.inativa
                        ? 'Pergunta desativada; a resposta registrada é mantida.'
                        : `Texto atual da pergunta: “${it.textoAtual}”. Esta ficha mantém o texto original.`}
                    </span>
                  )}
                  {it.tipo === 'TEXTO' ? (
                    <textarea rows={2} value={value} onChange={(e) => setAnswer(it.perguntaId, e.target.value)} />
                  ) : (
                    <div className="chips">
                      {(it.tipo === 'SIM_NAO' ? Object.keys(SIM_NAO) : it.opcoes).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`chip${value === opt ? ' chip-active' : ''}`}
                          aria-pressed={value === opt}
                          onClick={() => toggle(it.perguntaId, opt)}
                        >
                          {it.tipo === 'SIM_NAO' ? SIM_NAO[opt] : opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Field label="Observações" full>
              <textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} maxLength={4000} />
            </Field>
          </form>
        ) : forms.length === 0 ? (
          <EmptyState
            title="Nenhuma ficha preenchida"
            text={hasActiveQuestions ? 'Clique em “Nova ficha” para preencher.' : 'Cadastre as perguntas na tela Anamnese primeiro.'}
          />
        ) : (
          <div className="anamnese-history">
            {forms.map((f) => (
              <article key={f.id} className="anamnese-card">
                <header className="anamnese-card-head">
                  <div>
                    <div className="strong">Ficha de {formatDateTime(f.criadoEm)}</div>
                    {f.atualizadoEm !== f.criadoEm && (
                      <div className="muted small">Atualizada em {formatDateTime(f.atualizadoEm)}</div>
                    )}
                  </div>
                  <div className="row-actions">
                    <button className="icon-btn" onClick={() => openForm(f)} aria-label="Editar ficha">
                      <EditIcon />
                    </button>
                    <button className="icon-btn icon-btn-danger" onClick={() => setToRemove(f)} aria-label="Remover ficha">
                      <TrashIcon />
                    </button>
                  </div>
                </header>
                {f.respostas.length === 0 ? (
                  <p className="muted small">Nenhuma pergunta respondida.</p>
                ) : (
                  <dl className="anamnese-answers">
                    {f.respostas.map((a) => (
                      <div key={a.id}>
                        <dt>{a.pergunta}</dt>
                        <dd>{formatAnswer(a.tipo, a.resposta)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {f.observacoes && (
                  <p className="anamnese-obs">
                    <span className="muted small">Observações: </span>
                    {f.observacoes}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toRemove}
        title="Remover ficha"
        message="Tem certeza que deseja remover esta ficha de anamnese? Essa ação não pode ser desfeita."
        confirmLabel="Remover"
        danger
        busy={saving}
        onConfirm={remove}
        onClose={() => setToRemove(null)}
      />
    </>
  );
}
