import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Home from './pages/Home.jsx';
import Course from './pages/Course.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Certificate from './pages/Certificate.jsx';

export default function App() {
  const { user, logout } = useAuth();
  return (
    <>
      <header>
        <div className="wrap">
          <Link to="/" className="logo">free<b>Courses</b></Link>
          {user ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <button className="btn ghost" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register" className="btn">Start free</Link>
            </>
          )}
        </div>
      </header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/course/:slug" element={<Course />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/certificate/:id" element={<Certificate />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}