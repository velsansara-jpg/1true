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
  const [name, setName] = useState('');
  const [city, setCity] = useState('Tashkent');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { login, signup } = useAuth();
  const nav = useNavigate();

  useEffect(() => { api('/demo-accounts').then(setAccounts).catch((e) => setError(e.message)); }, []);
  const demo = accounts.find((a) => a.role === role);
  const home = () => { const next = params.get('next'); nav(next && role === 'visitor' ? next : OPTIONS.find((o) => o.role === role).home); };

  async function go(e) {
    e?.preventDefault();
    setBusy(true); setError(null);
    try {
      if (role === 'visitor') await signup(name, city); else await login(demo.id);
      home();
    } catch (err) { setError(err.message); setBusy(false); }
  }
  async function tryDemo() {
    if (!demo) return;
    setBusy(true); setError(null);
    try { await login(demo.id); home(); } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Choose your profile</h1>
        <p className="mt-3 text-ink-soft">How will you use 1True?</p>
      </div>

      <div role="radiogroup" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {OPTIONS.map(({ role: r, title, line, Icon }) => {
          const active = r === role;
          return (
            <button key={r} role="radio" aria-checked={active} onClick={() => setRole(r)}
              className={`card relative flex items-start gap-4 p-5 text-left transition-all cursor-pointer sm:flex-col sm:p-6 ${active ? 'border-brand ring-4 ring-brand/15' : 'hover:border-[#35566e]'}`}>
              <span className={`absolute right-5 top-5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? 'border-brand' : 'border-[#35566e]'}`}>
                {active && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
              </span>
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${active ? 'bg-brand text-on-brand' : 'bg-brand-soft text-brand'}`}><Icon size={26} /></span>
              <span className="pr-8 sm:pr-0">
                <span className="block text-xl font-bold sm:mt-1">{title}</span>
                <span className="mt-1.5 block text-sm text-ink-soft">{line}</span>
              </span>
            </button>
          );
        })}
      </div>

      <form onSubmit={go} className="card mt-8 p-5 sm:p-6">
        {role === 'visitor' ? (
          <>
            <div className="font-semibold">Create your traveller profile</div>
            <p className="mt-1 text-sm text-muted">Your name is shown next to your verified reviews.</p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
              <input className="input" placeholder="Your name, e.g. Kamola A." value={name} onChange={(e) => setName(e.target.value)} />
              <input className="input" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </>
        ) : (
          <>
            <div className="font-semibold">{role === 'hostel' ? 'Hostel' : 'Organizer'} dashboard</div>
            <p className="mt-1 text-sm text-muted">In the demo you open a ready place account{demo ? `: ${demo.name}` : ''}. Connecting a new place needs the 1True team to set up the reception kiosk.</p>
          </>
        )}
        <div className="mt-5 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          {role === 'visitor' && demo ? (
            <button type="button" onClick={tryDemo} disabled={busy} className="text-sm font-medium text-brand cursor-pointer">or look around as the demo traveller ({demo.name})</button>
          ) : <span />}
          <button disabled={busy || (role === 'visitor' ? name.trim().length < 2 : !demo)} className="btn-primary !px-8 !py-3 !text-base">
            {role === 'visitor' ? 'Create my profile' : 'Open dashboard'} <ArrowRight size={18} />
          </button>
        </div>
        <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>
      </form>
    </div>
  );
}
