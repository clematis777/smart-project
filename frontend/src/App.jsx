import { useState } from 'react';
import { useAuth } from './contexts/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState('Tableau de bord');
  if (!user) return <Login />;
  const pages = { 'Tableau de bord': Dashboard, 'Historique': History, ...(user.role === 'ADMIN' && { 'Administration': Admin }) };
  const Page = pages[page] || Dashboard;
  return (
    <>
      <header>
        <strong>Smart Waste</strong>
        <nav>{Object.keys(pages).map(p =>
          <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>)}</nav>
        <span>{user.email} ({user.role}) <button onClick={() => { setPage('Tableau de bord'); logout(); }}>Déconnexion</button></span>
      </header>
      <main><Page /></main>
    </>
  );
}
