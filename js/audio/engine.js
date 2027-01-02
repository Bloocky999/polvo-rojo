// Motor de audio: cada sonido se coloca en el mundo y se propaga según la geometría.
// - Transmisión directa a través de muros (pérdida y filtrado según material)
// - Difracción por puertas y ventanas: camino más corto por el aire (campo acústico)
// - Retardo por la velocidad del sonido (343 m/s): el chasquido llega antes que el disparo
// - Reverberación orgánica con las paredes de cada sitio (room.js) o, si se elige en Opciones, por salas fijas (habitación, nave, callejón...)
// - Cadena de maestro que emula cascos con protección auditiva + limitador
import { fill, isPistol } from '../sim/weapons.js';
import { cut, fall, mix, power } from './far.js';
import { Space } from './space.js';
import { Voices, output } from './mixer.js';
import { dustAt } from '../sim/storm.js';
import { realBank } from './realBank.js';
import { BOOM } from './boomBank.js';
import { HAND } from './handBank.js';
import { GAS } from './gasBank.js';
import { BoomSound } from './boom.js';
import { FieldRunner } from './field.js';
import { MANIFEST } from './bank.js';
import { bankFor } from './ahead.js';
import { unitTongue, loadUnits, clip, radioize, LINES, speechDur, loadVoices } from './speech.js';
import { clamp, rnd, R, dist } from '../core/util.js';
import { GM } from '../world/materials.js';
import { VehicleAudio } from './vehicle.js';
import { AirSound } from './air.js';
import { WarSound } from './war.js';
import { RoomSound } from './room.js';
import { deafDose } from '../world/room.js';


