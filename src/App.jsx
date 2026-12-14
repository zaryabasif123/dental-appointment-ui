import { useCallback, useEffect, useState } from 'react';
import { Home, Services, Login, Register } from './pages/Public.jsx';
import { PatientDashboard, BookAppointment, MyAppointments, Profile } from './pages/Patient.jsx';
import { DentistSchedule, DentistPatients } from './pages/Dentist.jsx';
import { AdminDashboard, ManageAppointments, ManageServices, ManageDentists } from './pages/Admin.jsx';
import { api } from './api.js';
import { useLiveUpdates } from './useLiveUpdates.js';

const ROUTES = {
  '/': [Home], '/services': [Services], '/login': [Login], '/register': [Register],
  '/patient': [PatientDashboard, 'patient'],
  '/patient/book': [BookAppointment, 'patient'],
  '/patient/appointments': [MyAppointments, 'patient'],
  '/patient/profile': [Profile, 'patient'],
  '/dentist': [DentistSchedule, 'dentist'],
  '/dentist/patients': [DentistPatients, 'dentist'],
  '/admin': [AdminDashboard, 'admin'],
  '/admin/appointments': [ManageAppointments, 'admin'],
  '/admin/services': [ManageServices, 'admin'],
  '/admin/dentists': [ManageDentists, 'admin'],
};

const MENUS = {
  guest: [['/', 'Home'], ['/services', 'Services'], ['/login', 'Log in'], ['/register', 'Register']],
  patient: [['/patient', 'Dashboard'], ['/patient/book', 'Book'], ['/patient/appointments', 'My appointments'], ['/patient/profile', 'Profile']],
  dentist: [['/dentist', 'Schedule'], ['/dentist/patients', 'Patients']],
  admin: [['/admin', 'Dashboard'], ['/admin/appointments', 'Appointments'], ['/admin/services', 'Services'], ['/admin/dentists', 'Dentists']],
};

const HOME = { patient: '/patient', dentist: '/dentist', admin: '/admin' };
const TABLE_PATHS = { appointments: '/appointments', services: '/services', users: '/users' };
const EMPTY_DB = { users: [], services: [], appointments: [], busy: [], updates: [] };

const readHash = () => window.location.hash.slice(1) || '/';

function Logo() {
  return (
    <a className="brand" href="#/">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M12 6C10 4 4.500 3.500 4.500 9c0 3 1.500 4 2 7s1 5 2.200 5c1.600 0 1.200-6 3.300-6s1.700 6 3.300 6c1.200 0 1.700-2 2.200-5s2-4 2-7c0-5.500-5.500-5-7.500-3z" />
        </svg>
      </span>
      Dental Studio
    </a>
  );
}

export default function App() {
  const [db, setDb] = useState(EMPTY_DB);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem('token')));
  const [online, setOnline] = useState(0);
  const [address, setAddress] = useState(readHash);

  useEffect(() => {
    const change = () => {
      setAddress(readHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);

  const go = (to) => { window.location.hash = to; };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    setDb(EMPTY_DB);
    window.location.hash = '/';
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/bootstrap');
      setDb((old) => ({ ...old, ...data }));
      setUser((current) => (current ? data.users.find((u) => u.id === current.id) || current : current));
    } catch (err) {
      if (err.status === 401) logout();
    }
  }, [logout]);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api.get('/auth/me')
      .then(setUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh, user?.id]);

  useLiveUpdates(Boolean(user), (message) => {
    if (message.type === 'presence') setOnline(message.payload.online);
    if (message.type === 'changed') refresh();
    if (message.type === 'update') {
      setDb((old) => ({ ...old, updates: [message.payload, ...old.updates].slice(0, 20) }));
    }
  });

  const startSession = (data) => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    go(HOME[data.user.role]);
  };

  const authenticate = async (path, body) => {
    try {
      startSession(await api.post(path, body));
      return '';
    } catch (err) {
      return err.message;
    }
  };

  const login = (email, password) => authenticate('/auth/login', { email, password });
  const register = (form) => authenticate('/auth/register', form);

  const save = async (table, item) => {
    try {
      const path = TABLE_PATHS[table];
      if (item.id) await api.put(`${path}/${item.id}`, item);
      else await api.post(path, item);
      await refresh();
      return '';
    } catch (err) {
      return err.message;
    }
  };

  const remove = async (table, id) => {
    try {
      await api.del(`${TABLE_PATHS[table]}/${id}`);
      await refresh();
      return '';
    } catch (err) {
      return err.message;
    }
  };

  const app = { db, user, save, remove, go, login, register };

  const [path, param] = address.split('?');
  const [screen, role] = ROUTES[path] || [Home];
  const Page = role && user?.role !== role ? Login : screen;

  if (checking) return <p className="wrap">Loading...</p>;

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <Logo />
          <nav aria-label="Main">
            {MENUS[user?.role || 'guest'].map(([to, label]) => (
              <a key={to} href={`#${to}`} className={to === '/register' ? 'nav-cta' : undefined}
                aria-current={path === to ? 'page' : undefined}>{label}</a>
            ))}
            {user && <span className="hint" role="status">{online} online</span>}
            {user && <button className="secondary" onClick={logout}>Log out</button>}
          </nav>
        </div>
      </header>

      <main className="wrap"><Page key={address} app={app} param={param} /></main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div>
            <Logo />
            <p>Simple online booking for your dental care.</p>
          </div>
          <div>
            <h2>Opening hours</h2>
            <p>Monday to Saturday<br />09:00 to 17:00</p>
          </div>
          <div>
            <h2>Explore</h2>
            <p><a href="#/services">Our services</a><br /><a href="#/login">Log in</a></p>
          </div>
        </div>
        <p className="wrap copyright">© {new Date().getFullYear()} Dental Studio</p>
      </footer>
    </>
  );
}