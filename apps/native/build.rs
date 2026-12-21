fn main() {
    if std::env::var("TARGET").unwrap().ends_with("windows-gnu") {
        // The mobile cdylib has no C entry point on Windows. Avoid MinGW
        // auto-exporting every Rust dependency and exhausting PE ordinals.
        println!("cargo:rustc-cdylib-link-arg=-Wl,--exclude-all-symbols");
    }
    tauri_build::build()
}
