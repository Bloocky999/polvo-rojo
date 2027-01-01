import { file } from './bytes.js';
// Voces. La milicia y los vecinos hablan en árabe; el equipo y el mando, en inglés. Las frases son propias y están sintetizadas de antemano
// con una red neuronal (voiceBank.js, lo genera tools/voces): aquí solo se dice qué frases hay, a quién le toca cada voz y cómo suena por radio.
// Las palabras en mayúsculas de LINES no se oyen: dan la duración, que tiene que ser la misma en todas las máquinas.
export const VSR = 22050;
const TAU = Math.PI * 2;
function rng(seed) { let s = seed >>> 0 || 1; const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f.int = (a, b) => a + Math.floor(f() * (b - a + 1)); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; f.w = (o) => { let t = 0; for (const k in o) t += o[k]; let x = f() * t; for (const k in o) { x -= o[k]; if (x <= 0) return k; } return Object.keys(o)[0]; }; return f; }
class BQ { constructor(type, f, q, sr) { const w = TAU * f / sr, al = Math.sin(w) / (2 * q), cw = Math.cos(w); let b0, b1, b2; if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; } else if (type === 'hp') { b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; } else { b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = (1 - cw) / 2; } const a0 = 1 + al; this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * cw) / a0; this.a2 = (1 - al) / a0; this.x1 = this.x2 = this.y1 = this.y2 = 0; } p(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }

