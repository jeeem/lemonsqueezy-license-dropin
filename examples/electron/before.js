const LICENSE_BASE = "https://api.lemonsqueezy.com";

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
  return response.json();
}

module.exports = { activateLicense };
