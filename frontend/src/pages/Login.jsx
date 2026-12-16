import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const [error, setError] = useState('');
  const submit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    login(f.get('email'), f.get('password')).catch(err => setError(err.message));
  };
  return (
    <form className="card login" onSubmit={submit}>
      <h1>Smart Waste</h1>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" required /></label>
      <button className="primary">Se connecter</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
