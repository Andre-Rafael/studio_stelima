import { useState, type FormEvent } from 'react';
import { usersApi, type UserCreateRequest } from '../api';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { PageHeader, Badge, Loading, ErrorState, EmptyState, Field } from '../components/ui';
import { PlusIcon } from '../components/Icons';
import { formatDateTime, initials } from '../utils/format';
import { useAuth } from '../auth/AuthProvider';

const MIN_PASSWORD = 6;
const emptyUser: UserCreateRequest = { username: '', nome: '', senha: '' };

/** Login: só minúsculas, números, ponto, hífen e sublinhado. */
const cleanUsername = (v: string) => v.toLowerCase().replace(/[^a-z0-9._-]/g, '');

export default function Users() {
  const { data, loading, error, reload } = useFetch(usersApi.list);
  const { user: me } = useAuth();
  const notify = useToast();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<UserCreateRequest>(emptyUser);
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const [pwd, setPwd] = useState({ atual: '', nova: '', confirma: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const openNew = () => {
    setForm(emptyUser);
    setConfirm('');
    setCreating(true);
  };

  async function submitUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (form.senha !== confirm) {
      notify('As senhas não são iguais.', 'error');
      return;
    }
    setSaving(true);
    try {
      const created = await usersApi.create(form);
      notify(`Usuário "${created.username}" criado!`);
      setCreating(false);
      reload();
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function submitPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pwd.nova !== pwd.confirma) {
      notify('A nova senha e a confirmação não são iguais.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await usersApi.changeMyPassword(pwd.atual, pwd.nova);
      notify('Senha alterada! Os outros aparelhos vão precisar entrar de novo.');
      setPwd({ atual: '', nova: '', confirma: '' });
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setSavingPwd(false);
    }
  }

  const list = data ?? [];

  return (
    <>
      <PageHeader
        title="Usuários"
        subtitle="Cada usuário tem os próprios clientes, agenda, serviços e fichas"
        action={
          <button className="btn btn-primary" onClick={openNew}>
            <PlusIcon /> Novo usuário
          </button>
        }
      />

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState title="Nenhum usuário" />
      ) : (
        <div className="grid-cards">
          {list.map((u) => (
            <article key={u.id} className="card person">
              <div className="person-head">
                <span className="avatar">{initials(u.nome)}</span>
                <div>
                  <h3>{u.nome}</h3>
                  <span className="muted">{u.username}</span>
                </div>
              </div>
              <div className="badges">{u.id === me?.id && <Badge tone="pink">Você</Badge>}</div>
              <dl className="kv">
                <dt>Criado em</dt>
                <dd>{formatDateTime(u.criadoEm)}</dd>
              </dl>
            </article>
          ))}
        </div>
      )}

      <section className="card users-password">
        <h3 className="section-title">Minha senha</h3>
        <form className="form-grid" onSubmit={submitPassword}>
          <Field label="Senha atual" required full>
            <input
              type="password"
              autoComplete="current-password"
              value={pwd.atual}
              onChange={(e) => setPwd((p) => ({ ...p, atual: e.target.value }))}
              required
            />
          </Field>
          <Field label="Nova senha" required hint={`Pelo menos ${MIN_PASSWORD} caracteres`}>
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={pwd.nova}
              onChange={(e) => setPwd((p) => ({ ...p, nova: e.target.value }))}
              required
            />
          </Field>
          <Field label="Confirme a nova senha" required>
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={pwd.confirma}
              onChange={(e) => setPwd((p) => ({ ...p, confirma: e.target.value }))}
              required
            />
          </Field>
          <div className="field-full">
            <button className="btn btn-primary" type="submit" disabled={savingPwd}>
              {savingPwd ? 'Salvando…' : 'Trocar senha'}
            </button>
          </div>
        </form>
      </section>

      <Modal
        open={creating}
        title="Novo usuário"
        onClose={() => setCreating(false)}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setCreating(false)}>
              Cancelar
            </button>
            <button className="btn btn-primary" type="submit" form="user-form" disabled={saving}>
              {saving ? 'Criando…' : 'Criar usuário'}
            </button>
          </>
        }
      >
        <form id="user-form" className="form-grid" onSubmit={submitUser} autoComplete="off">
          <p className="muted small field-full">
            O novo usuário começa com o painel vazio: não vê os clientes, a agenda nem os serviços de outros usuários.
          </p>
          <Field label="Nome" required full>
            <input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} required />
          </Field>
          <Field label="Usuário (login)" required full hint="Letras minúsculas, números, ponto, hífen ou sublinhado">
            <input
              value={form.username}
              onChange={(e) => setForm((f) => ({ ...f, username: cleanUsername(e.target.value) }))}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              minLength={3}
              maxLength={40}
              required
            />
          </Field>
          <Field label="Senha" required hint={`Pelo menos ${MIN_PASSWORD} caracteres`}>
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={form.senha}
              onChange={(e) => setForm((f) => ({ ...f, senha: e.target.value }))}
              required
            />
          </Field>
          <Field label="Confirme a senha" required>
            <input
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </Field>
        </form>
      </Modal>
    </>
  );
}
