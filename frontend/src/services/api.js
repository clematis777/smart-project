const URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

export async function api(path, method = 'GET', body) {
  const token = sessionStorage.getItem('token');
  const res = await fetch(URL + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  }).catch(() => { throw new Error('Serveur injoignable'); });
  const data = res.status === 204 ? null : await res.json();
  if (res.status === 401 && token) {          // session expirée
    sessionStorage.removeItem('token');
    location.reload();
  }
  if (!res.ok) throw new Error(data?.error || 'Erreur');
  return data;
}
