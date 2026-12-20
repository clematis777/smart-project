export default function Table({ head, rows, empty = 'Aucune donnée' }) {
  if (!rows.length) return <p className="muted">{empty}</p>;
  return (
    <div className="scroll"><table>
      <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table></div>
  );
}