// las grabaciones de los pasos (realBank.js) llegan todas con la misma energía: aquí, lo que suena cada suelo respecto a los demás, en dB
const STEP_DB = -15.5, STEP_GAIN = Object.fromEntries(Object.entries({ sand: -5.5, dirt: -4.5, gravel: -1, asphalt: 0, concrete: 0.5, tile: 1, wood: 1, glass: 2, water: 1 }).map(([k, v]) => [k, Math.pow(10, (-18 - STEP_DB + v) / 20)]));
const LOUD = fill({ fn303: 0.12, g19: 0.5, m4: 0.9, m249: 1.1, ak74: 0.95, akm: 1.1, pkm: 1.3, m240: 1.3, mk14: 1.25, svd: 1.25, m1014: 1.15, dshk: 1.9, m2: 1.9 }); // cuánto se oye de lejos cada calibre
const SAME = { mk14: 'm240', svd: 'pkm' }; // mismo cartucho, mismo estampido; sin la maquinaria de una ametralladora
const REALK = { m249: [1.4, 1, 1], m240: [1.5, 1.5, 1.3], pkm: [1.45, 1.4, 1.25], m2: [1.5, 1.5, 1.35], dshk: [1.45, 1.5, 1.4] }; // las grabadas tienen más pico y menos cuerpo que las sintetizadas: cerca, a media distancia y lejos
const HAND_G = Math.pow(10, 8 / 20); // los gestos grabados vienen 8 dB por debajo para que quepa el pico (tools/sonidos/recargas.py)
// casquillos: juego de tomas, afinación, volumen y tamaño (para los suelos que comparten todas)
const CASE = { '556': ['556', 1, 1, 1], '9': ['9', 1, 0.8, 1], '545': ['st', 1.05, 0.9, 1.05], '39': ['st', 0.96, 0.95, 0.95], '54': ['st', 0.78, 1.1, 0.8], '51': ['762', 1, 1.1, 0.8], '50': ['50', 1, 2.3, 0.52], '108': ['st', 0.5, 2, 0.5], '12': ['12', 1, 1, 0.7], '40': ['40', 1, 1.3, 0.55], link: ['link', 1, 0.5, 1.1] };
// El sonido se mezcla en un hilo propio del navegador. Si en una batalla ese hilo no llega a tiempo, se oye un corte: por eso lleva preparados unos milisegundos de
// más. Se empieza con 50; si en este ordenador ha habido cortes, la partida siguiente empieza con algo más de margen (se recuerda)
const margin = () => { try { return clamp(+localStorage.getItem('uc2.snd') || 0.05, 0.03, 0.1); } catch (e) { return 0.05; } };
export class AudioEngine {
  constructor(game) { this.g = game; this.ready = false; this.vol = { master: 0.85, sfx: 1, amb: 0.8 }; this.active = 0; this.last = {}; this.lis = null; this.env = new Map(); this.emit = []; this.timers = { birds: 4, crick: 2, battle: 8, boom: 45, heli: 80, dog: 20 }; this.breathT = 0; this.heartT = 0; this.breathIn = true; }
  // prev: el motor de la partida anterior. Se cierra entero, con su contexto, y de él solo quedan los sonidos ya hechos
  close() { try { this.ctx && this.ctx.close(); } catch (e) { /* ya cerrado */ } this.over = true; this.ready = false; clearTimeout(this.hushT); for (const q of [this.field, this.room]) if (q && q.w) { q.w.terminate(); q.w = null; } return this.buf && this.vcache ? { buf: this.buf, voz: this.vcache } : null; }
  async init(onProgress, prev) {
    const C = (this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: margin() })); this.wd = { n: 0, t: 0, bad: 0, shed: 0 };
    this.sfx = C.createGain(); this.ambBus = C.createGain(); this.ambBus.gain.value = this.vol.amb; this.sfx.gain.value = this.vol.sfx;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 2.5; comp.attack.value = 0.004; comp.release.value = 0.25;
    this.muffle = C.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000; this.muffle.Q.value = 0.5;
    this.master = C.createGain(); this.master.gain.value = this.vol.master;
    this.sfx.connect(comp); this.ambBus.connect(comp); // lo que estalla va por su propia vía: sin el compresor que lo aplastaba al nivel de un tiro, con un tope suave (el micrófono y el oído también se saturan),
    // y mientras suena aparta todo lo demás (duck)
    this.duckG = C.createGain(); comp.connect(this.duckG); this.duckG.connect(this.muffle); this.blast = C.createGain(); this.blast.gain.value = this.vol.sfx; const pre = C.createGain(), sh = C.createWaveShaper(), cv = new Float32Array(4097); pre.gain.value = 1 / 8; for (let i = 0; i < 4097; i++) cv[i] = Math.tanh((i / 2048 - 1) * 8) * 0.97; sh.curve = cv; sh.oversample = '2x'; this.blast.connect(pre); pre.connect(sh); sh.connect(this.muffle);
     this.muffle.connect(this.master); this.master.connect(await output(C)); this.vox = new Voices(C);
    this.tin = C.createOscillator(); this.tin.frequency.value = 6100; this.tinG = C.createGain(); this.tinG.gain.value = 0; this.tin.connect(this.tinG); this.tinG.connect(this.master); this.tin.start();
    if (prev) this.buf = prev.buf; else {
      const bank = await bankFor(C.sampleRate, onProgress);
      this.buf = new Map();
      for (const [k, arr] of bank) this.buf.set(k, arr.map((v) => { const ch = v instanceof Float32Array ? [v] : v; const b = C.createBuffer(ch.length, ch[0].length, C.sampleRate); ch.forEach((d, i) => b.copyToChannel(d, i)); return b; }));
      for (const M of await Promise.all([realBank(C), realBank(C, null, BOOM), realBank(C, null, HAND), realBank(C, null, GAS)])) for (const [k, L] of M) this.buf.set(k, L); // montar piezas, disparos con supresor, explosiones, chasquidos, recargas y casquillos: de grabaciones
      await this.loadManifest();
    }
    this.space = new Space(this); this.rev = {};
    for (const t of ['small', 'medium', 'hall', 'alley', 'street', 'open']) { const cv = C.createConvolver(); cv.normalize = false; cv.buffer = this.buf.get('ir_' + t)[0]; const g = C.createGain(); g.gain.value = 0.85; cv.connect(g); g.connect(comp); this.rev[t] = cv; }
    this.room = new RoomSound(this, comp);
    // viento: un soplo grave y continuo, siempre del banco. Nace callado y solo lo abre update(): en la carga no suena nada
    this.windG = C.createGain(); this.windG.gain.value = 0; this.windLP = C.createBiquadFilter(); this.windLP.type = 'lowpass'; this.windLP.frequency.value = 900; this.windLP.Q.value = 0.3; this.windLP.connect(this.windG); this.windG.connect(this.ambBus);
    const w = C.createBufferSource(); w.buffer = this.buf.get('loop_wind')[0]; w.loop = true; w.connect(this.windLP); w.start(); this.gust = 0.5; this.gustT = 0;
    this.boom = new BoomSound(this); this.vehicle = new VehicleAudio(this); this.war = new WarSound(this); this.air = new AirSound(this); await this.vehicle.init(); this.ready = true; this.initSpeech(); if (prev) this.vcache = prev.voz;
  }
  async loadManifest() {
    for (const k in MANIFEST) { try { const list = []; for (const url of MANIFEST[k]) { const ab = await (await fetch(url)).arrayBuffer(); list.push(await this.ctx.decodeAudioData(ab)); } if (list.length) this.buf.set(k, list); } catch (e) { /* se mantiene la versión sintetizada */ } }
  }
  setVolumes(v) { Object.assign(this.vol, v); if (!this.ready) return; this.wire(); const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.vol.master, t, 0.05); this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05); this.blast.gain.setTargetAtTime(this.vol.sfx, t, 0.05); this.ambBus.gain.setTargetAtTime(this.vol.amb, t, 0.05); }
  // reverberación orgánica (js/audio/room.js) o la de antes, de salas fijas: se cambia en Opciones, también en plena partida
  get org() { return !!this.room && this.vol.org !== false; }
  // los bucles van a una u otra
  loopTo(sd, x, y) { try { sd.disconnect(); } catch (e) { /* aún sin conectar */ } if (this.org) { sd.connect(this.room.loop); return; } const e = this.envAt(x, y); sd.connect(this.rev[e.reduce((a, b) => (b[1] > a[1] ? b : a))[0]]); }
  wire() { if (this._org === this.org) return; this._org = this.org; for (const e of this.emit) this.loopTo(e.sd, e.x, e.y); for (const V of this.vehicle.voices.values()) this.loopTo(V.sd, V.v.x, V.v.y); }
  // se acabó la partida: todo lo del mundo se apaga en medio segundo (motores, viento, radios, alarmas, ecos) y no vuelve a sonar nada. Los sonidos
  // del menú van aparte (uiSound.js)
  hush() { if (this.over || !this.ctx) return; this.over = true; const C = this.ctx, t = C.currentTime; if (this.master) { this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(0, t + 0.5); } if (C.state === 'running') this.hushT = setTimeout(() => { try { C.suspend(); } catch (e) { /* ya cerrado */ } }, 650); this.ready = false; }
  resume() { if (this.over) return; if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); }
  // ------------------------------------------------ propagación
  prop(x, y, z = 1.2) {
    const L = this.lis; if (!L) return { g: 0, lp: 20000, pan: 0, dx: 0, dy: 0, d: 0, delay: 0, tr: 1 };
    { const F = this.g.floors, q = F && F.ear(x, y, L.x, L.y); if (q) { const d = Math.hypot(q[0] - L.x, q[1] - L.y), de = Math.hypot(d, 3), gd = q[2], lp = q[3]; return { g: Math.min(1.5, 2.6 / (de + 1.2)) * gd, lp, pan: clamp((q[0] - L.x) / Math.max(2.5, d), -1, 1) * 0.6, dx: q[0] - L.x, dy: q[1] - L.y, up: 2.4, d: de, delay: de / 343, tr: gd, wl: lp, ob: gd }; } } // de otra planta: apagado, pero en su sitio
    const W = this.g.world, d = Math.hypot(x - L.x, y - L.y);
    let tr = 1; if (d > 0.5) tr = W.transmission(x, y, L.x, L.y, clamp(z, 0.5, 2)).tr;
    let px = x, py = y, de = d, lp = 20000, gd = tr;
    // dentro de un vehículo cerrado, lo de fuera llega apagado por la chapa y el cristal
    const cab = this.vehicle && this.vehicle.cab; let shut = cab ? cab.closed : 0; if (shut && d < 1.6) shut = 0;
    if (tr < 0.7) {
      lp = 350 + 19000 * Math.pow(tr, 0.45);
      const sp = W.soundPath(x, y);
      if (sp && sp.len < 150) { const det = Math.max(0, sp.len - d), gdf = 0.85 * Math.pow(0.93, det); if (gdf > gd) { gd = gdf; px = sp.x; py = sp.y; de = Math.max(d, sp.len); lp = 15000 / (1 + det * 0.22); } }
    }
    let wl = lp; lp = Math.min(lp, 20000 / (1 + de / 55));
    const att = Math.min(1.5, 2.6 / (de + 1.2));
    const pd = Math.hypot(px - L.x, py - L.y), pan = clamp((px - L.x) / Math.max(2.5, pd), -1, 1) * 0.85;
    if (shut) { const c = 20000 * Math.pow(0.075, shut); lp = Math.min(lp, c); wl = Math.min(wl, c); }
    if (this.du > 0.05) { gd *= 1 - 0.5 * this.du * clamp(de / 45, 0, 1); const c = 20000 / (1 + this.du * de / 14); lp = Math.min(lp, c); wl = Math.min(wl, c); } // el viento se come lo que está lejos
    return { g: att * gd * (1 - 0.62 * shut), lp, pan, dx: px - L.x, dy: py - L.y, up: z > 2.6 ? z - 1.6 : 0, d: de, delay: de / 343, tr: gd, wl, ob: gd * (1 - 0.62 * shut) };
  }
  envAt(x, y) {
    const k = ((x / 2) | 0) * 1000 + ((y / 2) | 0), c = this.env.get(k); if (c && c.v === this.g.world.airVersion) return c.w;
    const p = this.g.world.probe(x, y); let w;
    if (p.roof) { const m = p.mean, s = clamp((6 - m) / 3, 0, 1), h = clamp((m - 8) / 6, 0, 1); w = [['small', s], ['medium', clamp(1 - s - h, 0, 1)], ['hall', h]]; }
    else { const a = clamp((p.encl - 0.55) / 0.3, 0, 1) * clamp((8 - p.med) / 5, 0, 1), st = clamp((p.encl - 0.22) / 0.3, 0, 1) * (1 - a); w = [['alley', a], ['street', st], ['open', clamp(1 - a - st, 0, 1)]]; }
    this.env.set(k, { v: this.g.world.airVersion, w }); return w;
  }
  pick(key) { const v = this.buf.get(key); if (!v) return null; const n = v.length, L = this.last[key] || (this.last[key] = []); let i = R.int(0, n - 1); for (let k = 0; k < n && L.includes(i); k++) i = (i + 1) % n; L.push(i); while (L.length > Math.floor(n / 2)) L.shift(); return v[i]; } // no se repite ninguna toma hasta que ha pasado la mitad de las demás
  // el perro oye más: lo flojo y lo lejano le llega más fuerte y más claro. Lo que ya suena a tope, igual
  keen(P) { if (this.g.player && this.g.player.a.k9 && P.d > 1.5 && P.g < 1) { P.g = Math.min(1, Math.pow(P.g, 0.78) * 1.25); P.lp = Math.min(20000, P.lp * 1.7 + 500); } return P; }
  play(key, x, y, o = {}) {
    if (!this.ready) return null; const b = o.buf || this.pick(key); if (!b) return null;
    const P = o.pr || this.keen(this.prop(x, y, o.z ?? 1.2)), lvl = (o.gain ?? 1) * P.g;
    if (lvl < 0.0015) return null; const id = key && key.startsWith('gun') ? key + (x | 0) + ',' + (y | 0) : null; if (!this.vox.room(lvl, id, !key)) return null;
    const C = this.ctx, t = C.currentTime + (o.noDelay ? 0 : P.delay) + (o.at || 0);
    const s = C.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate ?? 1 + rnd(-0.05, 0.05);
    // ningún golpe suena igual que el anterior: cambian un poco el volumen, el tono y qué parte del sonido destaca
    const vary = !o.noDelay && !o.buf, g = C.createGain(); g.gain.value = lvl * (vary ? Math.pow(10, rnd(-1.4, 1) / 20) : 1); let tone = null; if (vary && lvl > 0.008 && this.vox.n < 28) { tone = C.createBiquadFilter(); tone.type = 'peaking'; tone.frequency.value = 500 * Math.pow(9, Math.random()); tone.Q.value = 0.6; tone.gain.value = rnd(-3.5, 3); } const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = P.lp; f.Q.value = 0.5;
    const pn = C.createStereoPanner(); pn.pan.value = P.pan;
    if (o.shelf) { const h = C.createBiquadFilter(); h.type = 'highshelf'; h.frequency.value = 650; h.gain.value = o.shelf; s.connect(h); h.connect(g); this.sh9 = h; } else s.connect(g); if (tone) { g.connect(tone); tone.connect(f); } else g.connect(f); f.connect(pn);
    if (o.blast) this.yieldTo(lvl, t); const bus = o.bus || (o.blast ? this.blast : this.sfx), wet = o.wet ?? 0.25; const nodes = [s, g, f, pn]; if (tone) nodes.push(tone); if (o.shelf) nodes.push(this.sh9); if (!this.space.put(f, bus, P, nodes, b.numberOfChannels)) pn.connect(bus);
    if (wet > 0 && this.org) this.room.send(f, pn, nodes, x, y, o, P, lvl / P.g);
    else if (wet > 0) for (const [type, w] of this.envAt(x, y)) { if (w < 0.06) continue; const sg = C.createGain(); sg.gain.value = (o.gain ?? 1) * wet * w * Math.sqrt(P.g) * Math.sqrt(P.tr) * 0.6; f.connect(sg); sg.connect(this.rev[type]); nodes.push(sg); }
    if (o.off) s.start(t, o.off); else s.start(t); this.active++; const vc = this.vox.add({ s, g, t, id, lvl, say: !key, dur: b.duration / s.playbackRate.value }); s.onended = () => { this.active--; this.vox.end(vc); for (const n of nodes) try { n.disconnect(); } catch (e) {} };
    return s;
  }
  // una explosión fuerte tapa lo demás: baja el resto hasta 13 dB en cuanto llega y lo deja volver despacio
  yieldTo(lvl, t) { const k = clamp(20 * Math.log10(lvl / 0.2), 0, 17); if (k < 1) return; const g = this.duckG.gain, n = this.ctx.currentTime, h = 0.12 + k * 0.03; if (this.duckT > n && this.duckK >= k) return; this.duckK = k; this.duckT = t + h; g.cancelScheduledValues(Math.max(n, t - 0.005)); g.setTargetAtTime(Math.pow(10, -k / 20), Math.max(n, t - 0.005), 0.004); g.setTargetAtTime(1, t + h, 0.18 + k * 0.03); }
  // un ruido muy fuerte a la distancia que esté (far.js): el mismo P, con el filtro del aire y sin la caída de los sonidos corrientes. r, k: ver fall
  loudAt(P, r, k) { return Object.assign({}, P, { g: fall(P.d, r, k) * (P.ob ?? P.tr), lp: Math.min(P.wl ?? P.lp, cut(P.d)) }); }
  // cuánto hay que subir o bajar una toma para que suene como la de referencia
  even(key, ref) { const M = this.pw || (this.pw = new Map()), of = (k) => { let v = M.get(k); if (v === undefined) { const L = this.buf.get(k); v = L ? L.slice(0, 4).reduce((s, b) => s + power(b), 0) / Math.min(4, L.length) : 1; M.set(k, v); } return v; }; return of(ref) / of(key); }
  // ------------------------------------------------ eventos del juego
  gunshot(w, x, y, z, isPlayer, sil) {
    if (!this.ready) return; const P = this.prop(x, y, z), d = P.d;
    if (this.buf.has('aire_' + w)) { if (d < 60) this.play('aire_' + w, x, y, { pr: P, gain: (isPlayer ? 0.62 : 0.8) * clamp(1.15 - d / 60, 0, 1), wet: 0.35, rate: rnd(0.97, 1.03) }); return; } // de aire comprimido: ni estampido ni chasquido
    if (d < 30 && this.buf.has('mech_' + w)) this.play('mech_' + w, x, y, { pr: P, gain: (isPlayer ? 0.34 : 0.6) * clamp(1.2 - d / 25, 0, 1), wet: 0.15 }); // cerrojo y eslabones de la cinta
    if (sil) { // con supresor (realBank.js: tomas de verdad): falta el estampido, pero no el chasquido de la bala, que es fuerte y se oye lejos. Cerca se oye además el arma
const R = isPistol(w) ? 110 : 300; if (d > R) return; const s = this.buf.has('guns_' + w) ? w : isPistol(w) ? 'g19' : w === 'pkm' || w === 'svd' || w === 'm240' ? 'mk14' : 'm4', Z = this.loudAt(P, 5, 3.6), k = Math.pow(clamp(1 - d / R, 0, 1), 0.7), a = 'guns_' + s, b = 'gunsf_' + s, n = 1 / (1 + (d / 110) ** 2);
      this.play(a, x, y, { pr: Z, gain: (isPlayer ? 0.78 : 1.35) * Math.sqrt(n) * k, wet: isPlayer ? 0.6 : 0.5, rate: (w === 'm249' ? 0.88 : 1) * rnd(0.975, 1.025) }); if (n < 0.97) this.play(b, x, y, { pr: Z, gain: 1.35 * Math.sqrt(1 - n) * k * this.even(b, a), wet: 0.4, rate: rnd(0.96, 1.03) }); this.deafBy(w, x, y, 1, d); return;
    }
    // el mismo tiro, cada vez más lejos: la toma de cerca pasa por el filtro del aire y, muy poco a poco, entran las de media y larga distancia, igualadas de volumen
    const K = LOUD[w] ?? 1, b = SAME[w] || w, a = 'gun_' + b, Z = this.loudAt(P, 6 * Math.sqrt(K), 3.5), [n, m, f] = mix(d, Math.sqrt(K)), G = isPlayer ? 1.3 : 1.05;
    if (n > 0.04) this.play(a, x, y, { pr: Z, gain: G * n * (REALK[b] ? REALK[b][0] : 1), wet: isPlayer ? 0.7 : 0.6, loud: !isPlayer });
    if (m > 0.12) this.play('gunm_' + b, x, y, { pr: Z, gain: G * m * this.even('gunm_' + b, a) * (REALK[b] ? REALK[b][0] : 1), wet: 0.5 });
    if (f > 0.12) this.play('gund_' + b, x, y, { pr: Z, gain: G * f * this.even('gund_' + b, a) * (REALK[b] ? REALK[b][0] : 1), wet: 0.4 });
    if (this.org && d < 420) { this.room.distant('gunm_' + b, x, y, P, 0.75 * K); if (K > 1.2) this.room.thump(x, y, P, K > 1.5 ? 1.1 : 0.35); else if (isPlayer && this.room.here && this.room.here.roof) this.room.thump(x, y, P, 0.28 * K); }
    this.deafBy(w, x, y, sil, d);
  }
  // disparar en un cuarto deja sordo un rato, según el calibre, el tamaño del sitio y si hay supresor (también si dispara el de al lado)
  deafBy(w, x, y, sil, d) { if (d > 12) return; const k = deafDose(this.g.world, x, y, w, sil, d) * 0.75; if (k < 0.004) return; const t = this.ctx.currentTime, D = this.dull || (this.dull = { v: 0, t }); D.v = Math.min(1, Math.max(0, D.v - (t - D.t) * 0.05) + k); D.t = t; this.ring(Math.min(0.32, k * 0.5 + D.v * 0.16)); }
  crack(x, y, miss, sup, sx, sy, w, v) { if (this.ready) this.boom.pass(x, y, miss, sup, sx, sy, w, v); }
  // metralla que da en algo
  shard(snd, x, y, z, rico) { if (this.ready && snd !== 'none') this.boom.hit(snd, x, y, z, rico); }
  impact(snd, x, y, z, rico) {
    if (!this.ready || snd === 'none') return; if (snd === 'dirt' && z < 0.3 && this.g.world.groundAt(x, y) === GM.WATER) snd = 'water';
    if (snd === 'ricochet') { this.boom.ric(x, y, z, 0.8); return; }
    const key = this.buf.has('imp_' + snd) ? 'imp_' + snd : 'imp_concrete';
    this.play(key, x, y, { gain: snd === 'flesh' ? 1.0 : snd === 'plate' || snd === 'helmet' ? 1.4 : 0.85, wet: 0.35, z });
    if (rico) this.boom.ric(x, y, z, 0.85);
  }
  // pasos: arena y tierra amortiguan, la baldosa y la madera suenan más; corriendo son otras tomas, con más golpe. Muy por debajo de un disparo y, los
  // ajenos, se apagan antes con la distancia que un ruido fuerte. Detrás de cada pisada, el roce de la ropa al pasar la pierna
  step(surf, x, y, loud, isPlayer, sprint, load = 1) {
    if (!this.ready) return; const sf = STEP_GAIN[surf] ? surf : 'concrete', k = 'step_' + sf + (sprint ? '_r' : ''), d = this.lis ? Math.hypot(x - this.lis.x, y - this.lis.y) : 0, fall = isPlayer ? 1 : 1 / (1 + d / (this.g.player && this.g.player.a.k9 ? 26 : 10));
    this.play(k, x, y, { gain: loud * STEP_GAIN[sf] * fall * (isPlayer ? 0.17 : 0.55), wet: 0.12, z: 0.1, rate: rnd(0.95, 1.05) });
    if (load > 1.12 && (isPlayer || d < 16) && Math.random() < load - 0.7) this.play('gear', x, y, { gain: (load - 1) * (sprint ? 0.15 : 0.075) * fall * fall * (isPlayer ? 1 : 2.2) * rnd(0.6, 1.1), wet: 0.1, z: 1, at: rnd(0.02, 0.09), rate: rnd(0.95, 1.2) }); // mochila y correaje cargados
    if ((isPlayer || d < 13) && Math.random() < 0.85) this.play('cloth_s', x, y, { gain: (0.01 + 0.034 * loud * loud) * fall * fall * (isPlayer ? 1 : 2.2) * rnd(0.6, 1.1), wet: 0.04, z: 0.8, at: sprint ? 0.07 : rnd(0.1, 0.16), rate: rnd(0.9, 1.1) * (sprint ? 1.08 : 1) });
  }
  // patas: las mismas superficies, mucho más ligeras y agudas
  paw(surf, x, y, run, me) { if (!this.ready) return; const sf = STEP_GAIN[surf] ? surf : 'concrete', d = this.lis ? Math.hypot(x - this.lis.x, y - this.lis.y) : 0; for (let k = 0; k < (run ? 2 : 1); k++) this.play('step_' + sf, x, y, { gain: (run ? 0.5 : 0.26) * STEP_GAIN[sf] * (me ? 0.17 : 0.42 / (1 + d / 10)), wet: 0.08, z: 0.05, at: k * rnd(0.05, 0.08), rate: rnd(1.5, 1.75) }); }
  // la ropa de quien está cerca: al agacharse o levantarse, al encarar el arma, al arrancar a correr y al girarse mucho de golpe
  clothes(dt) {
    const L = this.lis; if (!L) return; const M = this.wear || (this.wear = new WeakMap()); for (const a of this.g.actors) { if (!a.alive || a.asleep || a.veh || Math.hypot(a.x - L.x, a.y - L.y) > 13) continue; const c = a.crouch ? 1 : 0, w = M.get(a); if (!w) { M.set(a, { c, ads: a.ads, run: a.sprint, aim: a.aim, turn: 0, cd: 0 }); continue; }
      let d = a.aim - w.aim; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); w.aim = a.aim; w.turn = Math.max(0, w.turn + d - dt * 2.4); w.cd -= dt; const own = a.isPlayer ? 1 : 1.6, rub = (k, g, cd) => { if (w.cd > 0) return; w.cd = cd; w.turn = 0; this.play(k, a.x, a.y, { gain: g * own * rnd(0.8, 1.15), wet: 0.08, z: 1, rate: rnd(0.92, 1.08) }); };
      if (c !== w.c) { w.c = c; w.cd = 0; rub('cloth', 0.055, 0.35); } else if (a.sprint && !w.run) rub('cloth', 0.04, 0.5); else if (a.ads && !w.ads) rub('cloth_s', 0.03, 0.3); else if (w.turn > 1.7) rub('cloth_s', 0.032, 0.45); w.ads = a.ads; w.run = a.sprint; }
  }
  // explosión (js/audio/boom.js): size, fuerza de la onda; kind y am, qué ha estallado
  explosion(x, y, z = 0.5, size = 1, kind = 'frag', am) { if (this.ready) this.boom.blast(x, y, z, size, kind, am); }
  // el avión de un lanzamiento: suena por encima, más flojo cuanto más lejos pase su línea
  flyby(p) { if (!this.ready || !this.lis) return; const L = this.lis, c = Math.cos(p.dir), s = Math.sin(p.dir), sd = -(L.x - p.x) * s + (L.y - p.y) * c, off = Math.abs(sd); this.play('plane', L.x, L.y, { pr: { g: 0.62 / (1 + off / 260), lp: 20000 / (1 + off / 300), pan: 0, dx: s * sd, dy: -c * sd, up: 120, d: off, delay: 0, tr: 1 }, noDelay: true, wet: 0.12, rate: 1 }); }
  foley(key, x, y, gn = 1) { if (this.ready && this.buf.has(key)) this.play(key, x, y, { gain: gn * 0.32 * (key in HAND ? HAND_G : 1), wet: 0.25 }); }
  oneShot(key, x, y, gn = 1) { this.foley(key, x, y, gn); }
  // un casquillo que da en algo. k: calibre · v: velocidad del golpe · on: 'car' si ha caído en un vehículo, 'wall' si ha dado en un muro. Parado (final), en suelo duro
  // repiquetea antes de quedarse quieto; a veces, además, sale rodando
  casing(x, y, gm, final, k, v = 3, on = '') {
    if (!this.ready || !this.lis || Math.hypot(x - this.lis.x, y - this.lis.y) > 32) return; const [set, tune, loud, size] = CASE[k] || CASE['556'], soft = gm === GM.SAND || gm === GM.DIRT || gm === GM.GRASS;
    const how = on === 'car' ? 'metal' : on === 'wall' ? '' : soft ? 'soft' : gm === GM.GRAVEL || gm === GM.RUBBLE ? 'gravel' : gm === GM.WOODF ? 'wood' : gm === GM.WATER ? 'soft' : ''; if (final && how && how !== 'wood' && Math.random() < 0.6) return;
    const key = how ? 'cas_' + how : final && this.buf.has(`cas_${set}_f`) ? `cas_${set}_f` : 'cas_' + set, rate = (how ? size : tune) * rnd(0.94, 1.07); this.play(key, x, y, { rate, gain: 0.26 * loud * (how === 'soft' ? 0.42 : how === 'gravel' ? 0.8 : 1) * (final ? (how ? 0.2 : 0.42) : clamp(Math.pow(v / 5, 0.85), 0.1, 1.1)), wet: 0.14, z: on === 'car' ? 1.6 : 0.05 });
  }
  voice(kind, x, y, id) { if (!this.ready) return; const v = this.buf.get('voice_' + kind); if (!v) return; this.play('voice_' + kind, x, y, { buf: v[(id * 3 + R.int(0, 2)) % v.length], rate: 0.88 + (id % 6) * 0.045, gain: kind === 'pain' ? 0.9 : 1.15, wet: 0.4 }); }
  // voces: cada frase está grabada (voiceBank.js) y se descomprime la primera vez que hace falta; después se guarda
  initSpeech() { this.vcache = new Map(); this.vreq = new Map(); this.lastVar = {}; loadVoices(); if (this.g.case) loadUnits(); }
  voiceKey(lang, sit, v, spk, radio) { return lang + '|' + sit + '|' + v + '|' + spk + '|' + (radio ? 1 : 0); }
  requestVoice(lang, sit, v, spk, radio, play, woman) {
    const key = this.voiceKey(lang, sit, v, spk, radio) + (woman ? 'm' : ''), w = this.vreq.get(key); if (w) { if (play) w.push(play); return; } const c = clip(lang, sit, v, spk, woman); if (!c) return; const L = play ? [play] : []; this.vreq.set(key, L);
    this.ctx.decodeAudioData(c.d).then((b) => { if (radio) { const a = radioize(b.getChannelData(0), v * 7 + spk, b.sampleRate), r = this.ctx.createBuffer(1, a.length, b.sampleRate); r.copyToChannel(a, 0); b = r; } const q = { b, rate: c.rate }; this.vcache.set(key, q); while (this.vcache.size > 220) this.vcache.delete(this.vcache.keys().next().value); for (const p of L) if (this.ctx.currentTime - p.t < 1.2) this.playVoice(q, p); }).catch((e) => console.warn('Voz sin descomprimir:', key, e && e.message)).finally(() => this.vreq.delete(key));
  }
  // precalienta en segundo plano las frases más frecuentes
  prewarm(list) { for (const [lang, sit, spk, radio] of list) { const L = LINES[lang][sit]; if (!L) continue; for (let v = 0; v < L.length - 1; v++) { const key = this.voiceKey(lang, sit, v, spk, radio || L[0] === 'r'); if (!this.vcache.has(key)) this.requestVoice(lang, sit, v, spk, radio || L[0] === 'r', null); } } }
  playVoice({ b, rate }, p) {
    if (p.headset) this.play(null, this.lis ? this.lis.x : p.x, this.lis ? this.lis.y : p.y, { buf: b, gain: 0.5 * p.gain, wet: 0, noDelay: true, rate, z: 1.6 });
    else this.play(null, p.x, p.y, { buf: b, gain: 1.15 * p.g * p.gain, wet: 0.3, rate, z: 1.6 });
  }
  speak(lang, sit, x, y, spk = 0, o = {}) {
    if (!this.ready) return 0; if (this.g.case) { const q = unitTongue(this.g.case.unit, lang, sit); if (!q) return 0; [lang, sit] = q; } const L = LINES[lang] && LINES[lang][sit]; if (!L) return 0; if (!this.vcache) this.initSpeech();
    const mode = L[0], nv = L.length - 1, lk = lang + sit + spk; let v = o.variant ?? R.int(0, nv - 1);
    if (nv > 1 && this.lastVar[lk] === v) v = (v + 1) % nv; this.lastVar[lk] = v;
    const radio = mode === 'r' || !!o.headset, key = this.voiceKey(lang, sit, v, spk, radio) + (o.woman ? 'm' : '');
    const play = { x, y, headset: !!o.headset, gain: o.gain ?? 1, g: mode === 's' ? 1.55 : mode === 'w' ? 0.32 : mode === 'p' ? 1.2 : mode === 'r' ? 0.8 : 1, t: this.ctx.currentTime };
    const b = this.vcache.get(key);
    if (b) { this.vcache.delete(key); this.vcache.set(key, b); this.playVoice(b, play); return speechDur(lang, sit); }
    this.requestVoice(lang, sit, v, spk, radio, play, o.woman);
    return speechDur(lang, sit);
  }
  // táser: el chasquido del arco, diecinueve veces por segundo, con el clic grabado de un interruptor
  zap(x, y) { if (this.ready) for (let i = 0; i < 64; i++) this.play('switch', x, y, { gain: (i < 2 ? 1.1 : 0.42) * (0.85 + Math.random() * 0.3), rate: 2.1 + Math.random() * 0.25, wet: 0.15, at: i / 19 }); }
  // alarma de puerta a pilas: un zumbador de dos tonos, que en la realidad también es electrónico
  // dentro de la máscara: la respiración propia, pegada al oído
  maskBreath(on) { if (!this.ready) return; if (on && !this.mk) { const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.buf.get('resp')[0]; s.loop = true; v.gain.value = 0; v.gain.setTargetAtTime(0.16, this.ctx.currentTime, 0.5); s.connect(v); v.connect(this.sfx); s.start(); this.mk = [s, v]; } else if (!on && this.mk) { const [s, v] = this.mk; v.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15); s.stop(this.ctx.currentTime + 0.8); this.mk = null; } }
  buzzer(x, y) { if (!this.ready) return; if (!this.bz) { const sr = this.ctx.sampleRate, n = sr * 9, b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr, u = t % 0.5, f = u < 0.25 ? 2960 : 2350; p += f / sr; d[i] = Math.tanh(Math.sin(p * 6.2832) * 3) * 0.3 * Math.min(1, (u % 0.25) * 400) * Math.min(1, (0.25 - (u % 0.25)) * 400); } this.bz = b; } this.play(null, x, y, { buf: this.bz, gain: 0.8, wet: 0.35 }); }
  radio(x, y) { this.play('radio', x, y, { gain: 0.4, wet: 0.1 }); }
  hurt(k) { if (!this.ready) return; this.play('hurt', this.lis.x, this.lis.y, { gain: 0.8 * k, wet: 0, noDelay: true }); this.ring(0.35 * k); }
  // wait: el estampido que deja sordo se oye entero; el oído se cierra después
  ring(a, wait = 0) {
    if (!this.ready) return; const t = this.ctx.currentTime + wait, cur = this.tinG.gain.value;
    this.tinG.gain.cancelScheduledValues(t); this.tinG.gain.setValueAtTime(Math.max(cur, 0), t); this.tinG.gain.linearRampToValueAtTime(Math.min(0.06, cur + a * 0.12), t + 0.05); this.tinG.gain.setTargetAtTime(0, t + 0.3, 1.2 + a * 3);
    this.muffle.frequency.cancelScheduledValues(t); this.muffle.frequency.setValueAtTime(this.muffle.frequency.value, t); this.muffle.frequency.linearRampToValueAtTime(Math.max(700, 20000 - a * 50000), t + 0.04); this.muffle.frequency.setTargetAtTime(20000, t + 0.2, 0.6 + a * 2.5);
  }
  // ------------------------------------------------ emisores en bucle y ambiente
  dropEmitters(k) { for (const e of this.emit) if (e.ck === k) { try { e.s.stop(); } catch (x) {} for (const n of [e.s, e.g, e.f, e.pn, e.sd]) n.disconnect(); } this.emit = this.emit.filter((e) => e.ck !== k); }
  // una máquina que se para: el tono se viene abajo y calla
  stopAt(key, x, y) { const t = this.ctx.currentTime; for (const e of this.emit.slice()) { if (e.key !== key || Math.hypot(e.x - x, e.y - y) > 2.5) continue; try { e.s.playbackRate.setTargetAtTime(0.25, t, 0.5); e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t + 0.3, 0.45); e.s.stop(t + 3); } catch (q) {} this.emit.splice(this.emit.indexOf(e), 1); } }
  addEmitter(key, x, y, gain, ck) {
    const C = this.ctx, b = this.buf.get('loop_' + key); if (!b) return;
    const s = C.createBufferSource(); s.buffer = b[0]; s.loop = true; s.playbackRate.value = rnd(0.96, 1.04);
    const g = C.createGain(); g.gain.value = 0; const f = C.createBiquadFilter(); f.type = 'lowpass'; const pn = this.space.spot(this.sfx);
    s.connect(g); g.connect(f); f.connect(pn.in); const sd = C.createGain(); sd.gain.value = 0; f.connect(sd);
    this.loopTo(sd, x, y);
    s.start(C.currentTime + rnd(0, 1)); this.emit.push({ key, x, y, gain, g, f, pn, sd, s, ck });
  }
  // vigila que no haya cortes y ajusta cuánto se mezcla a la vez: menos voces y menos rebotes si el juego va ahogado o el hilo del sonido no llega
  watch(dt) {
    const w = this.wd; if ((w.t += dt) < 1) return; w.t = 0; const S = this.ctx.playbackStats, n = S ? S.underrunEvents || 0 : 0, d = n - w.n; w.n = n; w.age = (w.age || 0) + 1;
    if (d > 0 && w.age > 6) { w.ok = 0; w.bad += d; w.shed = Math.min(3, w.shed + 1); if (w.bad >= 4 && !w.up) { w.up = 1; try { localStorage.setItem('uc2.snd', String(Math.min(0.1, margin() + 0.02).toFixed(3))); } catch (e) { /* sin almacenamiento */ } } } else if ((w.ok = (w.ok || 0) + 1) > 25 && w.shed) { w.ok = 0; w.shed--; }
    this.thin = Math.max(w.shed, this.g.load | 0); this.vox.max = [48, 38, 28, 22][this.thin];
  }
  update(dt, st) {
    if (!this.ready) return; this.watch(dt); if (this.lis) { this.vehicle.update(dt); this.war.update(dt); const A = this.g.fly, me = this.g.player && this.g.player.a.ride; if (A && !A.scene) { if (A.H) this.air.heli(A.H, this.lis, me && me.hide); if (me && A.k === 'par') this.air.set('wind', 0.16 + 0.1 * Math.min(1, me.z / 40), 3200); } this.air.update(); } const C = this.ctx, t = C.currentTime, L = st.listener, W = this.g.world;
    this.lis = { x: L.x, y: L.y }; this.clothes(dt); if (this.org) this.room.update(dt);
    // campo acústico (en un hilo aparte): solo si el oyente se ha movido o ha cambiado el aire a su alcance
    this._sfT = (this._sfT || 0) - dt; if (this._sfT <= 0) { const F = this.field || (this.field = new FieldRunner(W)); if (F.stale(L.x, L.y)) { F.run(L.x, L.y); this._sfT = 0.25; } }
    // emisores
    this._emT = (this._emT || 0) - dt;
    if (this._emT <= 0) { this._emT = 0.12; if (this.pass) this.passing(t); for (const e of this.emit) { const d = dist(e.x, e.y, L.x, L.y); if (d > 75) { e.g.gain.setTargetAtTime(0, t, 0.3); continue; } const P = this.prop(e.x, e.y, 1); e.g.gain.setTargetAtTime(P.g * e.gain * 0.55, t, 0.12); e.f.frequency.setTargetAtTime(P.lp, t, 0.12); e.pn.set(P, t, 0.12); e.sd.gain.setTargetAtTime(Math.sqrt(P.g) * e.gain * 0.12, t, 0.2); } }
    // viento según interior/exterior
    const inside = st.indoor; this.gustT -= dt; if (this.gustT <= 0) { this.gustT = rnd(6, 14); this.gust = rnd(0.6, 1); } // rachas largas y suaves
    const du = (this.du = L ? dustAt(this.g, L.x, L.y) * (this.g.storm && this.g.storm.S ? 1 : 0.4) : 0); this.windG.gain.setTargetAtTime((inside ? 0.012 : st.night ? 0.035 : 0.05) * this.gust + du * (inside ? 0.045 : 0.2) * (0.75 + 0.35 * this.gust), t, du > 0.05 ? 1.2 : 3); this.windLP.frequency.setTargetAtTime((inside ? 260 : 500 + 500 * this.gust) + du * (inside ? 160 : 1500), t, du > 0.05 ? 1.2 : 3);
    // respiración y latido del operador
    const P = st.player;
    if (P) {
      // solo con esfuerzo de verdad, y bajita: de unas 24 respiraciones por minuto a unas 44 sin aliento. Con menos esfuerzo entra por la nariz y no se oye
      this.breathT -= dt; const q = clamp((P.breath - 0.42) / 0.6, 0, 1); if (q > 0 && this.breathT <= 0) { const inn = this.breathIn, cyc = 60 / (24 + 20 * q); this.play(inn ? 'breath_in' : 'breath_out', L.x, L.y, { gain: (inn ? 0.05 : 0.075) * (0.35 + 0.65 * q) * rnd(0.85, 1.1), wet: 0.02, noDelay: true, rate: rnd(0.95, 1.05) * (0.94 + 0.14 * q) }); this.breathIn = !inn; this.breathT = cyc * (inn ? 0.44 : 0.56) * rnd(0.93, 1.09); } else if (!q) this.breathIn = true;
      this.heartT -= dt; if (P.heart > 0 && this.heartT <= 0) { this.play('heartbeat', L.x, L.y, { gain: P.heart * 0.5, wet: 0, noDelay: true }); this.heartT = 1.05 - P.heart * 0.45; }
    }
    // ambiente lejano y vida
    const T = this.timers; for (const k in T) T[k] -= dt;
    if (!st.night && T.birds <= 0) { T.birds = rnd(2.5, 8); const trees = st.trees; if (trees.length) { const tr = trees[R.int(0, trees.length - 1)]; if (dist(tr.x, tr.y, L.x, L.y) < 45) this.play('birds', tr.x, tr.y, { gain: 0.55, wet: 0.3, z: 5 }); } }
    if (st.night && T.crick <= 0) { T.crick = rnd(0.8, 2.5); const a = rnd(0, 6.28), r = rnd(6, 25); this.play('cricket', L.x + Math.cos(a) * r, L.y + Math.sin(a) * r, { gain: 0.35, wet: 0.2, z: 0 }); }
    if (st.night && T.dog <= 0) { T.dog = rnd(14, 35); this.far('dog', rnd(0, 6.28), 0.12, 900); }
    if (this.g.case) T.battle = T.boom = T.heli = 60; // una operación de policía es en una ciudad en paz: ni combates, ni explosiones, ni helicópteros de fondo
    if (this.g.warView) T.battle = T.boom = 20; // en guerra suena lo que ocurre (war.js), no un combate de fondo inventado
    if (T.battle <= 0) { T.battle = rnd(7, 22); const a = rnd(0, 6.28), w = R.pick(['akm', 'akm', 'pkm', 'ak74', 'm4']), n = R.int(2, 9), gap = 60 / (w === 'pkm' ? 680 : 600), g = rnd(0.05, 0.16); for (let k = 0; k < n; k++) this.far('gund_' + w, a, g * rnd(0.8, 1.1), rnd(700, 1500), k * gap * rnd(0.9, 1.3)); }
    if (T.boom <= 0) { T.boom = rnd(40, 100); this.far('boom', rnd(0, 6.28), rnd(0.12, 0.3), 600); }
    if (T.heli <= 0) { T.heli = rnd(80, 160); this.heli(); }
  }
  far(key, ang, g, lp, at = 0) { this.play(key, this.lis.x, this.lis.y, { pr: { g, lp, pan: Math.cos(ang) * 0.8, dx: Math.cos(ang) * 500, dy: Math.sin(ang) * 500, d: 500, delay: 0, tr: 1 }, at, wet: 0.2, bus: this.ambBus }); }
  heli() {
    const C = this.ctx, b = this.pick('heli'); if (!b) return; const s = C.createBufferSource(); s.buffer = b; const g = C.createGain(); g.gain.value = 0.32; const pn = this.space.spot(this.ambBus), t = C.currentTime, dir = R.next() < 0.5 ? -1 : 1, H = (this.pass = { t, dir, y: rnd(-260, 260), pn });
    s.connect(g); g.connect(pn.in); this.passing(t, 0.001); s.start(t); s.onended = () => { if (this.pass === H) this.pass = null; for (const n of [s, g, pn]) n.disconnect(); };
  }
  // el helicóptero lejano cruza de lado a lado en trece segundos
  passing(t, tc = 0.12) { const H = this.pass, k = clamp((t - H.t) / 13, 0, 1) * 2 - 1; H.pn.set({ pan: 0.9 * H.dir * k, dx: 420 * H.dir * k, dy: H.y, up: 130 }, t, tc);
  }
}
