// Interfaz en cooperativo: la sala enseña a los dos quién está listo y con qué arma; el equipo propio del invitado llega a la partida
// en las dos máquinas, y la ruta y los marcadores se comparten en los dos sentidos.
import { informe } from './comprobar.mjs';
import { servidor, salaDe, enMarcha, espera, G } from './navegador.mjs';
export default async function () {
  const R = informe('Interfaz en cooperativo · dos navegadores'), srv = await servidor(); let S;
  try {
    S = await salaDe(srv.url, { map: 'terr', seed: 4242 }, [{ mpName: 'Beto', role: 'medic' }], false); const [A, B] = S.P; const sala = (p) => G(p, () => [...document.querySelectorAll('#mpList .mpRow:not(.empty)')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const pronto = async (p, f, a, n = 40) => { for (let i = 0; i < n; i++) { if (await G(p, f, a)) return true; await p.waitForTimeout(300); } return false; };
    const s0 = await sala(A); R.si(/Beto.*Médico.*Preparándose/.test(s0[1]), 'el anfitrión ve al invitado, su rol y que se está preparando', s0[1]); R.si((await sala(B)).length === 2 && await G(B, () => !document.getElementById('mpReady').hidden) && await G(A, () => document.getElementById('mpReady').hidden), 'el invitado puede decir que está listo; el anfitrión no lo necesita');
    // equipo propio del invitado
    await B.click('#mNav [data-go=kit]'); await B.click('#kitTabs button:nth-child(4)'); await B.click('#kitR .li:nth-child(5)'); await B.waitForTimeout(200); const kit = await G(B, () => document.getElementById('kitKg').textContent); await G(B, () => window.__menuGo('play', 'coop')); await B.click('#mpReady'); R.si(await pronto(A, () => /Listo/.test(document.querySelectorAll('#mpList .mpRow')[1].innerText)), 'al marcarse listo, se ve en la otra máquina', (await sala(A))[1]);
    R.si(await G(B, () => document.querySelector('#plan h3').textContent) === await G(A, () => window.__theatre.pl.op.name), 'los dos ven la misma operación');
    // plan compartido
    await G(A, () => { const pl = window.__theatre.pl; pl.sel.mk.push({ x: 500, y: 500, k: 'observar' }); pl.map.note(); }); R.si(await pronto(B, () => (window.__theatre.pl.sel.mk || []).length === 1), 'un marcador del anfitrión aparece en el mapa del invitado antes de salir');
    await A.click('#go'); await enMarcha(A, B); await espera(A, 1); const q = await Promise.all([A, B].map((p) => G(p, () => { const g = window.__game, b = g.humans[1]; return { arma: b.primary && b.primary.id, kg: b.inv.weight().toFixed(1).replace('.', ',') + ' kg', mk: g.tac.mk.length }; }))); R.si(q[0].arma === 'm1014' && q[1].arma === 'm1014' && q[1].kg === kit && q[0].mk === 1 && q[1].mk === 1, 'en la partida, el invitado lleva lo que preparó, y los dos tienen el marcador', JSON.stringify([q, kit]));
    await G(B, () => { const F = window.__game.hud.field; window.__game.tac.rt.push([400, 500], [450, 520]); F.map.note(); }); R.si(await pronto(A, () => window.__game.tac.rt.length === 2), 'una ruta trazada por el invitado llega al anfitrión'); await G(A, () => { window.__game.tac.mk = []; window.__game.hud.field.map.note(); }); R.si(await pronto(B, () => window.__game.tac.mk.length === 0), 'y el anfitrión puede borrar un marcador para todos');
    // la señalización solo sirve para encontrarse: si la carga la deja sin latido, la partida sigue por su enlace directo
    R.igual([...A.errores, ...B.errores].filter((e) => !/PeerJS: +Error: Lost connection to server/.test(e)), [], 'sin errores en ninguna de las dos');
  } finally { if (S) await S.cerrar(); srv.cerrar(); }
  return R.fin();
}
