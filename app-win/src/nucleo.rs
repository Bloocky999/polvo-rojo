//! Lo que no depende de Windows: la lista firmada de archivos, dónde están, y cómo se actualizan.
//! Cada archivo se guarda con su huella (sha256) por nombre, así que una versión nueva nunca pisa a la que se está usando: se baja lo que falta, se comprueba,
//! y solo entonces se cambia la lista. Si algo falla por el camino, se sigue con la versión que había.
use base64::Engine;
use ed25519_dalek::{Signature, VerifyingKey};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, RwLock};
use std::time::Duration;

/// Solo vale lo que venga firmado con la clave privada que corresponde a esta. La privada no está en el repositorio.
pub const CLAVE: &str = match option_env!("AVANZADA_CLAVE") { Some(c) => c, None => "F1K5kBQFT01lcMqA17+mQTUUP8w23/hERb1uTKtRcjQ=" };
/// Versión del programa (no del juego). Se sube al cambiar algo de esta carpeta.
pub const PROGRAMA: u32 = 1;
const ORIGENES: [&str; 2] = ["https://bloocky999.github.io/polvo-rojo/app/", "https://raw.githubusercontent.com/Bloocky999/polvo-rojo/main/app/"];
const TOPE: u64 = 64 << 20;

#[derive(Deserialize, Clone, Debug)]
pub struct Programa { pub v: u32, pub sha: String, pub n: u64 }
#[derive(Deserialize, Clone, Debug)]
pub struct Lista { pub v: u64, pub files: HashMap<String, (String, u64)>, pub exe: Option<Programa> }

/// Lo que enseña la pantalla de arranque y el aviso de versión nueva.
#[derive(Clone, Debug, PartialEq)]
pub enum Fase { Mirando, Bajando(u64, u64), Listo }

pub struct Juego {
    datos: PathBuf,
    incluido: PathBuf,
    origenes: Vec<String>,
    clave: VerifyingKey,
    lista: RwLock<Option<Arc<Lista>>>,
    lista_nueva: Mutex<Option<Arc<Lista>>>,
    fase: Mutex<Fase>,
    trabajo: Mutex<()>,
    red: ureq::Agent,
}

fn huella(d: &[u8]) -> String { Sha256::digest(d).iter().map(|b| format!("{b:02x}")).collect() }
fn es_huella(s: &str) -> bool { s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit()) }
/// Escribe en un archivo aparte y lo pone en su sitio de una vez: un corte de luz no deja archivos a medias.
fn guardar(p: &Path, d: &[u8]) -> std::io::Result<()> {
    let t = p.with_extension(format!("{}.tmp", std::process::id()));
    std::fs::write(&t, d)?;
    std::fs::rename(&t, p).inspect_err(|_| { let _ = std::fs::remove_file(&t); })
}

impl Juego {
    /// datos: carpeta donde se guardan las versiones que se bajan · incluido: la que trae el instalador
    pub fn nuevo(datos: PathBuf, incluido: PathBuf, clave: &str, origen: Option<String>) -> Self {
        let _ = std::fs::create_dir_all(datos.join("f"));
        let k: [u8; 32] = base64::engine::general_purpose::STANDARD.decode(clave).expect("clave").try_into().expect("clave");
        let red = ureq::AgentBuilder::new().timeout_connect(Duration::from_secs(5)).timeout_read(Duration::from_secs(20)).user_agent("Avanzada").build();
        let j = Juego {
            origenes: match origen { Some(o) => vec![o], None => ORIGENES.iter().map(|s| s.to_string()).collect() },
            clave: VerifyingKey::from_bytes(&k).expect("clave"), datos, incluido, red,
            lista: RwLock::new(None), lista_nueva: Mutex::new(None), fase: Mutex::new(Fase::Mirando), trabajo: Mutex::new(()),
        };
        let a = j.leer(&j.datos).filter(|l| j.completa(l));
        let b = j.leer(&j.incluido);
        let mejor = match (a, b) { (Some(a), Some(b)) => Some(if a.v >= b.v { a } else { b }), (a, b) => a.or(b) };
        *j.lista.write().unwrap() = mejor.map(Arc::new);
        j
    }
    fn abrir(&self, t: &[u8], f: &str) -> Option<Lista> {
        let s = base64::engine::general_purpose::STANDARD.decode(f.trim()).ok()?;
        self.clave.verify_strict(t, &Signature::from_slice(&s).ok()?).ok()?;
        let l: Lista = serde_json::from_slice(t).ok()?;
        (l.files.values().all(|(s, _)| es_huella(s)) && l.exe.as_ref().is_none_or(|e| es_huella(&e.sha))).then_some(l)
    }
    fn leer(&self, d: &Path) -> Option<Lista> { self.abrir(&std::fs::read(d.join("version.json")).ok()?, &std::fs::read_to_string(d.join("version.sig")).ok()?) }
    fn ruta(&self, sha: &str, n: u64) -> Option<PathBuf> {
        [&self.datos, &self.incluido].into_iter().map(|d| d.join("f").join(sha)).find(|p| std::fs::metadata(p).is_ok_and(|m| m.len() == n))
    }
    fn completa(&self, l: &Lista) -> bool { l.files.values().all(|(s, n)| self.ruta(s, *n).is_some()) }

