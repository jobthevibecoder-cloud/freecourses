import { Link, Route, Routes } from 'react-router';
import { UserButton } from '@neondatabase/auth-ui';
import { useAuth } from './auth.jsx';
import Home from './pages/Home.jsx';
import ShelfPage from './pages/ShelfPage.jsx';
import Course from './pages/Course.jsx';
import Auth from './pages/Auth.jsx';
import Account from './pages/Account.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Settings from './pages/Settings.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import Certificate from './pages/Certificate.jsx';

export default function App() {
  const { user, me } = useAuth();
  return (
    <>
      <header className="top">
        <div className="wrap nav">
          <Link to="/" className="logo">free<b>Courses</b></Link>
          <Link to="/leaderboard" className="navlink">🏆 Ranks</Link>
          {user ? (
            <>
              {me && <Link to="/dashboard" className="pill" title="Your streak and level">🔥 {me.streak.current} · Lv {me.level.level}</Link>}
              <UserButton size="icon" />
            </>
          ) : user === null ? (
            <>
              <Link to="/auth/sign-in" className="navlink">Log in</Link>
              <Link to="/auth/sign-up" className="btn">Start free</Link>
            </>
          ) : null}
        </div>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shelf/:slug" element={<ShelfPage />} />
          <Route path="/course/:slug" element={<Course />} />
          <Route path="/auth/:pathname" element={<Auth />} />
          <Route path="/account/:pathname" element={<Account />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/certificate/:id" element={<Certificate />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}