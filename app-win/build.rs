fn main() {
    println!("cargo:rerun-if-changed=icono.ico");
    #[cfg(windows)]
    { let mut r = winresource::WindowsResource::new(); r.set_icon("icono.ico").set("ProductName", "Avanzada").set("FileDescription", "Avanzada").set_language(0x0c0a); r.compile().unwrap(); }
}
