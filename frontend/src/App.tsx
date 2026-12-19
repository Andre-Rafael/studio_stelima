import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Appointments from './pages/Appointments';
import Clients from './pages/Clients';
import Professionals from './pages/Professionals';
import Offerings from './pages/Offerings';
import AnamneseQuestions from './pages/AnamneseQuestions';
import Reports from './pages/Reports';
import Login from './pages/Login';
import Users from './pages/Users';
import { useAuth } from './auth/AuthProvider';
import { ErrorState, Loading } from './components/ui';

export default function App() {
  const { status, retry } = useAuth();

  if (status === 'loading') {
    return (
      <div className="login-page">
        <Loading />
      </div>
    );
  }
  if (status === 'offline') {
    return (
      <div className="login-page">
        <ErrorState error={new Error('Não foi possível conectar ao servidor.')} onRetry={retry} />
      </div>
    );
  }
  // Sem login, qualquer endereço mostra a tela de entrar; depois dela, a página pedida abre.
  if (status === 'anonymous') return <Login />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="agendamentos" element={<Appointments />} />
        <Route path="clientes" element={<Clients />} />
        <Route path="profissionais" element={<Professionals />} />
        <Route path="servicos" element={<Offerings />} />
        <Route path="anamnese" element={<AnamneseQuestions />} />
        <Route path="relatorios" element={<Reports />} />
        <Route path="usuarios" element={<Users />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