// ---------------------------------------------------------------- frases por situación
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
    go_left: ['s', ['*LEFT', '!', 'TO', '*LEFT', '!'], ['HE', 'RUN', '*LEFT', '!']],
    go_right: ['s', ['*RIGHT', '!', 'TO', '*RIGHT', '!'], ['HE', 'RUN', '*RIGHT', '!']],
    go_in: ['s', ['HE', 'IN', '*HOUSE', '!'], ['HE', 'INSIDE', '!', 'IN', '*HOUSE', '!']],
    go_back: ['s', ['HE', 'GO', '*BACK', '!'], ['HE', 'RUN', '!', 'HE', 'RUN', '!']],
    covering: ['s', ['I', 'COVER', 'YOU', '!'], ['LOAD', '*GUN', '!', 'I', 'COVER', 'YOU', '!']],
    flank_set: ['s', ['WE', 'HERE', '!', 'FIRE', 'HERE', '!'], ['WE', 'BEHIND', 'THEM', '!', 'FIRE', '!']],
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
    civ_good: ['n', ['PEACE', 'YOU', '.'], ['WELCOME', '.'], ['THANKS', ',', 'GOD', 'KEEP', 'YOU', '.']],
    civ_bad: ['s', ['GO', 'FROM', '*VILLAGE', '!'], ['NOT', 'WANT', 'YOU', '!'], ['LEAVE', 'HERE', '!']],
    civ_join: ['s', ['ENOUGH', '!', 'TAKE', '*GUNS', '!'], ['OUR', '*LAND', '!', '*GUNS', '!'], ['NOT', 'QUIET', 'NOW', '!']],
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
    ask_drop: ['r', ['COMMAND', 'THIS', 'FALCON', '.', 'REQUEST', 'AIRDROP', 'AT', 'MY', 'POSITION', '.'], ['COMMAND', 'FALCON', '.', 'NEED', 'DROP', ',', 'SENDING', 'GRID', '.']],
    ask_road: ['r', ['COMMAND', 'FALCON', '.', 'REQUEST', 'VEHICLES', 'BY', 'ROAD', '.'], ['COMMAND', 'THIS', 'FALCON', '.', 'SEND', 'RIDE', ',', 'OVER', '.']],
    base_ok: ['r', ['FALCON', 'COMMAND', '.', 'COPY', 'REQUEST', '.', 'ON', 'THE', 'WAY', '.'], ['COPY', 'FALCON', '.', 'HELP', 'INBOUND', ',', 'SIT', 'TIGHT', '.'], ['ROGER', 'FALCON', '.', 'APPROVED', '.', 'OUT', '.']],
    base_air: ['r', ['FALCON', 'COMMAND', '.', 'AIRCRAFT', 'TWO', 'MINUTES', 'OUT', '.', 'WATCH', 'CHUTES', '.'], ['FALCON', 'DROP', 'INBOUND', '.', 'KEEP', 'AREA', 'CLEAR', '.']],
    base_road: ['r', ['FALCON', 'CONVOY', 'CROSSED', 'YOUR', 'SECTOR', '.'], ['FALCON', 'VEHICLES', 'ON', 'ROAD', ',', 'HEADING', 'TO', 'YOU', '.']],
    base_no: ['r', ['NEGATIVE', 'FALCON', '.', 'CAN', 'NOT', 'DO', 'THAT', 'NOW', '.']],
    landed: ['n', ['BOOTS', 'ON', 'GROUND', '.', 'WHERE', 'WANT', 'US', '?'], ['WE', 'DOWN', '.', 'READY', 'TO', 'MOVE', '.']],
    driver: ['s', ['THAT', 'YOUR', 'STOP', '.', 'EVERYBODY', 'OUT', '!'], ['END', 'OF', 'LINE', '.', 'GOOD', 'LUCK', '!']],
    // limpiar casas, esperar al jefe y las compañías aliadas por la radio
    flash_out: ['s', ['FLASH', 'BANG', 'OUT', '!'], ['THROWING', 'A', 'FLASH', '!'], ['FLASH', 'OUT', '!', 'EYES', 'DOWN', '!']],
    stack: ['n', ['STACK', 'UP', '.', 'ON', 'ME', '.'], ['READY', '!', 'ON', 'YOU', '.'], ['SET', '.', 'READY', 'TO', 'BREACH', '.']],
    breach: ['s', ['DOOR', '!', 'BREACHING', '!'], ['OPEN', 'IT', '!', 'GO', '!'], ['BREACHING', '!']],
    entering: ['s', ['MOVING', 'IN', '!'], ['GOING', 'IN', '!'], ['INSIDE', '!', 'GO', ',', 'GO', '!']],
    room_clear: ['s', ['CLEAR', '!'], ['ROOM', 'CLEAR', '!'], ['ALL', 'CLEAR', 'IN', 'HERE', '.']],
    next_room: ['n', ['NEXT', 'ROOM', '.'], ['MOVING', 'UP', '!', 'NEXT', 'DOOR', '.'], ['ON', 'TO', 'THE', 'NEXT', 'ONE', '.']],
    corner: ['n', ['CHECKING', 'THE', 'CORNER', '.'], ['WATCH', 'THAT', 'CORNER', '.']],
    house_clear: ['n', ['BUILDING', 'CLEAR', '!', 'GOOD', 'WORK', '.'], ['HOUSE', 'IS', 'CLEAR', '.'], ['ALL', 'ROOMS', 'CLEAR', '!']],
    locked: ['s', ['DOOR', 'IS', 'LOCKED', '!', 'KICK', 'IT', 'IN', '!'], ['ITS', 'LOCKED', '!', 'STAND', 'BACK', '!']],
    civ_here: ['s', ['CIVILIANS', '!', 'HOLD', 'YOUR', 'FIRE', '!'], ['GET', 'DOWN', '!', 'STAY', 'DOWN', '!']],
    split: ['n', ['YOU', 'TAKE', 'THAT', 'SIDE', '!', 'WEVE', 'GOT', 'THIS', 'ONE', '.'], ['TWO', 'TEAMS', '!', 'WELL', 'TAKE', 'THE', 'OTHER', 'DOOR', '.']],
    inside: ['s', ['MOVEMENT', 'INSIDE', '!'], ['THERES', 'SOMEONE', 'IN', 'THERE', '!']],
    wait_here: ['n', ['WELL', 'HOLD', 'HERE', '.', 'CALL', 'US', 'WHEN', 'YOURE', 'READY', '.'], ['HOLDING', 'POSITION', ',', 'UNTIL', 'YOURE', 'BACK', '.']],
    bound: ['s', ['MOVING', '!', 'COVER', 'ME', '!'], ['GO', '!', 'IVE', 'GOT', 'YOU', 'COVERED', '!']],
    base_cogo: ['r', ['FALCON', ',', 'FRIENDLY', 'COMPANY', 'HERE', '.', 'WERE', 'MOVING', 'ON', 'THE', 'NEXT', 'OBJECTIVE', '.'], ['FALCON', ',', 'BE', 'ADVISED', '.', 'FRIENDLIES', 'ARE', 'MOVING', 'UP', '.']],
    base_coin: ['r', ['FALCON', ',', 'WERE', 'IN', 'CONTACT', '!', 'GOING', 'HOUSE', 'TO', 'HOUSE', '.'], ['FALCON', ',', 'WERE', 'INSIDE', 'THE', 'TOWN', '!', 'PUSHING', 'UP', '.']],
    base_codone: ['r', ['FALCON', ',', 'OBJECTIVE', 'SECURE', '.', 'WERE', 'PUSHING', 'ON', '.'], ['FALCON', ',', 'THAT', 'ONE', 'IS', 'OURS', '!', 'MOVING', 'TO', 'THE', 'NEXT', '.']],
    base_colost: ['r', ['FALCON', ',', 'WERE', 'TAKING', 'HEAVY', 'LOSSES', '!', 'PULLING', 'BACK', '.']],
    // las llegadas: piloto (air), jefe de salto (jump), conductor (ride) y el mando
    air_in: ['r', ['FALCON', ',', 'TWO', 'MINUTES', 'OUT', '.'], ['TWO', 'MINUTES', ',', 'FALCON', '!']],
    air_short: ['s', ['THIRTY', 'SECONDS', '!', 'GET', 'READY', '!'], ['LANDING', 'ZONE', 'IN', 'SIGHT', '!']],
    air_go: ['s', ['WHEELS', 'DOWN', '!', 'GO', ',', 'GO', ',', 'GO', '!'], ['WERE', 'DOWN', '!', 'EVERYBODY', 'OUT', '!']],
    air_off: ['r', ['FALCON', 'IS', 'ON', 'THE', 'GROUND', '.', 'LIFTING', 'OFF', '.']],
    jump_in: ['s', ['STAND', 'UP', '!', 'HOOK', 'UP', '!'], ['ONE', 'MINUTE', '!', 'CHECK', 'YOUR', 'EQUIPMENT', '!']],
    jump_go: ['s', ['GREEN', 'LIGHT', '!', 'GO', ',', 'GO', ',', 'GO', '!']],
    ride_in: ['r', ['DROP', 'OFF', 'IN', 'ONE', 'MINUTE', '.'], ['ALMOST', 'THERE', '.', 'EYES', 'ON', 'THE', 'ROOFS', '.']],
    base_go: ['r', ['FALCON', ',', 'COMMAND', '.', 'YOU', 'ARE', 'CLEAR', 'TO', 'GO', 'IN', '.'], ['FALCON', ',', 'COMMAND', '.', 'WATCH', 'YOUR', 'FIRE', '.']],
  },
};


