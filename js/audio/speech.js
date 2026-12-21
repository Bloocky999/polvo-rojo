// Habla sintética en dos lenguas inventadas (sin palabras reales):
//  · «qaliri» (milicia): consonantes uvulares y faríngeas, vocales largas, r vibrante, consonantes geminadas,
//    artículo antepuesto a los nombres y acento en la penúltima pesada.
//  · «varan» (equipo Halcón): oclusivas aspiradas, grupos consonánticos (st, tr, kl…), vocales reducidas,
//    r aproximante, palabras cortas con acento inicial; por radio.
// Cada lengua tiene un léxico estable (el mismo «concepto» suena siempre igual) y frases por situación con
// variantes. La voz es un sintetizador de formantes en cascada (estilo Klatt) con fuente glotal de Rosenberg,
// ruido de fricación y aspiración, coarticulación por interpolación, entonación (declinación, acentos,
// final descendente/ascendente) y modos de esfuerzo: normal, grito, susurro y dolor.

export const VSR = 22050;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- aleatorio determinista
function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f.int = (a, b) => a + Math.floor(f() * (b - a + 1)); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; f.w = (o) => { let t = 0; for (const k in o) t += o[k]; let x = f() * t; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; }; return f; }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------------------------------------------------------------- fonemas
// vocales: formantes F1-F4 (Hz) de un adulto varón medio
const V = {
  a: [740, 1240, 2550, 3500], aa: [700, 1480, 2560, 3550], A: [700, 1050, 2500, 3400], e: [480, 1850, 2550, 3500], i: [290, 2250, 3000, 3700], ii: [280, 2300, 3050, 3700],
  o: [500, 880, 2450, 3400], u: [330, 860, 2300, 3300], uu: [310, 800, 2250, 3300], '@': [520, 1450, 2500, 3500], I: [410, 1950, 2550, 3600], U: [440, 1050, 2350, 3350],
  E: [600, 1750, 2500, 3500], ae: [660, 1720, 2420, 3450], O: [580, 900, 2450, 3400], V: [620, 1220, 2500, 3450],
};
const DIPH = { ai: ['a', 'i'], ei: ['e', 'I'], ou: ['o', 'U'], au: ['a', 'U'] };
// consonantes: tipo, sonoridad, banda de ruido [centro, Q, ganancia] o formantes (sonantes), locus F2
const C = {
  p: { t: 'stop', b: [900, 0.7, 0.5], loc: 800 }, b: { t: 'stop', v: 1, b: [900, 0.7, 0.35], loc: 800 },
  t: { t: 'stop', b: [4200, 0.8, 0.7], loc: 1800 }, d: { t: 'stop', v: 1, b: [3800, 0.8, 0.45], loc: 1700 },
  k: { t: 'stop', b: [2200, 1.4, 0.7], loc: 1700 }, g: { t: 'stop', v: 1, b: [2000, 1.4, 0.45], loc: 1600 },
  q: { t: 'stop', b: [1150, 1.6, 0.85], loc: 1000, low: 1 }, "'": { t: 'glot' },
  f: { t: 'fric', n: [6500, 0.6, 0.18] }, v: { t: 'fric', v: 1, n: [6000, 0.6, 0.12] }, T: { t: 'fric', n: [7000, 0.5, 0.12] },
  s: { t: 'fric', n: [5600, 1.4, 0.55] }, z: { t: 'fric', v: 1, n: [5200, 1.4, 0.35] }, S: { t: 'fric', n: [2900, 1.5, 0.55] }, Z: { t: 'fric', v: 1, n: [2700, 1.5, 0.35] },
  x: { t: 'fric', n: [1350, 1.8, 0.5], rasp: 1, loc: 1100, low: 1 }, H: { t: 'fric', n: [1150, 1.1, 0.4], asp: 0.6, loc: 1000, low: 1 }, h: { t: 'asp' },
  9: { t: 'son', f: [720, 1150, 2450, 3400], amp: 0.75, creak: 1 }, // faríngea sonora
  m: { t: 'son', f: [260, 1100, 2300, 3300], amp: 0.32, nas: 1 }, n: { t: 'son', f: [260, 1650, 2550, 3400], amp: 0.32, nas: 1 }, N: { t: 'son', f: [260, 1900, 2600, 3400], amp: 0.3, nas: 1 },
  l: { t: 'son', f: [360, 1300, 2750, 3500], amp: 0.6 }, L: { t: 'son', f: [420, 920, 2600, 3400], amp: 0.55 },
  r: { t: 'son', f: [450, 1300, 2300, 3400], amp: 0.55, trill: 1 }, R: { t: 'son', f: [420, 1150, 1650, 3200], amp: 0.6 }, // vibrante / aproximante
  w: { t: 'son', f: [300, 700, 2200, 3300], amp: 0.55 }, y: { t: 'son', f: [280, 2200, 2950, 3600], amp: 0.55 },
  j: { t: 'affr', v: 1, b: [3200, 1, 0.4], n: [2700, 1.5, 0.35], loc: 1900 }, c: { t: 'affr', b: [3600, 1, 0.6], n: [2900, 1.5, 0.5], loc: 1900 },
};
const isV = (p) => V[p] || DIPH[p];

