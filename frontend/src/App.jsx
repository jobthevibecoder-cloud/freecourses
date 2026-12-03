import { Link, Route, Routes } from 'react-router';
import { useLearner } from './learner.jsx';
import { avatar } from './fmt.js';
import Home from './pages/Home.jsx';
import ShelfPage from './pages/ShelfPage.jsx';
import Course from './pages/Course.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Settings from './pages/Settings.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import Certificate from './pages/Certificate.jsx';

export default function App() {
  const { me } = useLearner();
  return (
    <>
      <header className="desk-edge">
        <div className="wrap nav">
          <Link to="/" className="nameplate">freeCourses</Link>
          <Link to="/leaderboard" className="paper-tag">Ranks</Link>
          {me && (
            <>
              <Link to="/dashboard" className="mini-cal" aria-label={`Your desk. ${me.streak.current} day streak, level ${me.level.level}`}>
                <span aria-hidden="true">🔥</span><b>{me.streak.current}</b><small>Level {me.level.level}</small>
              </Link>
              <Link to="/settings" className="avatar" title="Your student card and settings" aria-label="Your student card and settings">
                {avatar(me.profile.username)}
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shelf/:slug" element={<ShelfPage />} />
          <Route path="/course/:slug" element={<Course />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/certificate/:id" element={<Certificate />} />
          <Route path="*" element={<p>That page is not on the shelves. <Link to="/" className="plain-link">Back to the desk</Link></p>} />
        </Routes>
      </main>
    </>
  );
}