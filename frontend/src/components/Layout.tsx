import { useEffect, useRef, type ComponentType } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { HomeIcon, CalendarIcon, UsersIcon, BadgeIcon, SparkleIcon, ClipboardIcon, ChartIcon, LogoutIcon, UserKeyIcon } from './Icons';
import { useAuth } from '../auth/AuthProvider';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType;
  end?: boolean;
}

const links: NavItem[] = [
  { to: '/', label: 'Início', icon: HomeIcon, end: true },
  { to: '/agendamentos', label: 'Agenda', icon: CalendarIcon },
  { to: '/clientes', label: 'Clientes', icon: UsersIcon },
  { to: '/profissionais', label: 'Profissionais', icon: BadgeIcon },
  { to: '/servicos', label: 'Serviços', icon: SparkleIcon },
  { to: '/anamnese', label: 'Anamnese', icon: ClipboardIcon },
  { to: '/relatorios', label: 'Relatórios', icon: ChartIcon },
  { to: '/usuarios', label: 'Usuários', icon: UserKeyIcon },
];

export default function Layout() {
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    // Cada página abre do topo, e não na rolagem da página anterior.
    window.scrollTo(0, 0);
    // No celular o menu rola para o lado: centraliza a aba ativa.
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('.nav-link.active');
    if (nav && active && nav.scrollWidth > nav.clientWidth) {
      const offset = active.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollTo({ left: nav.scrollLeft + offset - (nav.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
    }
  }, [pathname]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <div>
            <div className="brand-name">Studio Stelima</div>
            <div className="brand-sub">Estética &amp; Bem-estar</div>
          </div>
        </div>
        <nav className="nav" ref={navRef}>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link">
              <Icon />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          className="nav-link sidebar-logout"
          onClick={() => void logout()}
          title={user ? `Sair (${user.nome})` : 'Sair'}
        >
          <LogoutIcon />
          <span>Sair{user ? <span className="sidebar-user"> · {user.nome}</span> : null}</span>
        </button>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
