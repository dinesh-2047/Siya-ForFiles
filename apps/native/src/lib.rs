#[cfg(windows)]
mod gesture {
    use std::sync::atomic::{AtomicBool, Ordering};
    use tauri::Emitter;
    use windows_sys::Win32::{
        System::StationsAndDesktops::{CloseDesktop, OpenInputDesktop, DESKTOP_SWITCHDESKTOP},
        UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_CONTROL, VK_MBUTTON},
    };
    pub static ENABLED: AtomicBool = AtomicBool::new(false);
    pub fn watch(app: tauri::AppHandle) {
        std::thread::spawn(move || {
            let (mut last, mut locked, mut ticks) = (false, false, 0u32);
            loop {
                let enabled = ENABLED.load(Ordering::Relaxed);
                std::thread::sleep(std::time::Duration::from_millis(if enabled {
                    24
                } else {
                    500
                }));
                ticks += 1;
                if !enabled || ticks >= 20 {
                    ticks = 0;
                    // Access the current input desktop only to detect a secure desktop transition.
                    let desktop = unsafe { OpenInputDesktop(0, 0, DESKTOP_SWITCHDESKTOP) };
                    let blocked = desktop.is_null();
                    if !desktop.is_null() {
                        unsafe {
                            CloseDesktop(desktop);
                        }
                    }
                    if blocked && !locked {
                        let _ = app.emit("siya-lock", ());
                    }
                    locked = blocked;
                }
                if !enabled || locked {
                    last = false;
                    continue;
                }
                let middle = unsafe { GetAsyncKeyState(VK_MBUTTON as i32) } < 0;
                if middle && !last && unsafe { GetAsyncKeyState(VK_CONTROL as i32) } < 0 {
                    let _ = app.emit("siya-show", "orbit");
                }
                last = middle;
            }
        });
    }
}
#[tauri::command]
fn mouse_chord(enabled: bool) -> bool {
    #[cfg(windows)]
    {
        gesture::ENABLED.store(enabled, std::sync::atomic::Ordering::Relaxed);
        true
    }
    #[cfg(not(windows))]
    {
        let _ = enabled;
        false
    }
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![mouse_chord]);
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .setup(|app| {
            use tauri::{
                menu::{Menu, MenuItem},
                tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
                Emitter, Manager,
            };
            #[cfg(windows)]
            gesture::watch(app.handle().clone());
            let menu = Menu::new(app)?;
            for (id, title) in [
                ("notch", "Open Siya"),
                ("orbit", "Orbit"),
                ("studio", "Studio"),
                ("mute", "Stop microphone"),
                ("quit", "Quit Siya"),
            ] {
                menu.append(&MenuItem::with_id(app, id, title, true, None::<&str>)?)?;
            }
            TrayIconBuilder::new()
                .tooltip("Siya — For your files.")
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    let action = event.id.as_ref();
                    if action == "quit" {
                        app.exit(0)
                    } else {
                        let _ = app.emit("siya-show", action);
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let _ = tray.app_handle().emit("siya-show", "notch");
                    }
                })
                .build(app)?;
            let main = app.get_webview_window("main").unwrap();
            main.set_decorations(false)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        });
    builder
        .run(tauri::generate_context!())
        .expect("Siya runtime failed");
}

#[cfg(test)]
mod tests;
