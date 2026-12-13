import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './index.css';

try { document.documentElement.dataset.theme = localStorage.getItem('1true.theme') || 'dark'; } catch { document.documentElement.dataset.theme = 'dark'; }
import { AuthProvider, useAuth, STATIC } from './lib/api';

const Router = STATIC ? HashRouter : BrowserRouter;
import Layout from './components/Layout';
import Landing from './pages/Landing';
import ChooseProfile from './pages/ChooseProfile';
import Explore from './pages/Explore';
import Place from './pages/Place';
import CheckIn from './pages/CheckIn';
import Me from './pages/Me';
import Dashboard from './pages/Dashboard';
import Kiosk from './pages/Kiosk';
import Feed from './pages/Feed';
import UserProfile from './pages/UserProfile';
import Pass from './pages/Pass';
import Saved from './pages/Saved';
import Compare from './pages/Compare';

function NeedRole({ roles, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user || !roles.includes(user.role)) {
    const role = roles.includes('visitor') ? 'visitor' : 'organizer';
    return <Navigate to={`/choose?role=${role}&next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  }
  return children;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/kiosk/:slug" element={<Kiosk />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Landing />} />
            <Route path="/choose" element={<ChooseProfile />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/place/:slug" element={<Place />} />
            <Route path="/check-in" element={<NeedRole roles={['visitor']}><CheckIn /></NeedRole>} />
            <Route path="/me" element={<NeedRole roles={['visitor']}><Me /></NeedRole>} />
            <Route path="/feed" element={<NeedRole roles={['visitor']}><Feed /></NeedRole>} />
            <Route path="/saved" element={<NeedRole roles={['visitor']}><Saved /></NeedRole>} />
            <Route path="/compare" element={<NeedRole roles={['visitor']}><Compare /></NeedRole>} />
            <Route path="/pass" element={<NeedRole roles={['visitor']}><Pass /></NeedRole>} />
            <Route path="/u/:id" element={<UserProfile />} />
            <Route path="/dashboard" element={<NeedRole roles={['organizer', 'hostel']}><Dashboard /></NeedRole>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  </StrictMode>,
);
