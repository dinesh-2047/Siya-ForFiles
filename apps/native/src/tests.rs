#[test]
fn windows_listener_requires_opt_in() {
    #[cfg(windows)]
    assert!(!crate::gesture::ENABLED.load(std::sync::atomic::Ordering::Relaxed));
}

#[test]
fn production_assets_are_local_and_scopes_are_narrow() {
    let config = include_str!("../tauri.conf.json");
    assert!(config.contains("\"frontendDist\": \"../web/out\""));
    let grants = include_str!("../capabilities/main.json");
    assert!(!grants.contains("fs:read-all"));
    assert!(!grants.contains("fs:write-all"));
    assert!(!grants.contains("fs:scope-home"));
    assert!(!grants.contains("shell:"));
}
