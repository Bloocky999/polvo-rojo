// Amigos e invitaciones, con dos navegadores y un servidor de mensajes local: el enlace de amistad los empareja sin preguntar, cada uno ve lo que hace el
// otro, invitar abre la sala y la tarjeta mete al otro dentro, el enlace de sala entra solo, y al quitar a alguien deja de verte. Lo publicado va cifrado.
import { informe } from './comprobar.mjs';
import { servidor, navegador, pagina, senal, retransmisor, G } from './navegador.mjs';
export default async function () {
  const R = informe('Amigos e invitaciones · dos navegadores'), srv = await servidor(), S = await senal(), M = await retransmisor(), brs = [], dir = srv.url + '?peerhost=' + S.host + '&relay=' + M.url;
  const abre = async (n, tag, hash = '') => { const br = await navegador(); brs.push(br); return pagina(br, dir + hash, Object.assign({ seed: 777 }, n ? { mpName: n } : {}), tag); }, hasta = async (p, f, a, n = 60) => { for (let i = 0; i < n; i++) { if (await G(p, f, a)) return true; await p.waitForTimeout(250); } return false; };
  const foto = async (p, n) => { if (process.env.FOTOS) { await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${process.env.FOTOS}/${n}.png`, timeout: 90000 }); } };
  try {
    const A = await abre('Ana', 'A'), enlace = await G(A, () => window.__social.link()); R.si(/#amigo=[a-z2-9]{20}\.[a-z2-9]{8}\.Ana$/.test(enlace), 'el enlace de amistad lleva el identificador, la clave y el nombre');
    await hasta(A, () => window.__social.conns.length > 0); await G(A, () => { window.__crudo = []; const c = window.__social.conns[0], f = c.onmsg; c.onmsg = (t, p) => { window.__crudo.push(t + ' ' + new TextDecoder().decode(p)); f(t, p); }; });
    const B = await abre('Beto', 'B', enlace.slice(enlace.indexOf('#'))); R.si(await hasta(A, () => window.__social.L[0]?.n === 'Beto' && window.__social.on.size === 1) && await hasta(B, () => window.__social.L[0]?.st === 'ok' && window.__social.on.size === 1), 'al abrirlo, los dos quedan como amigos y se ven conectados, sin aceptar nada');
    R.si(await G(A, () => window.__crudo.length > 0 && !window.__crudo.some((s) => /Beto|menu|polvorojo\/v1\/s\/(b|p)/.test(s))), 'lo que pasa por el servidor va cifrado y en canales sin nombre');
    // invitar desde la portada: abre la sala sola
    await A.click('#netBtn'); R.si(await hasta(A, () => /En el menú/.test(document.querySelector('#frList .fr small')?.textContent)), 'la lista dice qué hace cada uno', await G(A, () => document.querySelector('#frList')?.innerText)); await foto(A, 'amigos'); await A.click('#frList .fr .btn');
    R.si(await hasta(B, () => !!document.querySelector('#invites .invC')), 'al invitar se abre una sala y a Beto le sale la tarjeta', await G(B, () => document.querySelector('#invites')?.innerText)); await foto(B, 'tarjeta'); R.si(await hasta(B, () => /^En una sala/.test(document.querySelector('#frList .fr small')?.textContent)), 'y en su lista ve que Ana está en una sala');
    await B.click('#invites .btn'); R.si(await hasta(A, () => document.querySelectorAll('#mpList .mpRow:not(.empty)').length === 2, null, 120) && await hasta(B, () => document.querySelectorAll('#mpList .mpRow:not(.empty)').length === 2), 'con «Entrar» queda dentro, sin escribir ningún código'); await foto(A, 'sala'); await foto(B, 'invitado');
    // cambiar de mapa con la sala abierta
    await G(A, () => window.__menuGo('home')); await A.click('#hmGo [data-k=karz]'); R.si(await hasta(B, () => document.body.classList.contains('karz'), null, 80), 'el anfitrión cambia a Karzhán con la sala abierta y el invitado lo ve');
    // enlace de sala: entra directo; quien no es amigo queda a un clic de serlo
    const cod = await G(A, () => document.getElementById('mpCodeShow').textContent), C = await abre('Carla', 'C', '#sala=' + cod); R.si(await hasta(A, () => document.querySelectorAll('#mpList .mpRow:not(.empty)').length === 3, null, 120), 'el enlace de la sala mete a Carla directamente'); R.si(await hasta(A, () => [...document.querySelectorAll('#frList .fr')].some((e) => /Carla[\s\S]*Añadir/.test(e.innerText))), 'y Ana puede añadirla como amiga');
    await G(A, () => [...document.querySelectorAll('#frList .fr')].find((e) => /Carla/.test(e.innerText)).querySelector('.btn').click()); R.si(await hasta(C, () => /quiere ser tu amigo/.test(document.getElementById('invites').innerText)), 'a Carla le llega la petición'); await C.click('#invites .btn'); R.si(await hasta(A, () => window.__social.get(window.__social.L.find((f) => f.n === 'Carla')?.id)?.st === 'ok'), 'y al aceptarla son amigas');
    // quitar
    const idB = await G(B, () => window.__social.id); await G(A, (id) => window.__social.remove(id), idB); R.si(await hasta(B, () => ![...window.__social.on.keys()].includes(window.__social.L[0].id)), 'al quitar a Beto, él deja de verla conectada');
    R.igual([...A.errores, ...B.errores, ...C.errores].filter((e) => !/404|PeerJS/.test(e)), [], 'sin errores en ninguna');
  } finally { for (const b of brs) await b.close(); S.cerrar(); M.cerrar(); srv.cerrar(); }
  return R.fin();
}