// las unidades (unitVoices.js): cuántas variantes hay de cada situación. Lo que dicen está en tools/voces/unidades.py
const rep = (m, n) => [m, ...Array.from({ length: n }, () => ['X'])];
Object.assign(LINES, {
  pen: { police: rep('s', 4) },
  cen: { spot: rep('s', 3), underfire: rep('s', 2), attack: rep('s', 2), reload: rep('s', 1), rend: rep('s', 3), downed: rep('p', 1), flee: rep('s', 1), miedo: rep('p', 2) },
  pde: { police: rep('s', 4), ready: rep('n', 2), ack_follow: rep('n', 2), ack_hold: rep('n', 2), ack_move: rep('n', 2), contact: rep('s', 2), reload: rep('s', 2), hit: rep('s', 1), plate: rep('s', 1), man_down: rep('s', 1), downed: rep('s', 1), target_down: rep('n', 2), flash_out: rep('s', 2), grenade_in: rep('s', 1), breach: rep('s', 1), entering: rep('s', 2), room_clear: rep('n', 2), house_clear: rep('n', 1), stack: rep('n', 1), locked: rep('n', 1), treated: rep('n', 1), medic_go: rep('s', 1), cuff: rep('n', 2), order_follow: rep('n', 1), order_hold: rep('n', 1), order_move: rep('n', 1), roe_free: rep('n', 1), roe_hold: rep('n', 1) },
  cde: { spot: rep('s', 3), underfire: rep('s', 2), attack: rep('s', 2), reload: rep('s', 1), rend: rep('s', 3), downed: rep('p', 1), flee: rep('s', 1), miedo: rep('p', 2) },
  pes: { police: rep('s', 4), ready: rep('n', 2), ack_follow: rep('n', 2), ack_hold: rep('n', 2), ack_move: rep('n', 2), contact: rep('s', 2), reload: rep('s', 2), hit: rep('s', 1), plate: rep('s', 1), man_down: rep('s', 1), downed: rep('s', 1), target_down: rep('n', 2), flash_out: rep('s', 2), grenade_in: rep('s', 1), breach: rep('s', 1), entering: rep('s', 2), room_clear: rep('n', 2), house_clear: rep('n', 1), stack: rep('n', 1), locked: rep('n', 1), treated: rep('n', 1), medic_go: rep('s', 1), cuff: rep('n', 2), order_follow: rep('n', 1), order_hold: rep('n', 1), order_move: rep('n', 1), roe_free: rep('n', 1), roe_hold: rep('n', 1) },
  ces: { spot: rep('s', 3), underfire: rep('s', 2), attack: rep('s', 2), reload: rep('s', 1), rend: rep('s', 3), downed: rep('p', 1), flee: rep('s', 1), miedo: rep('p', 2) },
});
// ---------------------------------------------------------------- a quién le toca cada voz
const RATE = [0.98, 1.0, 0.97, 1.03, 0.96, 1.02, 0.95, 1.04]; let RAW = null, BANK = null, RAW2 = null, BANK2 = null;
// las voces pesan: se traen aparte, con el juego ya en marcha
export const loadVoices = () => import('./voiceBank.js').then(async (m) => { if (m.FILE) RAW = new Uint8Array(await file(m.FILE)); BANK = m; }).catch((e) => console.warn('No se han podido cargar las voces:', e && e.message));
// operaciones de unidad: cada equipo y cada sospechoso habla la lengua del sitio (unitVoices.js). p: policía · c: sospechosos y civiles
export const loadUnits = () => BANK2 || import('./unitVoices.js').then(async (m) => { if (m.FILE) RAW2 = new Uint8Array(await file(m.FILE)); BANK2 = m; }).catch((e) => console.warn('No se han podido cargar las voces de las unidades:', e && e.message));
const LG = { swat: 'en', gsg9: 'de', geo: 'es' }, ALP = { medic_still: 'medic_go', self_treat: 'treated', revived: 'treated', up: 'ready', inside: 'entering', next_room: 'entering', bound: 'ack_move', locked: 'locked', corner: 'stack', gl_out: 'flash_out', grenade_out: 'flash_out', ack_suppress: 'contact', ack_regroup: 'ack_follow', order_regroup: 'order_follow', order_suppress: 'contact' }, ALC = { alarm: 'spot', suspicious: 'spot', found_body: 'spot', search: 'spot', grenade_in: 'underfire', man_down: 'underfire', hit: 'underfire', ambush_go: 'attack', taunt: 'attack', command: 'attack', go_in: 'attack', flank_set: 'attack', retreat: 'flee', cover: 'reload' };
export function unitTongue(unit, lang, sit) {
  const l = LG[unit], a = lang === 'varan' ? 'p' + l : 'c' + l; if (lang === 'varan' && l === 'en' && sit !== 'police') return [lang, sit]; if (sit === 'pain' || sit === 'death') return [lang, sit]; const L = LINES[a] || {}, s = L[sit] ? sit : (lang === 'varan' ? ALP : ALC)[sit]; return s && L[s] ? [a, s] : null;
}
// voz grabada de una frase: { d: mp3, rate: velocidad }. woman: la de una vecina (si esa frase no la tiene, la de hombre, más aguda)
export function clip(lang, sit, v, spk, woman) {
  if (/^[pc](en|de|es)$/.test(lang)) { // banco de las unidades
    if (!BANK2) { loadUnits(); return null; } const V = BANK2.VOICES, b = `${lang}|${sit}|${v}|`, w = woman && V[b + 'w'], q = w || V[b + (spk % 3)] || V[b + 0]; if (!q) return null; if (!RAW2) { const s = atob(BANK2.DATA); RAW2 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) RAW2[i] = s.charCodeAt(i); } return { d: RAW2.slice(q[0], q[0] + q[1]).buffer, rate: w ? 0.97 + (spk % 4) * 0.025 : woman ? 1.2 : 0.98 + ((spk * 7) % 5) * 0.012 };
  }
  if (!BANK) return null; const VOICES = BANK.VOICES;
  const en = lang === 'varan', one = en && /^(order|ask|base|air|jump|ride)_/.test(sit), b = `${en ? 'v' : 'q'}|${sit}|${v}|`, w = woman && VOICES[b + 'w'], q = w || VOICES[b + (one ? 0 : spk % (en ? 5 : 3))]; if (!q) return null;
  if (!RAW) { const s = atob(BANK.DATA); RAW = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) RAW[i] = s.charCodeAt(i); }
  return { d: RAW.slice(q[0], q[0] + q[1]).buffer, rate: w ? 0.96 + (spk % 4) * 0.03 : woman ? 1.24 + (spk % 3) * 0.04 : one ? 1 : en ? 1 + ((spk * 5) % 4 - 1.5) * 0.012 : RATE[spk % 8] };
}
// radio: banda estrecha, saturación, siseo y clics de apertura/cierre con pitido de fin de transmisión
export function radioize(a, seed = 3, sr = VSR) {
  const rnd = rng(seed), pre = (0.09 * sr) | 0, post = (0.16 * sr) | 0, n = a.length + pre + post, o = new Float32Array(n);
  const hp = new BQ('hp', 330, 0.7, sr), lp = new BQ('lp', 3700, 0.8, sr), lp2 = new BQ('lp', 3900, 0.7, sr);
  for (let i = 0; i < a.length; i++) { let v = lp.p(hp.p(a[i])); v = Math.tanh(v * 1.45) * 0.72; o[pre + i] = lp2.p(v); }
  const hs = new BQ('bp', 2400, 0.6, sr); for (let i = 0; i < n; i++) o[i] += hs.p(rnd() * 2 - 1) * (i < pre || i > n - post ? 0.07 : 0.01);
  for (let i = 0; i < 160; i++) o[i] += (rnd() - 0.5) * (1 - i / 160) * 0.9; // clic de apertura
  const bs = n - post + ((0.02 * sr) | 0); for (let i = 0; i < (0.07 * sr) | 0; i++) o[bs + i] += Math.sin(TAU * 1250 * i / sr) * 0.18 * Math.min(1, i / 60) * Math.min(1, ((0.07 * sr) - i) / 60);
  for (let i = 0; i < 200; i++) o[n - post + ((0.1 * sr) | 0) + i] += (rnd() - 0.5) * (1 - i / 200) * 0.6;
  return o;
}

