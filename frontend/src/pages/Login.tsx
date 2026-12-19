import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { HttpError } from '../api/http';

export default function Login() {
  const { login, expired } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username.trim(), password, remember);
    } catch (err) {
      setError(err instanceof HttpError ? err.detail : (err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card card" onSubmit={handleSubmit} noValidate>
        <div className="login-brand">
          <span className="brand-mark">S</span>
          <div>
            <div className="brand-name">Studio Stelima</div>
            <div className="brand-sub">Estética &amp; Bem-estar</div>
          </div>
        </div>

        <div>
          <h1 className="login-title">Entrar no painel</h1>
          <p className="muted small">Use o usuário e a senha do studio.</p>
        </div>

        {expired && !error && <div className="login-alert login-alert-info">Sua sessão expirou. Entre de novo.</div>}
        {error && (
          <div className="login-alert" role="alert">
            {error}
          </div>
        )}

        <label className="field">
          <span className="field-label">Usuário</span>
          <input
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Senha</span>
          <div className="login-password">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="login-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
            >
              {showPassword ? 'Esconder' : 'Mostrar'}
            </button>
          </div>
        </label>

        <label className="login-remember">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>Manter conectada neste aparelho</span>
        </label>

        <button className="btn btn-primary login-submit" type="submit" disabled={submitting || !username.trim() || !password}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