// ---------------------------------------------------------------- lenguas
const LANG = {
  qaliri: {
    onset: { q: 7, x: 6, H: 5, 9: 4, "'": 3, h: 3, k: 4, t: 5, d: 5, b: 5, s: 5, S: 4, z: 3, m: 5, n: 5, l: 5, r: 6, j: 3, f: 3, w: 3, y: 3 },
    nuc: { a: 10, aa: 6, i: 6, ii: 3, u: 5, uu: 3, A: 3, ai: 1 },
    coda: { n: 4, m: 3, l: 3, r: 4, s: 2, H: 2, q: 2, x: 2, t: 2, d: 2, b: 1, "'": 1, S: 1 },
    codaP: 0.45, gem: 0.16, syl: [0, 2, 5, 3], art: 'ar', artP: 0.5, stress: 'penult', rate: 1.0,
  },
  varan: {
    onset: { p: 4, t: 6, k: 5, b: 3, d: 4, g: 3, s: 5, f: 3, v: 2, T: 2, h: 3, m: 4, n: 4, l: 4, R: 4, w: 3, y: 1, S: 2, c: 1, st: 3, tR: 3, kl: 2, bR: 2, pl: 1, sk: 2, dR: 2, gR: 1 },
    nuc: { ae: 5, I: 6, E: 5, V: 4, O: 4, U: 2, i: 3, u: 2, ei: 2, ou: 2, '@': 2 },
    coda: { t: 5, k: 4, p: 2, n: 5, N: 3, s: 4, ts: 2, nd: 2, st: 2, l: 3, R: 3, ks: 2, m: 2, d: 2, ft: 1, nt: 2 },
    codaP: 0.7, gem: 0, syl: [0, 6, 4, 1], art: null, stress: 'first', rate: 1.12, aspirate: 1,
  },
};
// palabra inventada para un concepto: siempre la misma en una lengua
const LEX = new Map();
export function word(lang, tok) {
  const key = lang + ':' + tok; if (LEX.has(key)) return LEX.get(key);
  const L = LANG[lang], r = rng(hash(key) * 2654435761); const nS = 1 + Number(r.w({ 0: L.syl[1], 1: L.syl[2], 2: L.syl[3] }));
  const ph = []; let stressIdx = 0;
  const split = (s) => (s.length > 1 && !V[s] && !DIPH[s] ? s.split('') : [s]);
  for (let k = 0; k < nS; k++) {
    const syl = []; if (k > 0 || r() < 0.85) syl.push(...split(r.w(L.onset))); else if (lang === 'qaliri') syl.push("'"); syl.push(r.w(L.nuc));
    if (r() < L.codaP * (k === nS - 1 ? 1.2 : 0.6)) syl.push(...split(r.w(L.coda)));
    // geminada entre vocales (qaliri)
    if (k < nS - 1 && L.gem && r() < L.gem && !isV(syl[syl.length - 1])) syl.push(':');
    ph.push({ syl, heavy: syl.some((p) => p === 'aa' || p === 'ii' || p === 'uu') || !isV(syl[syl.length - 1]) });
  }
  if (L.stress === 'first') stressIdx = 0; else { stressIdx = nS >= 2 && (ph[nS - 2].heavy || nS === 2) ? nS - 2 : nS - 1; if (nS >= 3 && !ph[nS - 2].heavy) stressIdx = nS - 3; }
  const w = { syl: ph.map((s) => s.syl), stress: stressIdx };
  // si por azar sale una palabra real corriente (español/inglés), se genera otra
  const plain = w.syl.flat().join('').toLowerCase().replace(/[^a-z]/g, '');
  if ((REAL.has(plain) || plain.length < 3) && tok.length < 40) { const alt = word(lang, tok + '~'); LEX.set(key, alt); return alt; }
  LEX.set(key, w); return w;
}
const REAL = new Set('plus tin tan ten set sets get gets bit but got sit pin den bus fin con sin son sol mal mar par pan van dos tres mas las los les sus sun run gun man men dog cat hit kit kill lol bin bad bed big bob dad did dim dot fan fat fit for fun gas god hat him his hot let lit lot mad mat mud net not nut pat pet pit pot put rat red rib rid rod rot rub sad sat tab tag tap tip top tub vet wet win yes no si ya la le lo el al en un una uno por que pero casa vida mano agua luz paz mes dia ama amo tu te me mi se su ti'.split(' '));
// artículo antepuesto (qaliri) a los conceptos marcados como nombre con «*»
function art(lang) { const L = LANG[lang]; return L.art ? { syl: [L.art.split('')], stress: -1, clitic: 1 } : null; }

