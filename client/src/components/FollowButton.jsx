import { useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import { api } from '../lib/api';

export default function FollowButton({ userId, initial, onChange, small }) {
  const [following, setFollowing] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle(e) {
    e.preventDefault(); e.stopPropagation();
    setBusy(true);
    try {
      await api(`/follow/${userId}`, { method: following ? 'DELETE' : 'POST' });
      setFollowing(!following); onChange?.(!following);
    } finally { setBusy(false); }
  }
  return (
    <button onClick={toggle} disabled={busy} className={`${following ? 'btn-ghost' : 'btn-primary'} ${small ? '!px-3 !py-1.5 !text-xs' : ''}`}>
      {following ? <><UserCheck size={14} /> Following</> : <><UserPlus size={14} /> Follow</>}
    </button>
  );
}