    pub fn version(&self) -> u64 { self.lista.read().unwrap().as_ref().map_or(0, |l| l.v) }
    pub fn fase(&self) -> Fase { self.fase.lock().unwrap().clone() }
    pub fn hay_juego(&self) -> bool { self.lista.read().unwrap().is_some() }
    pub fn hay_nueva(&self) -> bool { self.lista_nueva.lock().unwrap().is_some() }
    /// Al cargar la página desde cero se pasa a la versión que se haya bajado. Nunca a media partida: los archivos de la que está en marcha siguen ahí.
    pub fn estrenar(&self) -> bool { if let Some(n) = self.lista_nueva.lock().unwrap().take() { *self.lista.write().unwrap() = Some(n); true } else { false } }
    /// Contenido de un archivo del juego
    pub fn archivo(&self, p: &str) -> Option<Vec<u8>> {
        let l = self.lista.read().unwrap().clone()?;
        let (s, n) = l.files.get(p)?;
        std::fs::read(self.ruta(s, *n)?).ok()
    }

    fn pedir(&self, u: &str, tope: u64) -> Result<Vec<u8>, String> {
        let r = self.red.get(u).call().map_err(|e| e.to_string())?;
        let mut d = Vec::new();
        r.into_reader().take(tope + 1).read_to_end(&mut d).map_err(|e| e.to_string())?;
        if d.len() as u64 > tope { return Err("demasiado grande".into()); }
        Ok(d)
    }
    fn bajar(&self, sha: &str, n: u64) -> Result<PathBuf, String> {
        if let Some(p) = self.ruta(sha, n) { return Ok(p); }
        if n > TOPE { return Err("demasiado grande".into()); }
        let mut e = String::new();
        for o in &self.origenes {
            match self.pedir(&format!("{o}f/{sha}"), n) {
                Ok(d) if huella(&d) == sha => { let p = self.datos.join("f").join(sha); guardar(&p, &d).map_err(|e| e.to_string())?; return Ok(p); }
                Ok(_) => e = format!("{sha}: no coincide"),
                Err(x) => e = x,
            }
        }
        Err(e)
    }
    /// Mira si hay versión nueva y, si la hay, baja lo que falta. Devuelve si ha quedado lista una nueva.
    pub fn actualizar(&self) -> Result<bool, String> {
        let _uno = self.trabajo.lock().unwrap();
        let r = self.actualizar1();
        *self.fase.lock().unwrap() = Fase::Listo;
        r
    }
    fn actualizar1(&self) -> Result<bool, String> {
        let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs());
        let tengo = self.lista_nueva.lock().unwrap().as_ref().map_or(0, |l| l.v).max(self.version());
        let (mut error, mut hay): (String, Option<(Lista, Vec<u8>, String)>) = (String::new(), None);
        for o in &self.origenes {
            let par = self.pedir(&format!("{o}version.json?t={t}"), 1 << 20).and_then(|j| Ok((j, String::from_utf8(self.pedir(&format!("{o}version.sig?t={t}"), 4096)?).map_err(|e| e.to_string())?)));
            match par { Ok((j, s)) => match self.abrir(&j, &s) { Some(l) => { hay = Some((l, j, s)); break; } None => error = "la firma no es válida".into() }, Err(e) => error = e }
        }
        let Some((l, j, s)) = hay else { return Err(error) };
        if let Some(e) = l.exe.as_ref().filter(|e| e.v > PROGRAMA) { let _ = self.bajar(&e.sha, e.n); } // el programa nuevo se pone al cerrar (main.rs)
        if l.v <= tengo { return Ok(false); }
        let mut faltan: Vec<(String, u64)> = l.files.values().filter(|(s, n)| self.ruta(s, *n).is_none()).cloned().collect();
        faltan.sort(); faltan.dedup();
        let total = faltan.iter().map(|f| f.1).sum();
        let mut van = 0;
        *self.fase.lock().unwrap() = Fase::Bajando(0, total);
        for (sha, n) in &faltan { self.bajar(sha, *n)?; van += n; *self.fase.lock().unwrap() = Fase::Bajando(van, total); }
        let d = &self.datos; // primero la firma: si se corta entre las dos, no casan y se usa la incluida hasta la próxima vez
        guardar(&d.join("version.sig"), s.as_bytes()).and_then(|_| guardar(&d.join("version.json"), &j)).map_err(|e| e.to_string())?;
        *self.lista_nueva.lock().unwrap() = Some(Arc::new(l));
        Ok(true)
    }
    /// Programa nuevo ya bajado y comprobado, si lo hay
    pub fn programa(&self) -> Option<PathBuf> {
        let l = self.lista_nueva.lock().unwrap().clone().or_else(|| self.lista.read().unwrap().clone())?;
        let e = l.exe.as_ref().filter(|e| e.v > PROGRAMA)?;
        let p = self.ruta(&e.sha, e.n)?;
        (huella(&std::fs::read(&p).ok()?) == e.sha).then_some(p)
    }
    /// Borra lo de versiones viejas. Se llama al arrancar, cuando nadie lo usa.
    pub fn limpiar(&self) {
        let Some(l) = self.lista.read().unwrap().clone() else { return };
        let mut vale: std::collections::HashSet<&str> = l.files.values().map(|(s, _)| s.as_str()).collect();
        if let Some(e) = &l.exe { vale.insert(&e.sha); }
        let Ok(d) = std::fs::read_dir(self.datos.join("f")) else { return };
        for f in d.flatten() { if f.file_name().to_str().is_none_or(|n| !vale.contains(n)) { let _ = std::fs::remove_file(f.path()); } }
    }
}

pub fn tipo(p: &str) -> &'static str {
    match p.rsplit('.').next().unwrap_or("") { "html" => "text/html; charset=utf-8", "js" => "text/javascript; charset=utf-8", "css" => "text/css; charset=utf-8", "webp" => "image/webp", "png" => "image/png", "jpg" => "image/jpeg", "svg" => "image/svg+xml", "woff2" => "font/woff2", "json" => "application/json", "mp3" => "audio/mpeg", _ => "application/octet-stream" }
}