// ---------------------------------------------------------------- frases por situación
// tokens en mayúsculas = conceptos (se traducen a palabras inventadas); * = nombre con artículo;
// «,» pausa breve, «.» pausa, «!» final gritado, «?» final interrogativo, #RISA, #EH: vocalizaciones
// modo: n normal, s grito, w susurro, p dolor, r radio
export const LINES = {
  qaliri: {
    spot: ['s', ['*ENEMY', 'THERE', '!'], ['LOOK', ',', '*SOLDIERS', '!'], ['THEY', 'COME', ',', 'THEY', 'COME', '!'], ['*ENEMY', ',', '*ENEMY', 'STREET', '!'], ['UP', 'UP', ',', '*AMERICANS', '!']],
    suspicious: ['n', ['WHO', 'THERE', '?'], ['WAIT', ',', 'YOU', 'HEAR', '?'], ['SOUND', 'THERE', ',', 'LOOK', '.'], ['#EH', ',', 'WHAT', 'THAT', '?']],
    alarm: ['s', ['SHOOTING', ',', '*EAST', '!'], ['YOU', 'HEAR', '?', 'GET', '*GUNS', '!'], ['ATTACK', ',', 'MOVE', '!']],
    underfire: ['s', ['THEY', 'SHOOT', 'US', '!'], ['DOWN', ',', 'DOWN', '!'], ['WHERE', 'FROM', '?', 'WHERE', '!'], ['*SNIPER', '!']],
    attack: ['s', ['KILL', 'THEM', '!'], ['FIRE', ',', 'FIRE', '!'], ['BROTHERS', ',', 'ATTACK', '!'], ['NOW', 'FIRE', '!']],
    reload: ['s', ['*MAGAZINE', '!'], ['COVER', 'ME', ',', 'EMPTY', '!'], ['EMPTY', '!']],
    grenade_out: ['s', ['*GRENADE', '!'], ['TAKE', 'THIS', '!'], ['*BOMB', ',', 'THROW', '!']],
    grenade_in: ['s', ['*GRENADE', ',', 'RUN', '!'], ['DOWN', ',', '*BOMB', '!'], ['RUN', 'RUN', '!']],
    downed: ['p', ['HELP', 'ME', '!'], ['BROTHER', ',', 'I', 'HIT', '!'], ['MY', '*LEG', ',', 'HELP', '!'], ['#EH', ',', 'HELP', ',', 'BROTHER', '!']],
    man_down: ['s', ['*BROTHER', 'DOWN', '!'], ['THEY', 'KILL', 'HIM', '!'], ['NO', ',', 'NO', '!']],
    retreat: ['s', ['BACK', ',', 'BACK', '!'], ['GO', 'BACK', 'NOW', '!'], ['LEAVE', ',', 'TO', '*HOUSE', '!']],
    flee: ['s', ['RUN', '!', 'RUN', '!'], ['I', 'NOT', 'STAY', '!'], ['#EH', ',', 'NO', 'NO', '!']],
    move: ['n', ['GO', 'THERE', '.'], ['MOVE', ',', 'MOVE', '!'], ['TO', '*WALL', '!']],
    flank: ['s', ['GO', '*SIDE', '!'], ['AROUND', ',', 'BEHIND', 'THEM', '!'], ['YOU', ',', 'WITH', 'ME', '!']],
    cover: ['s', ['COVER', 'ME', '!'], ['I', 'MOVE', ',', 'COVER', '!'], ['FIRE', 'THERE', '!']],
    mount: ['s', ['TAKE', '*MACHINE', '!'], ['I', 'ON', '*GUN', '!'], ['*MACHINE', ',', 'NOW', '!']],
    rescue: ['s', ['I', 'COME', ',', 'BROTHER', '!'], ['HOLD', ',', 'I', 'COME', '!'], ['COVER', ',', 'I', 'TAKE', 'HIM', '!']],
    command: ['s', ['YOU', ',', 'THERE', '!'], ['HOLD', '*LINE', '!'], ['WATCH', '*STREET', '!'], ['NOBODY', 'RUN', '!']],
    ambush_go: ['s', ['NOW', '!'], ['NOW', ',', 'FIRE', '!'], ['GOD', 'WITH', 'US', ',', 'NOW', '!']],
    ambush_wait: ['w', ['WAIT', '.'], ['QUIET', ',', 'WAIT', '.'], ['NOT', 'YET', '.']],
    found_body: ['n', ['*BROTHER', '?', 'NO', '.'], ['HE', 'DEAD', ',', 'HERE', '!'], ['LOOK', ',', 'BLOOD', '.']],
    search: ['n', ['WHERE', 'THEY', '?'], ['LOOK', 'THERE', '.'], ['CAREFUL', ',', 'SLOW', '.']],
    taunt: ['s', ['I', 'GOT', 'HIM', '!', '#RISA'], ['DEAD', '!', 'DEAD', '!'], ['COME', ',', '*DOG', '!']],
    radio: ['r', ['*BASE', ',', '*BASE', ',', 'ENEMY', 'IN', '*STREET', '.', 'SEND', '*MEN', '.'], ['HERE', '*FALCON', ',', 'WE', 'NEED', '*MEN', ',', 'NOW', '.'], ['*BASE', ',', 'YOU', 'HEAR', '?', 'ENEMY', 'COME', '.']],
    radio_idle: ['r', ['*BASE', ',', 'ALL', 'QUIET', '.'], ['HERE', '*POST', ',', 'NOTHING', '.', 'OVER', '.'], ['YES', ',', 'YES', '.', 'WE', 'WATCH', '.']],
    chat: ['n', ['YOU', 'SEE', '*MATCH', '?'], ['MY', '*BROTHER', 'SAY', ',', 'TOMORROW', '*BREAD', '.'], ['#EH', ',', 'NO', ',', 'NO', '.', 'YOU', 'WRONG', '#RISA'], ['WHEN', '*FOOD', 'COME', '?'], ['THIS', '*TEA', ',', 'COLD', 'AGAIN', '.'], ['MY', '*MOTHER', 'CALL', ',', 'SAY', 'COME', '*HOME', '.'], ['YES', '.', 'YES', ',', 'I', 'KNOW', '.'], ['HA', ',', 'YOU', 'CRAZY', '#RISA'], ['WHO', 'HAVE', '*CIGARETTE', '?'], ['TOO', 'HOT', 'TODAY', ',', 'TOO', 'HOT', '.']],
    pain: ['p', ['#AY'], ['#AGH'], ['#AAH'], ['#UGH']],
    death: ['p', ['#GASP'], ['#AGH2'], ['#CHOKE']],
    rpg_out: ['s', ['*ROCKET', '!'], ['BACK', ',', '*ROCKET', '!'], ['CLEAR', 'BEHIND', ',', 'FIRE', '!']],
  },
  varan: {
    ready: ['n', ['FALCON', 'READY', '.'], ['TEAM', 'SET', ',', 'ON', 'YOU', '.']],
    ack_follow: ['n', ['COPY', ',', 'ON', 'YOU', '.'], ['ROGER', ',', 'FOLLOWING', '.'], ['MOVING', 'WITH', 'YOU', '.']],
    ack_hold: ['n', ['HOLDING', '.'], ['COPY', ',', 'HOLD', 'HERE', '.'], ['ROGER', ',', 'STAYING', '.']],
    ack_move: ['n', ['MOVING', '.'], ['COPY', ',', 'ON', 'THE', 'WAY', '.'], ['ROGER', ',', 'MOVING', 'UP', '.']],
    ack_suppress: ['s', ['SUPPRESSING', '!'], ['LAYING', 'FIRE', '!'], ['COPY', ',', 'FIRE', 'ON', 'IT', '!']],
    ack_regroup: ['n', ['REGROUPING', '.'], ['COMING', 'TO', 'YOU', '.']],
    roe_free: ['n', ['WEAPONS', 'FREE', '.'], ['COPY', ',', 'FREE', '.']],
    roe_hold: ['n', ['HOLDING', 'FIRE', '.'], ['COPY', ',', 'WEAPONS', 'TIGHT', '.']],
    contact: ['s', ['CONTACT', '!'], ['CONTACT', ',', 'FRONT', '!'], ['TANGO', ',', 'THERE', '!'], ['CONTACT', ',', 'CONTACT', '!']],
    grenade_in: ['s', ['GRENADE', '!'], ['FRAG', ',', 'DOWN', '!'], ['GRENADE', ',', 'MOVE', '!']],
    grenade_out: ['s', ['FRAG', 'OUT', '!'], ['THROWING', '!']],
    rpg_in: ['s', ['RPG', '!'], ['RPG', ',', 'GET', 'DOWN', '!'], ['ROCKET', ',', 'TAKE', 'COVER', '!']],
    gl_out: ['s', ['FORTY', 'OUT', '!'], ['ROUND', 'OUT', '!']],
    reload: ['s', ['RELOADING', '!'], ['CHANGING', ',', 'COVER', '!'], ['MAG', '!']],
    hit: ['p', ['I', 'AM', 'HIT', '!'], ['#AGH', ',', 'HIT', '!'], ['DAMN', ',', 'HIT', '!']],
    plate: ['s', ['PLATE', 'HIT', ',', 'GOOD', '!'], ['TOOK', 'ONE', ',', 'OKAY', '!']],
    downed: ['p', ['MEDIC', '!'], ['I', 'AM', 'DOWN', ',', 'MEDIC', '!'], ['NEED', 'HELP', '!']],
    man_down: ['s', ['MAN', 'DOWN', '!'], ['WE', 'LOST', 'ONE', '!'], ['FALCON', 'DOWN', '!']],
    medic_go: ['n', ['MOVING', 'TO', 'HIM', '.'], ['ON', 'MY', 'WAY', ',', 'HOLD', '.']],
    medic_still: ['n', ['STAY', 'STILL', '.'], ['HOLD', 'ON', ',', 'TREATING', '.']],
    treated: ['n', ['DONE', '.'], ['PATCHED', ',', 'GOOD', 'TO', 'GO', '.'], ['BLEED', 'STOPPED', '.']],
    revived: ['n', ['UP', ',', 'YOU', 'ARE', 'GOOD', '.'], ['ON', 'YOUR', 'FEET', '.']],
    up: ['n', ['I', 'AM', 'UP', '.'], ['GOOD', 'TO', 'GO', '.']],
    self_treat: ['n', ['TREATING', ',', 'COVER', 'ME', '.'], ['PATCHING', 'UP', '.']],
    target_down: ['n', ['TANGO', 'DOWN', '.'], ['GOT', 'HIM', '.'], ['ONE', 'DOWN', '.']],
    jam: ['s', ['JAMMED', '!'], ['MALFUNCTION', ',', 'COVER', '!']],
    order_mark: ['s', ['THERE', '!'], ['TANGO', ',', 'MARKED', '!'], ['LOOK', 'THERE', '!']],
    ack_mark: ['n', ['EYES', 'ON', '.'], ['SEEN', '.'], ['COPY', ',', 'MARKED', '.']],
    order_follow: ['n', ['ON', 'ME', '.'], ['FOLLOW', 'ME', '.']],
    order_hold: ['n', ['HOLD', 'HERE', '.'], ['HOLD', 'POSITION', '.']],
    order_move: ['n', ['MOVE', 'THERE', '.'], ['GO', ',', 'THAT', 'POSITION', '.']],
    order_suppress: ['s', ['SUPPRESS', 'THAT', '!'], ['FIRE', 'ON', 'THAT', '!']],
    order_regroup: ['n', ['REGROUP', 'ON', 'ME', '.'], ['ON', 'ME', ',', 'NOW', '.']],
    order_roe_free: ['n', ['WEAPONS', 'FREE', '.']],
    order_roe_hold: ['n', ['HOLD', 'FIRE', '.']],
    pain: ['p', ['#AGH'], ['#UGH'], ['#AY']],
    death: ['p', ['#GASP'], ['#AGH2']],
  },
};

