// Reparto de la milicia de un plano (lista de puestos). Puro y determinista: lo usan el despliegue normal y el generador
// de trozos, que puede correr en otro hilo.
const KEEP = { recluta: 0.3, veterano: 0.45, elite: 1 };
// efectivos según la dificultad: cada célula conserva una parte (el jefe primero, al menos uno); en Élite, todas completas
export function thin(spawns, diff) {
  const keep = KEEP[diff] ?? 0.45; if (keep >= 1) return spawns; const cells = {}; for (const s of spawns) (cells[s.sq] = cells[s.sq] || []).push(s); const out = [];
  for (const k in cells) { const L = cells[k], n = Math.max(1, Math.round(L.length * keep)); const ord = L.filter((s) => s.role === 'leader').concat(L.filter((s) => s.role !== 'leader')); out.push(...ord.slice(0, n)); }
  return spawns.filter((s) => out.includes(s));
}
// cada célula tiene un jefe (con radio): el indicado en el plano o el primer fusilero. Armas de apoyo: en las de 4 o más, un
// fusilero pasa a RPK; en las de 5 o más, otro lleva un RPG-7
export function arm(spawns) {
  const bySq = {}; for (const s of spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
  for (const k in bySq) { const L = bySq[k]; if (!L.some((s) => s.role === 'leader')) { const c = L.find((s) => s.mount === undefined && s.wpn !== 'pkm' && s.wpn !== 'svd'); if (c) c.role = 'leader'; } }
  for (const k in bySq) { const L = bySq[k].filter((s) => s.mount === undefined && !s.role && (s.wpn === 'akm' || s.wpn === 'ak74'));
    if (bySq[k].length >= 4 && L[0]) { L[0].wpn = 'rpk'; L[0].role = 'gunner'; }
    if (bySq[k].length >= 5 && L[1]) { L[1].role = 'rpg'; L[1].wpn = 'akm'; L[1].extra = 'rpg7'; } }
  return spawns;
}