// duración aproximada de una frase (s). La IA la usa para no pisarse al hablar, así que no puede depender de si el sonido
// ya está sintetizado ni de qué variante ha salido: sale solo del texto
// cuánto dura de media cada situación (s), medido en las grabaciones: así nadie pisa la frase de otro. Lo saca tools/voces
const DUR = { pen: {police:1.29}, cen: {spot:1.1,underfire:0.75,attack:0.88,reload:0.89,rend:1.29,downed:1.56,flee:1.04,miedo:1.35}, pde: {police:1.53,ready:1.76,ack_follow:1.09,ack_hold:1.23,ack_move:0.9,contact:0.96,reload:1.04,hit:0.95,plate:1.58,man_down:1.11,downed:0.91,target_down:1.23,flash_out:1.14,grenade_in:0.84,breach:1.69,entering:1.0,room_clear:0.51,house_clear:0.89,stack:0.57,locked:0.9,treated:0.94,medic_go:0.97,cuff:0.78,order_follow:0.86,order_hold:0.81,order_move:0.78,roe_free:0.85,roe_hold:0.71}, cde: {spot:0.9,underfire:0.79,attack:1.29,reload:0.51,rend:1.18,downed:1.72,flee:0.94,miedo:1.0}, pes: {police:1.28,ready:2.05,ack_follow:1.02,ack_hold:1.04,ack_move:0.42,contact:1.04,reload:0.78,hit:0.77,plate:1.43,man_down:0.99,downed:1.71,target_down:0.59,flash_out:0.95,grenade_in:0.56,breach:1.43,entering:0.7,room_clear:0.83,house_clear:1.04,stack:0.7,locked:0.81,treated:0.86,medic_go:1.06,cuff:0.63,order_follow:0.5,order_hold:0.75,order_move:0.82,roe_free:0.71,roe_hold:0.99}, ces: {spot:0.88,underfire:0.74,attack:1.42,reload:1.14,rend:1.23,downed:1.43,flee:0.9,miedo:1.38}, varan: { flash_out: 1.44, stack: 1.89, breach: 1.37, entering: 1.17, room_clear: 0.89, next_room: 1.3, corner: 1.19, house_clear: 1.48, locked: 2.03, civ_here: 1.77, split: 2.35, inside: 1.19, wait_here: 2.78, bound: 1.9, base_cogo: 3.84, base_coin: 3.29, base_codone: 3.33, base_colost: 3.13, ready: 2.2, ack_follow: 1.43, ack_hold: 1.42, ack_move: 1.15, ack_suppress: 1.41, ack_regroup: 0.96, roe_free: 1.74, roe_hold: 1.23, contact: 1.62, grenade_in: 1.35, grenade_out: 0.97, rpg_in: 1.53, gl_out: 0.94, reload: 1.33, hit: 1.23, plate: 2.1, downed: 1.22, man_down: 1.34, medic_go: 1.45, medic_still: 2.38, treated: 2.43, revived: 1.48, up: 1.87, self_treat: 2.25, target_down: 0.77, jam: 1.36, order_mark: 1.13, ack_mark: 1.02, order_follow: 1.13, order_hold: 0.93, order_move: 1.26, order_suppress: 1.01, order_regroup: 1.19, order_roe_free: 0.9, order_roe_hold: 1.89, pain: 0.53, death: 0.65, ask_drop: 4.49, ask_road: 3.87, base_ok: 4.06, base_air: 4.67, base_road: 3.62, base_no: 3.33, landed: 2.29, driver: 2.44, air_in: 3.96, air_short: 2.98, air_go: 2.28, air_off: 4.57, jump_in: 2.06, jump_go: 2.17, ride_in: 2.46, base_go: 4.84 }, qaliri: { spot: 1.98, suspicious: 1.62, alarm: 2.05, underfire: 1.55, attack: 1.57, reload: 1.21, grenade_out: 1.13, grenade_in: 1.37, downed: 1.25, man_down: 0.99, retreat: 1.76, flee: 1.17, move: 1.4, flank: 1.58, cover: 1.55, mount: 1.38, rescue: 1.9, command: 1.49, ambush_go: 1.17, ambush_wait: 1.25, go_left: 1.96, go_right: 1.97, go_in: 1.88, go_back: 1.39, covering: 1.72, flank_set: 1.99, found_body: 1.75, search: 1.22, taunt: 1.07, radio: 4.0, radio_idle: 2.75, chat: 2.43, pain: 0.73, death: 0.79, rpg_out: 1.29, civ_good: 2.1, civ_bad: 1.75, civ_join: 1.99 } };
export function speechDur(lang, sit) { return LINES[lang] && LINES[lang][sit] ? (DUR[lang][sit] || 1) + 0.15 : 0; }
