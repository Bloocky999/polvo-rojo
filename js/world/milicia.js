// Reparto de la milicia de un plano (lista de puestos). Puro y determinista: lo usan el despliegue normal y el generador
// de trozos, que puede correr en otro hilo.
const KEEP = { recluta: 0.3, veterano: 0.45, elite: 1 };
// efectivos según la dificultad: cada célula conserva una parte (el jefe primero, al menos uno); en Élite, todas completas
export function thin(spawns, diff) {
  const keep = KEEP[diff] ?? 0.45; if (keep >= 1) return spawns; const cells = {}; for (const s of spawns) (cells[s.sq] = cells[s.sq] || []).push(s); const out = [];
  for (const k in cells) { const L = cells[k], n = Math.max(1, Math.round(L.length * keep)); const ord = L.filter((s) => s.role === 'leader').concat(L.filter((s) => s.role !== 'leader')); out.push(...ord.slice(0, n)); }
  return spawns.filter((s) => out.includes(s));
}
// los que se han quedado solos o en pareja se juntan con la célula más cercana (hasta cinco, todos a menos de 36 m): siguen en su puesto, pero
// se avisan y pelean como un grupo
function regroup(spawns) {
  const C = new Map(); for (const s of spawns) { if (!C.has(s.sq)) C.set(s.sq, []); C.get(s.sq).push(s); } const mid = (L) => [L.reduce((q, s) => q + s.x, 0) / L.length, L.reduce((q, s) => q + s.y, 0) / L.length], ok = (L) => !L.some((s) => s.st === 'patrol' || s.route);
  for (let pass = 0; pass < 3; pass++) for (const [k, L] of [...C].sort((a, b) => a[1].length - b[1].length || (a[0] < b[0] ? -1 : 1))) { if (!C.has(k) || L.length > 2 || !ok(L)) continue; const [x, y] = mid(L); let b = null; for (const [q, M] of C) { if (q === k || M.length + L.length > 5 || !ok(M)) continue; const [u, v] = mid(M), d = Math.hypot(u - x, v - y); if (M.every((p) => L.every((q2) => Math.hypot(p.x - q2.x, p.y - q2.y) < 36)) && d < 34 && (!b || d < b.d)) b = { d, q, M }; } if (!b) continue; for (const s of L) { s.sq = b.q; if (s.role === 'leader') delete s.role; b.M.push(s); } C.delete(k); }
}
// cada célula tiene un jefe (con radio): el indicado en el plano o el primer fusilero. Armas de apoyo: en las de 3, un fusilero lleva
// RPK; en las de 4 o más, PKM; en las de 5 o más, además, un RPG-7
// sanitario: en las de 3 o más, un fusilero de a pie que no tenga otra tarea
export function giveMedic(L, min = 3) {
  if (L.length < min || L.some((q) => q.role === 'medic')) return L; const ok = (q) => q.mount === undefined && !q.role && !q.extra && !q.mg && /^(akm|ak74|m4)$/.test(q.wpn), q = L.find((s) => ok(s) && !s.route) || L.slice().reverse().find(ok); if (q) q.role = 'medic'; return L;
}
export function arm(spawns) {
  regroup(spawns); const bySq = {}; for (const s of spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
  for (const k in bySq) { const L = bySq[k]; if (!L.some((s) => s.role === 'leader')) { const c = L.find((s) => s.mount === undefined && s.wpn !== 'pkm' && s.wpn !== 'svd'); if (c) c.role = 'leader'; } }
  for (const k in bySq) { const L = bySq[k].filter((s) => s.mount === undefined && !s.role && (s.wpn === 'akm' || s.wpn === 'ak74'));
    if (bySq[k].length >= 3 && L[0] && !bySq[k].some((s) => s.wpn === 'pkm' && s.mount === undefined)) { L[0].wpn = bySq[k].length >= 4 ? 'pkm' : 'rpk'; L[0].role = 'gunner'; }
    if (bySq[k].length >= 5 && L[1]) { L[1].role = 'rpg'; L[1].wpn = 'akm'; L[1].extra = 'rpg7'; } }
  for (const k in bySq) giveMedic(bySq[k]);
  return spawns;
}
