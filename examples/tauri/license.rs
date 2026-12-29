use serde::Deserialize;
use std::time::{Duration, SystemTime};

const LICENSE_BASE: &str = "https://license-dropin.apps.grok.bot/t/TENANT_ID";

#[derive(Debug, Deserialize)]
struct ValidateResponse {
    valid: bool,
    error: Option<String>,
}

#[derive(Clone)]
struct CachedLicense {
    valid: bool,
    checked_at: SystemTime,
}

#[tauri::command]
async fn validate_license(
    license_key: String,
    instance_id: Option<String>,
    cache: tauri::State<'_, std::sync::Mutex<Option<CachedLicense>>>,
) -> Result<bool, String> {
    let client = reqwest::Client::new();
    let mut form = vec![("license_key", license_key)];
    if let Some(instance_id) = instance_id {
        form.push(("instance_id", instance_id));
    }

    match client
        .post(format!("{LICENSE_BASE}/v1/licenses/validate"))
        .header("Accept", "application/json")
        .form(&form)
        .send()
        .await
    {
        Ok(response) => {
            let body: ValidateResponse = response.json().await.map_err(|error| error.to_string())?;
            if body.valid {
                *cache.lock().map_err(|error| error.to_string())? = Some(CachedLicense {
                    valid: true,
                    checked_at: SystemTime::now(),
                });
                return Ok(true);
            }
            Err(body.error.unwrap_or_else(|| "License is not valid.".into()))
        }
        Err(_) => {
            let cached = cache.lock().map_err(|error| error.to_string())?;
            if let Some(entry) = cached.as_ref() {
                if entry.valid && entry.checked_at.elapsed().unwrap_or(Duration::from_secs(0)) < Duration::from_secs(7 * 24 * 60 * 60) {
                    return Ok(true);
                }
            }
            Err("Could not reach the license server.".into())
        }
    }
}
