// Avanzada para Windows. La ventana es WebView2, el motor de Edge que ya trae Windows; los archivos del juego salen del disco y las versiones nuevas se bajan
// solas al abrir (nucleo.rs).
#![cfg_attr(windows, windows_subsystem = "windows")]

#[cfg(not(windows))]
fn main() { eprintln!("Este programa es para Windows."); }

#[cfg(windows)]
fn main() { ventana::abrir(); }

#[cfg(windows)]
mod ventana {
    use nucleo::{tipo, Fase, Juego};
    use std::path::PathBuf;
    use std::sync::Arc;
    use std::time::{Duration, Instant};
    use tao::{
        dpi::LogicalSize,
        event::{Event, WindowEvent},
        event_loop::{ControlFlow, EventLoopBuilder},
        platform::windows::{IconExtWindows, WindowBuilderExtWindows},
        window::{Fullscreen, Icon, WindowBuilder},
    };
    use wry::{http::{header, Response}, NewWindowResponse, PermissionKind, PermissionResponse, WebContext, WebViewBuilder, WebViewBuilderExtWindows};

    enum Aviso { Pantalla(Option<bool>), Nueva, Cerrar }
    const ARRANQUE: &str = include_str!("arranque.html");
    const PUENTE: &str = include_str!("puente.js");
    const CADA: Duration = Duration::from_secs(600);

