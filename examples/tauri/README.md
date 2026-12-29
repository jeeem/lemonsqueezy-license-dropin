# Tauri migration example

Tauri apps usually check a license in Rust so the key stays out of the webview. `license.rs` shows a `#[tauri::command]` that validates against the drop-in with the same form fields Lemon Squeezy used.

If the request fails because of a network error, keep the last successful valid result instead of locking the user out offline. An explicit `valid: false` response is a real license failure.

Import existing keys with the CLI before shipping the URL change. Older installed builds keep calling Lemon Squeezy until customers update.
