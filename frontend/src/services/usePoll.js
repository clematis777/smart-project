import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// charge une route puis l'actualise toutes les 5 secondes
export function usePoll(path) {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(() => api(path)
    .then(d => { setData(d); setError(''); })
    .catch(e => setError(e.message)), [path]);
  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);
  return { data, error, load };
}