    fn carpeta() -> PathBuf {
        std::env::var_os("AVANZADA_DATOS").map(PathBuf::from).unwrap_or_else(|| PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_else(|| ".".into())).join("Avanzada"))
    }
    fn apuntar(t: &str) {
        use std::io::Write;
        let p = carpeta().join("registro.txt");
        if std::fs::metadata(&p).is_ok_and(|m| m.len() > 200_000) { let _ = std::fs::remove_file(&p); }
        let s = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs());
        if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(p) { let _ = writeln!(f, "{s} {t}"); }
    }
    fn mensaje(t: &str) {
        #[link(name = "user32")]
        extern "system" { fn MessageBoxW(h: isize, t: *const u16, c: *const u16, f: u32) -> i32; }
        let w = |s: &str| s.encode_utf16().chain([0]).collect::<Vec<u16>>();
        unsafe { MessageBoxW(0, w(t).as_ptr(), w("Avanzada").as_ptr(), 0x30); }
    }
    fn navegador(u: &str) { if u.starts_with("https://") { let _ = std::process::Command::new("rundll32").args(["url.dll,FileProtocolHandler", u]).spawn(); } }

    /// Cambia este programa por el nuevo ya bajado. Windows deja renombrar un .exe en marcha, aunque no borrarlo: el viejo se borra la próxima vez.
    fn cambiar(j: &Juego) {
        let (Some(n), Ok(yo)) = (j.programa(), std::env::current_exe()) else { return };
        if std::fs::read(&n).is_ok_and(|a| std::fs::read(&yo).is_ok_and(|b| a == b)) { return; }
        let (viejo, otro) = (yo.with_extension("viejo"), yo.with_extension("nuevo"));
        if std::fs::copy(&n, &otro).is_err() { return; }
        let _ = std::fs::remove_file(&viejo);
        if std::fs::rename(&yo, &viejo).is_ok() {
            if std::fs::rename(&otro, &yo).is_err() { let _ = std::fs::rename(&viejo, &yo); } else { apuntar("programa cambiado por el nuevo"); }
        }
    }

    pub fn abrir() {
        let t0 = Instant::now();
        let datos = carpeta();
        let _ = std::fs::create_dir_all(&datos);
        let yo = std::env::current_exe().unwrap_or_default();
        let _ = std::fs::remove_file(yo.with_extension("viejo"));
        let j = Arc::new(Juego::nuevo(datos.clone(), yo.parent().map(|p| p.join("juego")).unwrap_or_default(), nucleo::CLAVE, std::env::var("AVANZADA_ORIGEN").ok()));
        j.limpiar();
        apuntar(&format!("abre: programa {}, juego {}", nucleo::PROGRAMA, j.version()));

        let bucle = EventLoopBuilder::<Aviso>::with_user_event().build();
        let avisa = bucle.create_proxy();
        { // mira al abrir y luego cada diez minutos
            let (j, avisa) = (j.clone(), avisa.clone());
            std::thread::spawn(move || loop {
                match j.actualizar() { Ok(true) => { apuntar("versión nueva lista"); let _ = avisa.send_event(Aviso::Nueva); } Ok(false) => {} Err(e) => apuntar(&format!("no se ha podido mirar si hay versión nueva: {e}")) }
                std::thread::sleep(CADA);
            });
        }

        let estado = datos.join("ventana.txt");
        let era = std::fs::read_to_string(&estado).unwrap_or_else(|_| "max".into());
        let ventana = WindowBuilder::new()
            .with_title("Avanzada")
            .with_inner_size(LogicalSize::new(1280.0, 760.0))
            .with_min_inner_size(LogicalSize::new(640.0, 400.0))
            .with_maximized(era.contains("max"))
            .with_fullscreen(era.contains("full").then_some(Fullscreen::Borderless(None)))
            .with_background_color((10, 11, 11, 255))
            .with_window_icon(Icon::from_resource(1, None).ok())
            .with_taskbar_icon(Icon::from_resource(1, None).ok())
            .build(&bucle)
            .expect("ventana");

        let mut ctx = WebContext::new(Some(datos.join("perfil")));
        let mut args = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion --autoplay-policy=no-user-gesture-required --force_high_performance_gpu --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows".to_string();
        if let Ok(a) = std::env::var("AVANZADA_ARGS") { args.push(' '); args.push_str(&a); }
        let jp = j.clone();
        let web = WebViewBuilder::new_with_web_context(&mut ctx)
            .with_additional_browser_args(args)
            .with_browser_accelerator_keys(false)
            .with_default_context_menus(false)
            .with_hotkeys_zoom(false)
            .with_devtools(std::env::var_os("AVANZADA_ARGS").is_some())
            .with_general_autofill_enabled(false)
            .with_background_color((10, 11, 11, 255))
            .with_initialization_script(PUENTE.replace("{v}", &nucleo::PROGRAMA.to_string()).replace("{full}", if era.contains("full") { "true" } else { "false" }))
            .with_permission_handler(|k| if matches!(k, PermissionKind::ClipboardRead) { PermissionResponse::Allow } else { PermissionResponse::Default })
            .with_new_window_req_handler(|u, _| { navegador(&u); NewWindowResponse::Deny })
            .with_navigation_handler(|u| if u.starts_with("http://avanzada.localhost") || u.starts_with("avanzada://") || u.starts_with("blob:") || u == "about:blank" { true } else { navegador(&u); false })
            .with_ipc_handler(move |m| { let a = match m.body().as_str() { "pantalla:1" => Aviso::Pantalla(Some(true)), "pantalla:0" => Aviso::Pantalla(Some(false)), "pantalla" => Aviso::Pantalla(None), "cerrar" => Aviso::Cerrar, _ => return }; let _ = avisa.send_event(a); })
            .with_asynchronous_custom_protocol("avanzada".into(), move |_, q, r| {
                let j = jp.clone();
                std::thread::spawn(move || {
                    let p = q.uri().path().trim_start_matches('/').to_string();
                    let (c, t, d) = match p.as_str() {
                        "_arranque" => (200, "text/html; charset=utf-8", ARRANQUE.as_bytes().to_vec()),
                        "_estado" => { let (f, a, b) = match j.fase() { Fase::Mirando => ("mirando", 0, 0), Fase::Bajando(a, b) => ("bajando", a, b), Fase::Listo => ("listo", 0, 0) }; (200, "application/json", format!(r#"{{"fase":"{f}","van":{a},"total":{b},"hay":{},"ms":{}}}"#, j.hay_juego() || j.hay_nueva(), t0.elapsed().as_millis()).into_bytes()) }
                        _ => { let i = p.is_empty() || p == "index.html"; if i && j.estrenar() { apuntar(&format!("estrena el juego {}", j.version())); } let n = if i { "index.html" } else { &p }; match j.archivo(n) { Some(d) => (200, tipo(n), d), None => { apuntar(&format!("falta {n}")); (404, "text/plain", Vec::new()) } } }
                    };
                    r.respond(Response::builder().status(c).header(header::CONTENT_TYPE, t).header(header::CACHE_CONTROL, "no-cache").header(header::CONTENT_LENGTH, d.len()).body(d).unwrap());
                });
            })
            .with_url("avanzada://localhost/_arranque")
            .build(&ventana);
        let web = match web { Ok(w) => w, Err(e) => {
            apuntar(&format!("WebView2: {e}"));
            mensaje("Falta WebView2, el componente de Microsoft con el que se dibuja el juego.\n\nAhora se abrirá su página: descarga el «Instalador de arranque Evergreen», ábrelo y vuelve a entrar.");
            navegador("https://developer.microsoft.com/es-es/microsoft-edge/webview2/#download-section");
            return;
        } };
        let _ = web.focus();
        apuntar(&format!("ventana en {} ms", t0.elapsed().as_millis()));

        bucle.run(move |e, _, c| {
            let _vive = &ctx;
            *c = ControlFlow::Wait;
            let mut cerrar = false;
            match e {
                Event::WindowEvent { event: WindowEvent::CloseRequested, .. } | Event::UserEvent(Aviso::Cerrar) => cerrar = true,
                Event::WindowEvent { event: WindowEvent::Focused(true), .. } => { let _ = web.focus(); }
                Event::UserEvent(Aviso::Pantalla(k)) => {
                    let k = k.unwrap_or(ventana.fullscreen().is_none());
                    ventana.set_fullscreen(k.then_some(Fullscreen::Borderless(None)));
                    let _ = web.evaluate_script(&format!("window.__app&&__app.pantalla({k})"));
                }
                Event::UserEvent(Aviso::Nueva) => { let _ = web.evaluate_script("window.__app&&__app.nueva()"); }
                _ => {}
            }
            if cerrar {
                let _ = std::fs::write(&estado, format!("{} {}", if ventana.is_maximized() { "max" } else { "" }, if ventana.fullscreen().is_some() { "full" } else { "" }));
                ventana.set_visible(false);
                cambiar(&j);
                *c = ControlFlow::Exit;
            }
        });
    }
}
