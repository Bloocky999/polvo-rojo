//! Una actualización de verdad contra un servidor local: node juego.mjs deja la carpeta y aquí se baja. Se pasa por AVZ_A (versión incluida) y AVZ_B (la nueva).
use nucleo::*;
use std::{io::{Read, Write}, net::TcpListener, path::{Path, PathBuf}, sync::{atomic::{AtomicUsize, Ordering::SeqCst}, Arc, Mutex}};
fn servir(dir: Arc<Mutex<PathBuf>>, n: Arc<AtomicUsize>) -> String {
    let l = TcpListener::bind("127.0.0.1:0").unwrap(); let u = format!("http://{}/", l.local_addr().unwrap());
    std::thread::spawn(move || for c in l.incoming().flatten() { let mut c = c; let mut b = [0; 4096]; let k = c.read(&mut b).unwrap_or(0); let q = String::from_utf8_lossy(&b[..k]).to_string(); let p = q.split(' ').nth(1).unwrap_or("/").split('?').next().unwrap()[1..].to_string(); if p.starts_with("f/") { n.fetch_add(1, SeqCst); }
        match std::fs::read(dir.lock().unwrap().join(&p)) { Ok(d) => { let _ = write!(c, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", d.len()); let _ = c.write_all(&d); } Err(_) => { let _ = write!(c, "HTTP/1.1 404 No\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); } } });
    u
}
fn copia(a: &Path, b: &Path) { std::fs::create_dir_all(b.join("f")).unwrap(); for f in ["version.json", "version.sig"] { std::fs::copy(a.join(f), b.join(f)).unwrap(); } for f in std::fs::read_dir(a.join("f")).unwrap().flatten() { std::fs::copy(f.path(), b.join("f").join(f.file_name())).unwrap(); } }
#[test]
fn ciclo() {
    let (Ok(a), Ok(b)) = (std::env::var("AVZ_A"), std::env::var("AVZ_B")) else { eprintln!("sin AVZ_A y AVZ_B: no se prueba"); return };
    let (a, b) = (PathBuf::from(a), PathBuf::from(b)); let t = std::env::temp_dir().join(format!("avz{}", std::process::id())); let _ = std::fs::remove_dir_all(&t); let datos = t.join("datos");
    let malo = t.join("malo"); copia(&b, &malo); let mut j = std::fs::read(malo.join("version.json")).unwrap(); let i = j.len() / 2; j[i] ^= 1; std::fs::write(malo.join("version.json"), j).unwrap();
    let roto = t.join("roto"); copia(&b, &roto); for f in std::fs::read_dir(roto.join("f")).unwrap().flatten() { let mut d = std::fs::read(f.path()).unwrap(); d[0] ^= 1; std::fs::write(f.path(), d).unwrap(); }
    let dir = Arc::new(Mutex::new(malo.clone())); let n = Arc::new(AtomicUsize::new(0)); let u = servir(dir.clone(), n.clone()); let abre = || Juego::nuevo(datos.clone(), a.clone(), CLAVE, Some(u.clone()));
    let g = abre(); let v0 = g.version(); assert!(v0 > 0 && g.hay_juego()); let viejo = g.archivo("juego.js").unwrap();
    assert!(g.actualizar().is_err(), "una lista retocada no vale"); assert!(!g.hay_nueva());
    *dir.lock().unwrap() = roto; assert!(g.actualizar().is_err(), "un archivo cambiado no vale"); assert!(!g.hay_nueva()); assert_eq!(g.archivo("juego.js").unwrap(), viejo);
    *dir.lock().unwrap() = b.clone(); n.store(0, SeqCst); assert!(g.actualizar().unwrap()); let bajados = n.load(SeqCst); assert!(bajados < 6, "solo lo que cambia: {bajados}");
    assert_eq!(g.archivo("juego.js").unwrap(), viejo, "a media partida sigue la misma"); assert!(g.estrenar()); assert!(g.version() > v0); assert_ne!(g.archivo("juego.js").unwrap(), viejo); assert!(!g.actualizar().unwrap());
    let g = abre(); assert!(g.version() > v0, "al volver a abrir, la nueva"); g.limpiar(); assert!(g.archivo("snd/voiceBank.bin").is_some());
    *dir.lock().unwrap() = a.clone(); assert!(!g.actualizar().unwrap(), "no se vuelve atrás"); *dir.lock().unwrap() = t.join("nada"); assert!(g.actualizar().is_err()); assert!(g.archivo("index.html").is_some(), "sin internet también se juega");
    for p in std::fs::read_dir(datos.join("f")).unwrap().flatten() { std::fs::remove_file(p.path()).unwrap(); } let g = abre(); assert_eq!(g.version(), v0, "si falta algo de la bajada, la incluida"); let _ = std::fs::remove_dir_all(&t); println!("bajados {bajados}");
}
