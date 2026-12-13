import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Info, LogOut, Repeat2 } from 'lucide-react';
import { useAuth } from '../lib/api';
import { Avatar } from './ui';

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand">
        <svg viewBox="0 0 64 64" className="h-5 w-5"><path d="M17 33l10 10 20-23" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>1True</span>
    </Link>
  );
}

export function DemoBanner() {
  return (
    <div className="bg-ink text-center text-xs text-white/85">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-6 py-1.5">
        <Info size={13} className="text-amber-300" />
        <span><b className="text-amber-300">Demo data.</b> Lumora × Samsung IT Case Competition, Case C. Locations are real places in Tashkent region; venue names, people, reviews and numbers are invented.</span>
      </div>
    </div>
  );
}

const ROLE_HOME = { visitor: '/explore', organizer: '/dashboard', hostel: '/dashboard' };
const ROLE_LABEL = { visitor: 'Visitor', organizer: 'Organizer', hostel: 'Hostel' };

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const link = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-white'}`;
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-[1000] border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
          <Logo />
          <nav className="flex items-center gap-1">
            <NavLink to="/explore" className={link}>Explore places</NavLink>
            {user?.role === 'visitor' && <NavLink to="/check-in" className={link}>Check in</NavLink>}
            {user?.role === 'visitor' && <NavLink to="/me" className={link}>My profile</NavLink>}
            {user && user.role !== 'visitor' && <NavLink to="/dashboard" className={link}>Dashboard</NavLink>}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <button onClick={() => nav(ROLE_HOME[user.role])} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-white cursor-pointer">
                  <Avatar name={user.name} color={user.avatarColor} size={30} />
                  <span className="text-left leading-tight">
                    <span className="block max-w-56 truncate text-sm font-semibold">{user.name}</span>
                    <span className="block text-[11px] text-muted">{ROLE_LABEL[user.role]}</span>
                  </span>
                </button>
                <Link to="/choose" className="btn-ghost !px-3" title="Switch profile"><Repeat2 size={16} /></Link>
                <button onClick={() => { logout(); nav('/'); }} className="btn-ghost !px-3" title="Log out"><LogOut size={16} /></button>
              </>
            ) : (
              <Link to="/choose" className="btn-primary">Choose your profile</Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 text-xs text-muted">
          <span>© 2026 1True. Prototype for the Lumora × AICA × AI Alliance IT Case Competition, supported by Samsung, Tashkent</span>
          <span>Map data © OpenStreetMap contributors</span>
        </div>
      </footer>
    </div>
  );
}
