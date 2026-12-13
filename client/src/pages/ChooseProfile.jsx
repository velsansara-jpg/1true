import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BedDouble, Tent, UserRound } from 'lucide-react';
import { api, useAuth } from '../lib/api';
import { ErrorBox } from '../components/ui';

const OPTIONS = [
  { role: 'visitor', title: 'Visitors', line: 'Find places you can trust and share what it’s like today.', Icon: UserRound, home: '/explore' },
  { role: 'organizer', title: 'Organizers', line: 'Resorts, parks and tours: stats, trust score and deals.', Icon: Tent, home: '/dashboard' },
  { role: 'hostel', title: 'Hostels', line: 'Hostels and guesthouses: guests, reviews and your kiosk QR.', Icon: BedDouble, home: '/dashboard' },
];

export default function ChooseProfile() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') || 'visitor');
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();

  useEffect(() => { api('/demo-accounts').then(setAccounts).catch((e) => setError(e.message)); }, []);
  const account = accounts.find((a) => a.role === role);

  async function next() {
    if (!account) return;
    setBusy(true); setError(null);
    try {
      await login(account.id);
      const nextUrl = params.get('next');
      nav(nextUrl && role === 'visitor' ? nextUrl : OPTIONS.find((o) => o.role === role).home);
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">Choose your profile</h1>
        <p className="mt-3 text-ink-soft">How will you use 1True?</p>
      </div>

      <div role="radiogroup" className="mt-10 grid grid-cols-3 gap-5">
        {OPTIONS.map(({ role: r, title, line, Icon }) => {
          const active = r === role;
          return (
            <button key={r} role="radio" aria-checked={active} onClick={() => setRole(r)}
              className={`card relative flex flex-col items-start p-6 text-left transition-all cursor-pointer ${active ? 'border-brand ring-4 ring-brand/10' : 'hover:border-[#35566e]'}`}>
              <span className={`absolute right-5 top-5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? 'border-brand' : 'border-[#35566e]'}`}>
                {active && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
              </span>
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${active ? 'bg-brand text-on-brand' : 'bg-brand-soft text-brand'}`}><Icon size={26} /></span>
              <span className="mt-5 text-xl font-bold">{title}</span>
              <span className="mt-1.5 text-sm text-ink-soft">{line}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <p className="text-sm text-muted">{account ? <>Demo: you’ll continue as <b className="text-ink">{account.name}</b></> : ' '}</p>
        <button onClick={next} disabled={!account || busy} className="btn-primary !px-8 !py-3 !text-base">Next <ArrowRight size={18} /></button>
      </div>
      <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
    </div>
  );
}
