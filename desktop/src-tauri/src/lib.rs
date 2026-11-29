use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use tauri::menu::{AboutMetadata, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{Manager, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

const APP_ORIGIN: &str = "https://kejasureapp.lovable.app";
const APP_HOST: &str = "kejasureapp.lovable.app";
const SUPABASE_HOST: &str = "ixkqyilppatikwjliqmh.supabase.co";

fn stays_in_app(url: &Url) -> bool {
    let host = url.host_str().unwrap_or("");

    if host == APP_HOST || host == SUPABASE_HOST {
        return url.scheme() == "https";
    }

    if host == "tauri.localhost" {
        return matches!(url.scheme(), "http" | "https" | "tauri");
    }

    if cfg!(debug_assertions) && (host == "localhost" || host == "127.0.0.1") {
        return url.scheme() == "http";
    }

    matches!(url.scheme(), "tauri" | "asset")
}

fn open_outside(app: &tauri::AppHandle, url: &Url) {
    if matches!(url.scheme(), "http" | "https" | "mailto" | "tel") {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

fn open_in_app(app: &tauri::AppHandle, path: &str) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let Ok(url) = format!("{APP_ORIGIN}{path}").parse() else {
        return;
    };
    let _ = window.navigate(url);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .menu(|app| {
            let about = PredefinedMenuItem::about(
                app,
                None::<&str>,
                Some(AboutMetadata {
                    name: Some("KejaSure".into()),
                    version: Some(env!("CARGO_PKG_VERSION").into()),
                    copyright: Some("Copyright © 2026 KejaSure Kenya".into()),
                    website: Some("https://kejasure.ke".into()),
                    website_label: Some("KejaSure".into()),
                    comments: Some("Kenya's trusted rental marketplace.".into()),
                    ..Default::default()
                }),
            )?;
            let app_menu = Submenu::with_items(
                app,
                "KejaSure",
                true,
                &[
                    &about,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::services(app, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::hide(app, None::<&str>)?,
                    &PredefinedMenuItem::hide_others(app, None::<&str>)?,
                    &PredefinedMenuItem::show_all(app, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::quit(app, None::<&str>)?,
                ],
            )?;
            let edit_menu = Submenu::with_items(
                app,
                "Edit",
                true,
                &[
                    &PredefinedMenuItem::undo(app, None::<&str>)?,
                    &PredefinedMenuItem::redo(app, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::cut(app, None::<&str>)?,
                    &PredefinedMenuItem::copy(app, None::<&str>)?,
                    &PredefinedMenuItem::paste(app, None::<&str>)?,
                    &PredefinedMenuItem::select_all(app, None::<&str>)?,
                ],
            )?;
            let reload = MenuItem::with_id(app, "reload", "Reload", true, Some("CmdOrCtrl+R"))?;
            let view_menu = Submenu::with_items(
                app,
                "View",
                true,
                &[
                    &reload,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::fullscreen(app, None::<&str>)?,
                ],
            )?;
            let window_menu = Submenu::with_items(
                app,
                "Window",
                true,
                &[
                    &PredefinedMenuItem::minimize(app, None::<&str>)?,
                    &PredefinedMenuItem::maximize(app, None::<&str>)?,
                    &PredefinedMenuItem::separator(app)?,
                    &PredefinedMenuItem::close_window(app, None::<&str>)?,
                ],
            )?;
            let privacy = MenuItem::with_id(app, "privacy", "Privacy Policy", true, None::<&str>)?;
            let terms = MenuItem::with_id(app, "terms", "Terms of Service", true, None::<&str>)?;
            let delete_account =
                MenuItem::with_id(app, "delete-account", "Delete Account", true, None::<&str>)?;
            let support = MenuItem::with_id(app, "support", "Contact Support", true, None::<&str>)?;
            let help_menu = Submenu::with_items(
                app,
                "Help",
                true,
                &[&privacy, &terms, &delete_account, &support],
            )?;

            Menu::with_items(
                app,
                &[&app_menu, &edit_menu, &view_menu, &window_menu, &help_menu],
            )
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            "reload" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.eval("location.reload()");
                }
            }
            "privacy" => open_in_app(app, "/privacy"),
            "terms" => open_in_app(app, "/terms"),
            "delete-account" => open_in_app(app, "/delete-account"),
            "support" => {
                if let Ok(url) = "mailto:support@kejasure.ke".parse() {
                    open_outside(app, &url);
                }
            }
            _ => {}
        })
        .setup(|app| {
            let navigate_handle = app.handle().clone();
            let popup_handle = app.handle().clone();
            let startup_check = Arc::new(AtomicBool::new(false));

            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("KejaSure")
                .inner_size(1280.0, 800.0)
                .min_inner_size(800.0, 600.0)
                .center()
                .resizable(true)
                .focused(true)
                .on_page_load(move |window, payload| {
                    if payload.event() != tauri::webview::PageLoadEvent::Finished {
                        return;
                    }
                    if payload.url().host_str() != Some(APP_HOST) {
                        return;
                    }
                    if startup_check.swap(true, Ordering::SeqCst) {
                        return;
                    }
                    let _ = window.eval(
                        r#"
                        (async () => {
                          try {
                            if ("serviceWorker" in navigator) {
                              const regs = await navigator.serviceWorker.getRegistrations();
                              if (regs.length) await Promise.all(regs.map((reg) => reg.unregister()));
                            }
                            const res = await fetch(location.origin + "/", { method: "HEAD", cache: "no-store" });
                            const id = res.headers.get("x-deployment-id");
                            if (!id) return;
                            const key = "kejasure-deploy";
                            const previous = localStorage.getItem(key);
                            localStorage.setItem(key, id);
                            if (previous && previous !== id) location.reload();
                          } catch {}
                        })();
                        "#,
                    );
                })
                .on_navigation(move |url| {
                    if stays_in_app(url) {
                        return true;
                    }
                    open_outside(&navigate_handle, url);
                    false
                })
                .on_new_window(move |url, _features| {
                    if stays_in_app(&url) {
                        if let Some(window) = popup_handle.get_webview_window("main") {
                            let _ = window.navigate(url);
                        }
                    } else {
                        open_outside(&popup_handle, &url);
                    }
                    tauri::webview::NewWindowResponse::Deny
                })
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running KejaSure");
}
