import { useState } from 'react';
import { api } from '../services/api';
import { usePoll } from '../services/usePoll';
import Table from './Table.jsx';

// convertit le texte du formulaire vers le type attendu par l'API
const convert = (type, v) => type === 'number' ? Number(v)
  : type === 'zones' ? v.split(',').filter(x => x.trim()).map(Number) : v;

export default function Crud({ title, path, fields }) {
  const { data, load } = usePoll(path);
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState('');

  const run = p => p.then(() => { setError(''); setEdit(null); load(); return true; })
    .catch(e => { setError(e.message); return false; });

  const submit = e => {
    e.preventDefault();
    const form = e.target;
    const body = {};
    for (const f of fields) {
      const v = form.elements[f.name].value;
      if (edit && f.type === 'password' && !v) continue;
      body[f.name] = convert(f.type, v);
    }
    run(api(edit ? `${path}/${edit._id}` : path, edit ? 'PUT' : 'POST', body))
      .then(ok => ok && form.reset());
  };

  return (
    <section>
      <h2>{title}</h2>
      <form className="card filters" key={edit?._id || 'new'} onSubmit={submit}>
        {fields.map(f => (
          <label key={f.name}>{f.label}
            {f.options
              ? <select name={f.name} defaultValue={edit?.[f.name] ?? f.options[0]}>{f.options.map(o => <option key={o}>{o}</option>)}</select>
              : <input name={f.name} type={f.type === 'zones' ? 'text' : f.type || 'text'}
                  required={f.type !== 'zones' && !(edit && f.type === 'password')}
                  defaultValue={f.type === 'password' ? '' : String(edit?.[f.name] ?? '')} />}
          </label>
        ))}
        <button className="primary">{edit ? 'Enregistrer' : 'Ajouter'}</button>
        {edit && <button type="button" onClick={() => setEdit(null)}>Annuler</button>}
      </form>
      {error && <p className="error">{error}</p>}
      <Table head={[...fields.filter(f => f.type !== 'password').map(f => f.label), 'Actions']}
        rows={data.map(d => [
          ...fields.filter(f => f.type !== 'password').map(f => String(d[f.name] ?? '')),
          <>
            <button onClick={() => setEdit(d)}>Modifier</button>
            <button onClick={() => confirm('Supprimer ?') && run(api(`${path}/${d._id}`, 'DELETE'))}>Supprimer</button>
          </>
        ])} />
    </section>
  );
}
