const { G } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  const sig = (pg) => G(pg, () => { const g = window.__game, D = g.D; let h = 0; for (const p of D.props) h = (h * 31 + Math.round(p.x * 8) * 7 + Math.round(p.y * 8)) >>> 0; return { name: D.name, seed: D.seed, props: D.props.length, doors: D.doors.length, hash: h, ai: g.ai.length, actors: g.actors.map((a) => a.id).join(',').length }; });
  const a = await sig(A), b = await sig(B); console.log('A', JSON.stringify(a)); console.log('B', JSON.stringify(b)); console.log('MISMO MAPA:', JSON.stringify(a) === JSON.stringify(b));
  await require('./dmp1.js')(A, B, errs);
};
