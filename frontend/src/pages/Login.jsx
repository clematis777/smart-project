import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import BinArt from '../components/BinArt.jsx';

export default function Login() {
  const { login } = useAuth();
  const [error, setError] = useState('');
  const submit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    login(f.get('email'), f.get('password')).catch(err => setError(err.message));
  };
  return (
    <div className="login-page">
      <form className="card login" onSubmit={submit}>
        <BinArt level={45} size={110} />
        <h1>Smart Waste</h1>
        <p className="muted">Connecte-toi pour suivre les poubelles de la ville.</p>
        <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
        <label>Mot de passe<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="primary">Se connecter</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}