// ---------------------------------------------------------------- de frase a segmentos fonéticos
// segmento: { p: fonema, d: duración s, st: acentuada, w: índice de palabra, end: final de palabra, gem }
function tokens2segs(lang, toks, rate) {
  const L = LANG[lang], segs = []; let wi = 0;
  const VOC = {
    '#AY': [['a', 0.38], ['i', 0.2]], '#AGH': [["'", 0.03], ['a', 0.3], ['x', 0.12]], '#AAH': [['a', 0.7], ['h', 0.15]], '#UGH': [['@', 0.18], ['U', 0.25], ['h', 0.1]],
    '#GASP': [['h', 0.12], ['a', 0.14], ["'", 0.05], ['@', 0.2], ['h', 0.2]], '#AGH2': [['a', 0.25], ['x', 0.18], ['@', 0.3]], '#CHOKE': [['@', 0.1], ["'", 0.06], ['@', 0.1], ["'", 0.06], ['a', 0.35], ['h', 0.2]],
    '#RISA': [['h', 0.07], ['a', 0.09], ['h', 0.06], ['a', 0.08], ['h', 0.06], ['a', 0.08], ['h', 0.08], ['a', 0.1]], '#EH': [['E', 0.28]],
  };
  for (const tk of toks) {
    if (tk === ',' || tk === '.' || tk === '!' || tk === '?') { segs.push({ p: '_', d: tk === ',' ? 0.12 : tk === '.' ? 0.22 : 0.08, punct: tk }); continue; }
    if (tk[0] === '#') { for (const [p, d] of VOC[tk]) segs.push({ p, d: d / rate, st: p === 'a' || p === 'E', w: wi, voc: tk }); wi++; continue; }
    const noun = tk[0] === '*', W = word(lang, noun ? tk.slice(1) : tk);
    if (noun && L.art) { const a = art(lang); for (const p of a.syl[0]) segs.push({ p, w: wi, clitic: 1 }); }
    W.syl.forEach((syl, si) => { for (const p of syl) { if (p === ':') { const last = segs[segs.length - 1]; if (last) last.gem = 1; continue; } segs.push({ p, st: si === W.stress, w: wi }); } });
    segs[segs.length - 1].end = 1; wi++;
  }
  // duraciones (si no vienen de una vocalización)
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]; if (s.d) continue; const p = s.p, c = C[p];
    if (isV(p)) s.d = (p.length === 2 && V[p] ? 0.15 : DIPH[p] ? 0.16 : 0.085) * (s.st ? 1.35 : 0.9) * (s.end || segs[i + 1]?.end ? 1.25 : 1);
    else if (c.t === 'stop') s.d = 0.065; else if (c.t === 'affr') s.d = 0.1; else if (c.t === 'fric') s.d = 0.09; else if (c.t === 'glot') s.d = 0.055; else if (c.t === 'asp') s.d = 0.06; else s.d = 0.065;
    if (s.gem) s.d *= 1.9; s.d /= rate * L.rate;
  }
  return segs;
}

