import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Compass, Heart, Info, LogOut, Moon, QrCode, Repeat2, Sun, UserRound, Users } from 'lucide-react';
import { useState } from 'react';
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
    <div className="border-b border-line bg-surface text-center text-xs text-ink-soft">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-6 py-1.5">
        <Info size={13} className="text-amber-300" />
        <span className="line-clamp-2"><b className="text-amber-300">Demo data.</b> Lumora × Samsung IT Case Competition, Case C. Locations are real places in Tashkent region; venue names, people, reviews and numbers are invented.</span>
      </div>
    </div>
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('1true.theme', next); } catch { /* private mode */ }
    setTheme(next);
  };
  return (
    <button onClick={flip} className="btn-ghost !px-3" title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

// phone navigation, like an app: five tabs with Check in in the middle
function BottomTabs() {
  const tab = ({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-brand' : 'text-muted'}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[1000] flex items-end border-t border-line bg-paper/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Main">
      <NavLink to="/explore" className={tab}><Compass size={22} />Explore</NavLink>
      <NavLink to="/feed" className={tab}><Users size={22} />Friends</NavLink>
      <NavLink to="/check-in" className="-mt-5 flex flex-1 flex-col items-center gap-0.5 pb-2 text-[11px] font-semibold text-brand">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-on-brand shadow-[0_10px_30px_-8px_rgba(61,214,230,0.7)]"><QrCode size={26} /></span>Check in
      </NavLink>
      <NavLink to="/saved" className={tab}><Heart size={22} />Saved</NavLink>
      <NavLink to="/me" className={tab}><UserRound size={22} />Profile</NavLink>
    </nav>
  );
}

const ROLE_HOME = { visitor: '/explore', organizer: '/dashboard', hostel: '/dashboard' };
const ROLE_LABEL = { visitor: 'Visitor', organizer: 'Organizer', hostel: 'Hostel' };

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const link = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-surface hover:text-ink'}`;
  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="sticky top-0 z-[1000] border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/explore" className={link}>Explore</NavLink>
            {user?.role === 'visitor' && <NavLink to="/feed" className={link}>Friends</NavLink>}
            {user?.role === 'visitor' && <NavLink to="/saved" className={link}>Saved & trips</NavLink>}
            {user?.role === 'visitor' && <NavLink to="/pass" className={link}>1True Pass</NavLink>}
            {user?.role === 'visitor' && <NavLink to="/me" className={link}>Profile</NavLink>}
            {user && user.role !== 'visitor' && <NavLink to="/dashboard" className={link}>Dashboard</NavLink>}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {user?.role === 'visitor' && <NavLink to="/check-in" className="btn-primary hidden !py-2 lg:inline-flex"><QrCode size={16} /> Check in</NavLink>}
            {user ? (
              <>
                <button onClick={() => nav(ROLE_HOME[user.role])} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-surface cursor-pointer">
                  <Avatar name={user.name} color={user.avatarColor} size={30} />
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block max-w-40 truncate text-sm font-semibold">{user.name}</span>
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
      <main className={`flex-1 ${user?.role === 'visitor' ? 'pb-20 lg:pb-0' : ''}`}><Outlet /></main>
      {user?.role === 'visitor' && <BottomTabs />}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 1True. Prototype for the Lumora × AICA × AI Alliance IT Case Competition, supported by Samsung, Tashkent</span>
          <span>Map data © OpenStreetMap contributors</span>
        </div>
      </footer>
    </div>
  );
}
