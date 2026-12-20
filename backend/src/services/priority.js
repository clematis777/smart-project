// score = 0,6 x niveau max + 0,4 x niveau moyen + 10 x nombre de poubelles pleines
function priority(bins, rouge) {
  const zones = {};
  for (const b of bins) (zones[b.zone] ||= []).push(b.level);
  return Object.entries(zones).map(([zone, levels]) => {
    const max = Math.max(...levels);
    const average = levels.reduce((a, b) => a + b, 0) / levels.length;
    const full = levels.filter(l => l >= rouge).length;
    return { zone: Number(zone), max, average: Math.round(average), full,
             score: Math.round(0.6 * max + 0.4 * average + 10 * full) };
  }).sort((a, b) => b.score - a.score || a.zone - b.zone)
    .map((z, i) => ({ rank: i + 1, ...z }));
}
module.exports = { priority };