// ---------------------------------------------------------------- sintetizador
// resonador de Klatt (ganancia unidad en continua)
class Res { constructor() { this.y1 = 0; this.y2 = 0; this.a = 1; this.b = 0; this.c = 0; } set(f, bw, sr) { const T = 1 / sr; this.c = -Math.exp(-TAU * bw * T); this.b = 2 * Math.exp(-Math.PI * bw * T) * Math.cos(TAU * f * T); this.a = 1 - this.b - this.c; } p(x) { const y = this.a * x + this.b * this.y1 + this.c * this.y2; this.y2 = this.y1; this.y1 = y; return y; } }
class BQ { constructor(type, f, q, sr) { const w = TAU * f / sr, al = Math.sin(w) / (2 * q), cw = Math.cos(w); let b0, b1, b2; if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; } else { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; } const a0 = 1 + al; this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * cw) / a0; this.a2 = (1 - al) / a0; this.x1 = this.x2 = this.y1 = this.y2 = 0; } p(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }

// voz del hablante: tono base, longitud del tracto (escala de formantes), velocidad, soplo, aspereza
export function speaker(lang, id) {
  const r = rng(hash(lang + '#' + id) + 99);
  if (lang === 'qaliri') return { f0: 98 + r() * 52, vtl: 0.93 + r() * 0.14, rate: 0.92 + r() * 0.2, breath: 0.08 + r() * 0.25, rough: 0.2 + r() * 0.6, nasal: r() * 0.3 };
  return { f0: 92 + r() * 40, vtl: 0.94 + r() * 0.1, rate: 1.0 + r() * 0.15, breath: 0.05 + r() * 0.15, rough: 0.1 + r() * 0.3, nasal: 0 };
}

