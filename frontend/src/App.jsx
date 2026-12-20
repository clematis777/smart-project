import { useState } from 'react';
import { useAuth } from './contexts/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import Admin from './pages/Admin.jsx';
import BinArt from './components/BinArt.jsx';
import { IconHome, IconChart, IconGear } from './components/Icons.jsx';

const ICONS = { 'Tableau de bord': <IconHome />, 'Historique': <IconChart />, 'Administration': <IconGear /> };

export default function App() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState('Tableau de bord');
  if (!user) return <Login />;
  const pages = { 'Tableau de bord': Dashboard, 'Historique': History, ...(user.role === 'ADMIN' && { 'Administration': Admin }) };
  const Page = pages[page] || Dashboard;
  return (
    <div className="shell">
      <aside>
        <div className="brand"><BinArt level={35} size={30} /><span>Smart Waste</span></div>
        <nav>
          {Object.keys(pages).map(p =>
            <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{ICONS[p]}<span>{p}</span></button>)}
        </nav>
        <div className="me">
          <span className="avatar">{user.email[0].toUpperCase()}</span>
          <div className="who"><strong>{user.email}</strong><small>{user.role}</small></div>
          <button onClick={() => { setPage('Tableau de bord'); logout(); }}>Déconnexion</button>
        </div>
      </aside>
      <main>
        <h1 className="page-title">{page}</h1>
        <Page />
      </main>
    </div>
  );
}
