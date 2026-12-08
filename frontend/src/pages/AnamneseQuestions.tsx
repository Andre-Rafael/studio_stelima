import { useState, type FormEvent } from 'react';
import { anamneseQuestionsApi } from '../api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import Modal, { ConfirmDialog } from '../components/Modal';
import { PageHeader, Badge, Loading, ErrorState, EmptyState, Field } from '../components/ui';
import { PlusIcon, EditIcon, TrashIcon, ArrowUpIcon, ArrowDownIcon, RestoreIcon, XIcon } from '../components/Icons';
import { TIPOS_RESPOSTA } from '../constants';
import type { AnamneseQuestion, AnamneseQuestionRequest, TipoResposta } from '../types';

const empty: AnamneseQuestionRequest = { texto: '', tipo: 'SIM_NAO', opcoes: ['', ''] };

const TIPO_KEYS = Object.keys(TIPOS_RESPOSTA) as TipoResposta[];

export default function AnamneseQuestions() {
  const { data, loading, error, reload } = useFetch(() => anamneseQuestionsApi.list());
  const notify = useToast();
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<AnamneseQuestion | 'new' | null>(null);
  const [form, setForm] = useState<AnamneseQuestionRequest>(empty);
  const [saving, setSaving] = useState(false);
  const [toDeactivate, setToDeactivate] = useState<AnamneseQuestion | null>(null);

  const all = [...(data ?? [])].sort((a, b) => a.ordem - b.ordem);
  const list = all.filter((q) => showInactive || q.ativa);

  const openNew = () => {
    setForm(empty);
    setEditing('new');
  };
  const openEdit = (q: AnamneseQuestion) => {
    setForm({ texto: q.texto, tipo: q.tipo, opcoes: q.opcoes.length ? [...q.opcoes] : ['', ''] });
    setEditing(q);
  };
  const close = () => setEditing(null);

  const setOption = (i: number, value: string) =>
    setForm((f) => ({ ...f, opcoes: f.opcoes.map((o, j) => (j === i ? value : o)) }));
  const addOption = () => setForm((f) => ({ ...f, opcoes: [...f.opcoes, ''] }));
  const removeOption = (i: number) => setForm((f) => ({ ...f, opcoes: f.opcoes.filter((_, j) => j !== i) }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const opcoes = form.tipo === 'MULTIPLA_ESCOLHA' ? form.opcoes.map((o) => o.trim()).filter(Boolean) : [];
    if (form.tipo === 'MULTIPLA_ESCOLHA' && new Set(opcoes).size < 2) {
      notify('Informe ao menos duas opções diferentes.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: AnamneseQuestionRequest = { texto: form.texto, tipo: form.tipo, opcoes };
      if (editing === 'new') await anamneseQuestionsApi.create(payload);
      else await anamneseQuestionsApi.update(editing.id, payload);
      notify(editing === 'new' ? 'Pergunta criada!' : 'Pergunta atualizada!');
      close();
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function deactivate() {
    if (!toDeactivate) return;
    setSaving(true);
    try {
      await anamneseQuestionsApi.deactivate(toDeactivate.id);
      notify('Pergunta desativada.');
      setToDeactivate(null);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function reactivate(q: AnamneseQuestion) {
    try {
      await anamneseQuestionsApi.update(q.id, { texto: q.texto, tipo: q.tipo, opcoes: q.opcoes, ativa: true });
      notify('Pergunta reativada.');
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  }

  /** Troca a pergunta de lugar com a vizinha visível e envia a ordem completa. */
  async function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const visible = list.map((q) => q.id);
    [visible[index], visible[target]] = [visible[target], visible[index]];
    // Perguntas ocultas (inativas) mantêm suas posições; as visíveis ocupam as delas em nova ordem.
    const visibleSet = new Set(visible);
    let k = 0;
    const ids = all.map((q) => (visibleSet.has(q.id) ? visible[k++] : q.id));
    try {
      await anamneseQuestionsApi.reorder(ids);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  }

  return (
    <>
      <PageHeader
        title="Anamnese"
        subtitle="Perguntas da ficha de anamnese das clientes"
        action={
          <button className="btn btn-primary" onClick={openNew}>
            <PlusIcon /> Nova pergunta
          </button>
        }
      />

      <p className="notice">
        Editar ou desativar uma pergunta não altera as fichas já preenchidas: cada ficha guarda o texto da pergunta
        como estava no momento da resposta.
      </p>

      <div className="toolbar">
        <label className="check">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Mostrar inativas
        </label>
      </div>

      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState title="Nenhuma pergunta cadastrada" text="Cadastre as perguntas que compõem a ficha de anamnese." />
      ) : (
        <div className="card question-list">
          {list.map((q, i) => (
            <div key={q.id} className={`question-row${q.ativa ? '' : ' is-inactive'}`}>
              <div className="question-order">
                <button className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover para cima">
                  <ArrowUpIcon />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => move(i, 1)}
                  disabled={i === list.length - 1}
                  aria-label="Mover para baixo"
                >
                  <ArrowDownIcon />
                </button>
              </div>
              <div className="question-main">
                <div className="strong">{q.texto}</div>
                <div className="badges">
                  <Badge tone="pink">{TIPOS_RESPOSTA[q.tipo] ?? q.tipo}</Badge>
                  {!q.ativa && <Badge tone="gray">Inativa</Badge>}
                </div>
                {q.tipo === 'MULTIPLA_ESCOLHA' && <div className="muted small">Opções: {q.opcoes.join(' · ')}</div>}
              </div>
              <div className="row-actions">
                <button className="icon-btn" onClick={() => openEdit(q)} aria-label="Editar">
                  <EditIcon />
                </button>
                {q.ativa ? (
                  <button className="icon-btn icon-btn-danger" onClick={() => setToDeactivate(q)} aria-label="Desativar">
                    <TrashIcon />
                  </button>
                ) : (
                  <button className="icon-btn icon-btn-success" onClick={() => reactivate(q)} aria-label="Reativar">
                    <RestoreIcon />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Nova pergunta' : 'Editar pergunta'}
        onClose={close}
        footer={
          <>
            <button className="btn btn-ghost" onClick={close}>Cancelar</button>
            <button className="btn btn-primary" type="submit" form="question-form" disabled={saving}>
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="question-form" className="form-grid" onSubmit={submit}>
          <Field label="Pergunta" required full>
            <textarea
              rows={2}
              value={form.texto}
              onChange={(e) => setForm((f) => ({ ...f, texto: e.target.value }))}
              required
              maxLength={500}
              placeholder="Ex.: Possui alguma alergia?"
            />
          </Field>
          <Field label="Tipo de resposta" required full>
            <select value={form.tipo} onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value as TipoResposta }))}>
              {TIPO_KEYS.map((k) => (
                <option key={k} value={k}>{TIPOS_RESPOSTA[k]}</option>
              ))}
            </select>
          </Field>
          {form.tipo === 'MULTIPLA_ESCOLHA' && (
            <div className="field field-full">
              <span className="field-label">
                Opções<span className="req"> *</span>
              </span>
              <div className="option-list">
                {form.opcoes.map((o, i) => (
                  <div key={i} className="option-item">
                    <input value={o} onChange={(e) => setOption(i, e.target.value)} placeholder={`Opção ${i + 1}`} />
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => removeOption(i)}
                      disabled={form.opcoes.length <= 2}
                      aria-label="Remover opção"
                    >
                      <XIcon />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-ghost btn-sm option-add" onClick={addOption}>
                <PlusIcon /> Adicionar opção
              </button>
            </div>
          )}
          {editing !== 'new' && (
            <p className="field-hint field-full">
              As fichas já preenchidas continuam mostrando a pergunta como estava quando foram respondidas.
            </p>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDeactivate}
        title="Desativar pergunta"
        message={`A pergunta “${toDeactivate?.texto}” deixará de aparecer em novas fichas. As fichas já preenchidas não mudam.`}
        confirmLabel="Desativar"
        danger
        busy={saving}
        onConfirm={deactivate}
        onClose={() => setToDeactivate(null)}
      />
    </>
  );
}