export function synth(lang, toks, mode, spk, seed = 1) {
  const sr = VSR, rnd = rng(seed * 7919 + 13), shout = mode === 's', whisper = mode === 'w', pain = mode === 'p';
  const rate = spk.rate * (shout ? 1.08 : whisper ? 0.92 : 1);
  const segs = tokens2segs(lang, toks, rate);
  let T = 0.04; for (const s of segs) { s.t0 = T; T += s.d; s.t1 = T; } const total = T + 0.12, n = Math.ceil(total * sr);
  const out = new Float32Array(n), K = spk.vtl * (shout ? 1.03 : 1);
  // ---- curvas de control por bloques de 32 muestras
  const BL = 32, nb = Math.ceil(n / BL) + 1;
  const F = [0, 1, 2, 3].map(() => new Float32Array(nb)), AV = new Float32Array(nb), AH = new Float32Array(nb), P0 = new Float32Array(nb), TR = new Float32Array(nb);
  // fotogramas clave de formantes: vocales y sonantes fijan objetivos; las obstruyentes tiran hacia su locus
  const keys = [];
  const vf = (p) => (V[p] ? V[p] : V[DIPH[p][0]]);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], p = s.p; if (p === '_') continue;
    if (DIPH[p]) { const [a, b] = DIPH[p]; keys.push([s.t0 + s.d * 0.2, V[a]]); keys.push([s.t1 - s.d * 0.15, V[b]]); continue; }
    if (V[p]) { let f = V[p]; const prev = segs[i - 1], nx = segs[i + 1]; if ((prev && C[prev.p]?.low) || (nx && C[nx.p]?.low)) f = [f[0] * 1.08, f[1] * 0.86, f[2], f[3]]; keys.push([s.t0 + s.d * 0.25, f]); keys.push([s.t1 - s.d * 0.25, f]); continue; }
    const c = C[p]; if (c.f) { keys.push([(s.t0 + s.t1) / 2, c.f]); continue; }
    if (c.loc) { const nb2 = segs.slice(i + 1).find((q) => isV(q.p)) || segs.slice(0, i).reverse().find((q) => isV(q.p)); const fv = nb2 ? vf(nb2.p) : V['@']; keys.push([(s.t0 + s.t1) / 2, [fv[0] * 0.6, c.loc * 0.6 + fv[1] * 0.4, fv[2], fv[3]]]); }
  }
  if (!keys.length) keys.push([0, V['@']]);
  keys.sort((a, b) => a[0] - b[0]);
  // envolventes de sonoridad y aspiración por segmento (con rampas)
  const ramp = 0.012;
  const envAt = (t) => { let av = 0, ah = 0, tr = 0; for (const s of segs) { if (t < s.t0 - ramp || t > s.t1 + ramp) continue; const w = Math.min(1, (t - s.t0 + ramp) / (2 * ramp), (s.t1 + ramp - t) / (2 * ramp)); if (w <= 0) continue; const p = s.p; let v = 0, h = 0;
      if (isV(p)) v = s.st ? 1 : 0.72; else if (p !== '_') { const c = C[p]; if (c.t === 'son') { v = c.amp; if (c.trill) tr = Math.max(tr, w); } else if (c.t === 'stop') { v = c.v ? 0.12 : 0; } else if (c.t === 'fric' || c.t === 'affr') { v = c.v ? 0.35 : 0; h = c.asp || 0; } else if (c.t === 'asp') h = 0.9; else if (c.t === 'glot') v = 0; }
      av = Math.max(av, v * w); ah = Math.max(ah, h * w); } return [av, ah, tr]; };
  // tono: declinación, acentos de palabra, contorno final
  const stressT = segs.filter((s) => s.st && isV(s.p)).map((s) => (s.t0 + s.t1) / 2);
  const lastPunct = [...segs].reverse().find((s) => s.punct)?.punct || '.';
  const f0b = spk.f0 * (shout ? 1.5 : pain ? 1.35 : 1) * (whisper ? 1 : 1);
  let ki = 0;
  for (let b = 0; b < nb; b++) {
    const t = (b * BL) / sr; while (ki < keys.length - 2 && keys[ki + 1][0] < t) ki++;
    const k0 = keys[ki], k1 = keys[Math.min(keys.length - 1, ki + 1)], u = k1[0] > k0[0] ? Math.min(1, Math.max(0, (t - k0[0]) / (k1[0] - k0[0]))) : 0, su = u * u * (3 - 2 * u);
    for (let f = 0; f < 4; f++) F[f][b] = (k0[1][f] + (k1[1][f] - k0[1][f]) * su) * K * (shout && f === 0 ? 1.12 : 1);
    const [av, ah, tr] = envAt(t); AV[b] = av; AH[b] = ah; TR[b] = tr;
    let acc = 0; for (const st of stressT) { const d = (t - st) / 0.09; acc += Math.exp(-d * d) * (shout ? 0.22 : 0.13); }
    const dec = 1 - 0.14 * (t / total), tail = Math.max(0, (t - (total - 0.38)) / 0.3);
    const fin = lastPunct === '?' ? 1 + 0.3 * tail * tail : lastPunct === '!' ? 1 - 0.1 * tail : 1 - 0.2 * tail;
    P0[b] = f0b * dec * (1 + acc) * fin * (pain ? 1 + 0.25 * Math.sin(t * 9) * Math.exp(-t * 1.5) : 1);
  }
  // ---- fuente glotal + cascada de formantes
  const R = [new Res(), new Res(), new Res(), new Res(), new Res()], BW = shout ? [70, 90, 140, 220] : [85, 100, 150, 220];
  R[4].set(4300 * K, 300, sr);
  const Tp = shout ? 0.32 : pain ? 0.36 : 0.42, Tn = shout ? 0.09 : 0.16, tilt = shout ? 0.42 : whisper ? 0.5 : pain ? 0.5 : 0.6;
  let ph = 0, gPrev = 0, lp = 0, jit = 0, sh = 0, nasLp = 0;
  for (let i = 0; i < n; i++) {
    const b = (i / BL) | 0, fr = (i % BL) / BL;
    if (i % BL === 0) for (let f = 0; f < 4; f++) R[f].set(F[f][b], BW[f] * (1 + (AH[b] > 0.3 ? 0.6 : 0)), sr);
    const av = AV[b] + (AV[b + 1] - AV[b]) * fr, ah = AH[b] + (AH[b + 1] - AH[b]) * fr, tr = TR[b];
    jit += ((rnd() - 0.5) * 0.02 - jit * 0.02) * (1 + spk.rough); sh += ((rnd() - 0.5) * 0.04 - sh * 0.05);
    let f0 = (P0[b] + (P0[b + 1] - P0[b]) * fr) * (1 + jit * 0.4);
    ph += f0 / sr; if (ph >= 1) ph -= 1;
    const g = ph < Tp ? 0.5 * (1 - Math.cos(Math.PI * ph / Tp)) : ph < Tp + Tn ? Math.cos(Math.PI * (ph - Tp) / (2 * Tn)) : 0;
    let src = (g - gPrev) * 18 * (1 + sh); gPrev = g;
    lp += (src - lp) * (1 - tilt); src = lp;
    const noise = rnd() * 2 - 1;
    let voice = whisper ? 0 : av * src, asp = (whisper ? av * 0.9 + ah : ah) * noise * 0.55 + (whisper ? 0 : av * noise * spk.breath * 0.12);
    if (tr > 0) voice *= 1 - tr * 0.7 * (0.5 + 0.5 * Math.cos(TAU * 27 * i / sr));
    let y = voice + asp;
    for (let f = 0; f < 4; f++) y = R[f].p(y);
    y = y * 0.85 + R[4].p(y) * 0.25;
    out[i] = y;
  }
  // ---- ruidos: explosiones de oclusivas, fricativas, aspiración tras oclusiva sorda, golpe de glotis
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], c = C[s.p]; if (!c) continue;
    const addNoise = (t0, dur, band, type, gain, att = 0.004, rel = 0.02, rasp = 0) => {
      const a = Math.floor(t0 * sr), m = Math.floor(dur * sr), f = new BQ(type, band[0] * (type === 'bp' ? K : 1), band[1], sr), f2 = new BQ(type, band[0] * (type === 'bp' ? K : 1), band[1], sr);
      for (let j = 0; j < m && a + j < n; j++) { if (a + j < 0) continue; const tt = j / sr, e = Math.min(1, tt / att) * Math.min(1, (dur - tt) / rel); let v = f2.p(f.p(rnd() * 2 - 1)) * gain * e; if (rasp) v *= 0.55 + 0.45 * Math.sin(TAU * 70 * tt + Math.sin(TAU * 13 * tt) * 3); out[a + j] += v; }
    };
    const loud = shout ? 1.5 : whisper ? 0.8 : 1;
    if (c.t === 'stop' || c.t === 'affr') { addNoise(s.t1 - 0.012, 0.018, c.b, 'bp', c.b[2] * 3.2 * loud, 0.001, 0.012); if (LANG[lang].aspirate && !c.v && c.t === 'stop') { const nx = segs[i + 1]; if (nx && isV(nx.p)) addNoise(s.t1, 0.045, [1600, 0.5], 'bp', 0.5 * loud, 0.003, 0.03); } }
    if (c.t === 'affr') addNoise(s.t1 - 0.004, 0.07, c.n, c.n[0] > 4000 ? 'hp' : 'bp', c.n[2] * 2.2 * loud, 0.01, 0.03);
    if (c.t === 'fric') addNoise(s.t0, s.d, c.n, c.n[0] > 4500 ? 'hp' : 'bp', c.n[2] * 2.4 * loud, 0.015, 0.025, c.rasp);
  }
  // ---- acabado: paso alto, recorte suave en grito, normalización, fundidos
  const hp = new BQ('hp', whisper ? 300 : 90, 0.7, sr), lpo = new BQ('lp', shout ? 5200 : 4600, 0.6, sr); let peak = 1e-6;
  for (let i = 0; i < n; i++) { const v = lpo.p(hp.p(out[i])); out[i] = v; peak = Math.max(peak, Math.abs(v)); }
  if (shout) { for (let i = 0; i < n; i++) out[i] = Math.tanh((out[i] / peak) * 1.4) * peak; }
  const g = (whisper ? 0.35 : shout ? 0.95 : 0.75) / peak; for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, i / (0.004 * sr)) * Math.min(1, (n - i) / (0.03 * sr));
  return out;
}
// radio: banda estrecha, saturación, siseo y clics de apertura/cierre con pitido de fin de transmisión
export function radioize(a, seed = 3) {
  const sr = VSR, rnd = rng(seed), pre = (0.09 * sr) | 0, post = (0.16 * sr) | 0, n = a.length + pre + post, o = new Float32Array(n);
  const hp = new BQ('hp', 420, 0.7, sr), lp = new BQ('lp', 2900, 0.8, sr), lp2 = new BQ('lp', 3200, 0.7, sr);
  for (let i = 0; i < a.length; i++) { let v = lp.p(hp.p(a[i])); v = Math.tanh(v * 3.2) * 0.55; o[pre + i] = lp2.p(v); }
  const hs = new BQ('bp', 2400, 0.6, sr); for (let i = 0; i < n; i++) o[i] += hs.p(rnd() * 2 - 1) * (i < pre || i > n - post ? 0.1 : 0.022);
  for (let i = 0; i < 160; i++) o[i] += (rnd() - 0.5) * (1 - i / 160) * 0.9; // clic de apertura
  const bs = n - post + ((0.02 * sr) | 0); for (let i = 0; i < (0.07 * sr) | 0; i++) o[bs + i] += Math.sin(TAU * 1250 * i / sr) * 0.18 * Math.min(1, i / 60) * Math.min(1, ((0.07 * sr) - i) / 60);
  for (let i = 0; i < 200; i++) o[n - post + ((0.1 * sr) | 0) + i] += (rnd() - 0.5) * (1 - i / 200) * 0.6;
  return o;
}

// duración aproximada de una frase (s). La IA la usa para no pisarse al hablar, así que no puede depender de si el sonido
// ya está sintetizado ni de qué variante ha salido: sale solo del texto
export function speechDur(lang, sit) { const L = LINES[lang] && LINES[lang][sit]; if (!L) return 0; let n = 0; for (let v = 1; v < L.length; v++) n += L[v].length; return 0.35 + (n / (L.length - 1)) * 0.3; }
