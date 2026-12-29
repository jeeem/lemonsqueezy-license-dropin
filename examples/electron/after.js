const Store = require("electron-store");

const LICENSE_BASE = process.env.LICENSE_BASE_URL || "https://license-dropin.apps.grok.bot/t/TENANT_ID";
const store = new Store({ name: "license" });

async function activateLicense(licenseKey, instanceName) {
  const response = await fetch(`${LICENSE_BASE}/v1/licenses/activate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      license_key: licenseKey,
      instance_name: instanceName,
    }),
  });
  const body = await response.json();
  if (body.activated && body.instance && body.instance.id) {
    store.set("licenseKey", licenseKey);
    store.set("instanceId", body.instance.id);
  }
  return body;
}

async function validateLicense() {
  const licenseKey = store.get("licenseKey");
  const instanceId = store.get("instanceId");
  if (!licenseKey) return { valid: false };
  const response = await fetch(`${LICENSE_BASE}/v1/licenses/validate`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      license_key: licenseKey,
      instance_id: instanceId || "",
    }),
  });
  return response.json();
}

module.exports = { activateLicense, validateLicense };
