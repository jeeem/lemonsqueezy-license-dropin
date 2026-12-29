export function renderAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lemon Squeezy License Key Alternative: Drop-in License API</title>
  <meta name="description" content="Lemon Squeezy license key alternative and migration drop-in. Swap api.lemonsqueezy.com for one base URL and keep /v1/licenses/activate, validate, and deactivate working with the same JSON.">
  <meta property="og:title" content="Lemon Squeezy License Key Alternative">
  <meta property="og:description" content="Drop-in replacement for the Lemon Squeezy License API. One URL swap, same activate, validate, and deactivate JSON, no SDK rewrite.">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="Lemon Squeezy License Key Alternative">
  <meta name="twitter:description" content="Keep Lemon Squeezy license keys alive after March 31, 2027 with a one line base URL swap.">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%23f5c542'/><text x='16' y='21' text-anchor='middle' font-size='12' font-family='monospace' fill='%231a1403'>LS</text></svg>">
  <style>
    :root {
      --bg: #0c0f14;
      --bg-elev: #141922;
      --bg-soft: #1b2230;
      --text: #e8edf5;
      --muted: #93a0b5;
      --line: #2a3446;
      --accent: #f5c542;
      --accent-ink: #1a1403;
      --ok: #3dd68c;
      --bad: #ff6b6b;
      --focus: #7aa2ff;
      --mono: "IBM Plex Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace;
      --sans: "IBM Plex Sans", "Segoe UI", sans-serif;
    }
    html[data-theme="light"] {
      --bg: #f4f1ea;
      --bg-elev: #fffdf8;
      --bg-soft: #ece7dc;
      --text: #1b1a17;
      --muted: #5d584e;
      --line: #d7d0c3;
      --accent: #c98412;
      --accent-ink: #fffaf0;
      --ok: #0f8a4b;
      --bad: #c43333;
      --focus: #2f5bd0;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; max-width: 100%; overflow-x: hidden; }
    body { font-family: var(--sans); background: var(--bg); color: var(--text); line-height: 1.5; }
    a { color: var(--focus); }
    .wrap { width: min(1120px, calc(100% - 32px)); margin: 0 auto; }
    header { display: flex; justify-content: space-between; align-items: center; padding: 20px 0; gap: 16px; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 650; letter-spacing: -0.02em; }
    .mark { width: 28px; height: 28px; border-radius: 8px; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-family: var(--mono); font-size: 13px; font-weight: 700; }
    .header-actions { display: flex; gap: 8px; align-items: center; }
    button, .btn { appearance: none; border: 1px solid var(--line); background: var(--bg-elev); color: var(--text); border-radius: 10px; padding: 10px 14px; font: inherit; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; }
    button.primary, .btn.primary { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 650; }
    button:disabled { opacity: 0.65; cursor: wait; }
    button:focus-visible, textarea:focus-visible, input:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .hero { padding: 28px 0 12px; }
    .eyebrow { display: inline-block; font-family: var(--mono); font-size: 12px; letter-spacing: 0.04em; color: var(--accent); text-transform: uppercase; margin-bottom: 12px; }
    h1 { font-size: clamp(32px, 5vw, 52px); line-height: 1.08; letter-spacing: -0.04em; margin: 0 0 14px; }
    .lede { font-size: 18px; color: var(--muted); max-width: 760px; margin: 0 0 22px; }
    .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px; }
    .pill { border: 1px solid var(--line); background: var(--bg-elev); border-radius: 999px; padding: 6px 10px; font-size: 13px; color: var(--muted); }
    .grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); gap: 18px; }
    .grid > * { min-width: 0; }
    .card { background: var(--bg-elev); border: 1px solid var(--line); border-radius: 16px; padding: 18px; min-width: 0; }
    .price-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 18px 0 28px; }
    .price { border: 1px solid var(--line); border-radius: 14px; padding: 14px; background: var(--bg-elev); }
    .price strong { display: block; font-size: 22px; margin: 4px 0; }
    label { display: block; font-size: 13px; color: var(--muted); margin-bottom: 6px; }
    textarea, input[type="text"], input[type="password"] { width: 100%; min-height: 160px; resize: vertical; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--text); padding: 12px; font-family: var(--mono); font-size: 12px; }
    input[type="text"], input[type="password"] { min-height: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .muted { color: var(--muted); font-size: 14px; }
    .hidden { display: none !important; }
    pre, code { font-family: var(--mono); overflow-wrap: anywhere; word-break: break-word; }
    .kv code { display: block; }
    pre { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 12px; overflow: auto; font-size: 12px; margin: 10px 0 0; white-space: pre-wrap; max-width: 100%; }
    .ok { color: var(--ok); }
    .bad { color: var(--bad); }
    .kv { display: grid; gap: 8px; }
    .kv div { display: grid; gap: 4px; }
    .kv span { font-size: 12px; color: var(--muted); }
    .footer { padding: 36px 0 48px; color: var(--muted); font-size: 13px; }
    .steps { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    .step { flex: 1 1 140px; min-width: 0; border: 1px solid var(--line); border-radius: 12px; padding: 10px; background: var(--bg-soft); color: var(--muted); font-size: 13px; }
    .step.active { color: var(--text); }
    .step.current { color: var(--text); border-color: var(--accent); background: var(--bg-elev); }
    .step strong { display: block; font-size: 12px; font-family: var(--mono); margin-bottom: 4px; }
    .restore { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--line); }
    .admin { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--line); }
    .admin table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .admin th, .admin td { text-align: left; padding: 6px 4px; border-bottom: 1px solid var(--line); vertical-align: top; }
    .preview { margin-top: 10px; }
    @media (max-width: 860px) {
      .grid, .price-grid { grid-template-columns: 1fr; }
      header { flex-direction: column; align-items: flex-start; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand"><div class="mark">LS</div> license drop-in</div>
      <div class="header-actions">
        <button type="button" id="themeToggle">Light theme</button>
        <a class="btn" href="https://github.com/jeeem/lemonsqueezy-license-dropin">GitHub</a>
      </div>
    </header>

    <section class="hero">
      <div class="eyebrow">Lemon Squeezy license API alternative after March 31, 2027</div>
      <h1>Lemon Squeezy license key alternative. Swap one URL. Keep the same JSON.</h1>
      <p class="lede">If your app calls <code>api.lemonsqueezy.com</code>, swap that host for this drop-in and keep <code>POST /v1/licenses/activate</code>, <code>POST /v1/licenses/validate</code>, and <code>POST /v1/licenses/deactivate</code>. Same form fields. Same JSON. No SDK rewrite.</p>
      <div class="pills">
        <div class="pill">Drop-in /v1/licenses/* JSON</div>
        <div class="pill" id="freeLimitPill">Free forever up to 25 keys</div>
        <div class="pill" id="proPricePill">Pro $19 one-time, 5,000 keys</div>
        <div class="pill">No monthly fee, no account</div>
      </div>
    </section>

    <section class="price-grid">
      <div class="price" id="freePriceCard">
        <span class="muted">Free forever</span>
        <strong>$0</strong>
        <p class="muted">Import up to 25 keys, get a live hosted endpoint, no account required.</p>
      </div>
      <div class="price" id="proPriceCard">
        <span class="muted">Pro one-time</span>
        <strong>$19</strong>
        <p class="muted">Up to 5,000 keys. No monthly fee. Checkout creates a tenant first so payment can unlock Pro.</p>
        <button type="button" class="btn primary" id="pricingUpgrade">Upgrade to Pro for $19</button>
        <p class="muted" id="pricingNote"></p>
      </div>
    </section>

    <section class="card" style="margin-bottom:18px;">
      <h2 style="margin-top:0;">Try the live License API</h2>
      <p class="muted">This sandbox uses the pre-seeded demo tenant and key <code>38b1460a-5104-4067-a91d-77b872934d51</code>. Click a button to see the exact Lemon Squeezy-compatible JSON.</p>
      <div class="kv">
        <div><span>Demo validate URL</span><code id="demoValidateUrl">/t/demo/v1/licenses/validate</code></div>
      </div>
      <label for="sandboxKey" style="margin-top:12px;">License key</label>
      <input id="sandboxKey" type="text" value="38b1460a-5104-4067-a91d-77b872934d51">
      <label for="sandboxInstance" style="margin-top:12px;">Instance name or instance ID</label>
      <input id="sandboxInstance" type="text" value="sandbox-mac">
      <div class="row">
        <button type="button" class="primary" id="sandboxActivate">Activate</button>
        <button type="button" id="sandboxValidate">Validate</button>
        <button type="button" id="sandboxDeactivate">Deactivate</button>
      </div>
      <pre id="sandboxResult">Click Activate, Validate, or Deactivate to see the live JSON response.</pre>
    </section>

    <section class="grid">
      <div class="card">
        <div class="steps">
          <div class="step active current" data-step="1"><strong>Step 1</strong>Import keys</div>
          <div class="step" data-step="2"><strong>Step 2</strong>Live endpoint</div>
          <div class="step" data-step="3"><strong>Step 3</strong>Upgrade or self-host</div>
        </div>

        <div id="step1">
          <label for="payload">Paste a CLI backup JSON or CSV</label>
          <p class="muted">Lemon Squeezy order CSVs do not include license keys. Export keys first with <code>npx lemonsqueezy-license-dropin export --api-key "$LEMON_SQUEEZY_API_KEY" --out backup.json</code>, then paste or upload <code>backup.json</code> or <code>backup.csv</code>.</p>
          <textarea id="payload" placeholder="Paste backup.json or backup.csv from the CLI export"></textarea>
          <div class="row">
            <button type="button" class="primary" id="createBtn">Create hosted endpoint</button>
            <button type="button" id="sampleBtn">Load Sample Keys</button>
            <label class="btn" for="fileInput">Upload backup file</label>
            <input id="fileInput" type="file" accept=".csv,.json,text/csv,application/json" hidden>
          </div>
          <p class="muted preview" id="importPreview">Choose a backup to preview key count and statuses.</p>
          <label style="margin-top:10px;"><input id="importRefresh" type="checkbox"> Refresh existing keys from this backup</label>
          <p class="muted">Leave refresh unchecked to add new keys only. A normal reimport does not change live key status or bring back deactivated devices.</p>
          <p class="muted" id="importStatus">Free forever for up to 25 keys. More than 25 keys needs the $19 Pro upgrade.</p>
        </div>

        <div id="step2" class="hidden">
          <div class="kv">
            <div><span>Drop-in base URL</span><code id="baseUrl"></code></div>
            <div><span>Validate URL</span><code id="validateUrl"></code></div>
            <div><span>Tenant ID</span><code id="tenantId"></code></div>
            <div><span>Admin token (save this)</span><code id="adminToken"></code></div>
            <div><span>Recovery code (save this)</span><code id="recoveryCode"></code></div>
            <div><span>Plan</span><code id="planLabel"></code></div>
          </div>
          <p class="muted">Save the tenant ID, admin token, and recovery code before checkout. The recovery file can restore this tenant later.</p>
          <label style="margin-top:12px;"><input id="savedCredentials" type="checkbox"> I saved the tenant ID and admin token</label>
          <div class="row">
            <button type="button" id="copyTenant">Copy tenant ID</button>
            <button type="button" id="copyToken">Copy admin token</button>
            <button type="button" id="copyRecovery">Copy recovery code</button>
            <button type="button" id="downloadRecovery">Download recovery file</button>
            <button type="button" id="copyBase">Copy base URL</button>
            <button type="button" class="primary" id="testBtn">Test /v1/licenses/validate</button>
            <button type="button" id="newTenantBtn">Start a new tenant</button>
          </div>
          <label for="testKey" style="margin-top:14px;">License key to test</label>
          <input id="testKey" type="text" placeholder="Paste a license key">
          <pre id="testResult">Run a live validate call to confirm the Lemon Squeezy response shape.</pre>
        </div>

        <div id="step3" class="hidden">
          <p id="upgradeCopy">Need more than 25 keys? Pro is $19 one-time, up to 5,000 keys, with no monthly fee. Checkout always includes your tenant ID.</p>
          <div class="row">
            <button type="button" class="btn primary" id="upgradeBtn">Upgrade to Pro for $19</button>
            <button type="button" id="refreshStatus">Refresh plan status</button>
            <button type="button" id="importPendingBtn">Import pending keys</button>
          </div>
          <p class="muted" id="upgradeNote"></p>
          <h3>Self-host on Cloudflare</h3>
          <pre>git clone https://github.com/jeeem/lemonsqueezy-license-dropin
cd lemonsqueezy-license-dropin
npm install
npx wrangler d1 create lemonsqueezy-license-dropin
npx wrangler d1 migrations apply lemonsqueezy-license-dropin --remote --config apps/worker/wrangler.toml
npx wrangler deploy --config apps/worker/wrangler.toml</pre>
        </div>

        <div class="admin hidden" id="adminPanel">
          <h3 style="margin-top:0;">Manage licenses</h3>
          <p class="muted">Search keys, add a key, disable or re-enable a key, reset devices, or download a backup the importer accepts.</p>
          <label for="adminSearch">Search keys</label>
          <input id="adminSearch" type="text" autocomplete="off" placeholder="Key, email, or customer name">
          <div class="row">
            <button type="button" id="adminSearchBtn">Search</button>
            <button type="button" id="adminExportBtn">Download export</button>
          </div>
          <div class="row">
            <input id="adminNewKey" type="text" placeholder="Optional key, or leave blank to generate one">
            <input id="adminNewEmail" type="text" placeholder="Customer email">
            <button type="button" id="adminCreateBtn">Create key</button>
          </div>
          <div id="adminKeys"></div>
          <p class="muted" id="adminStatus"></p>
          <div class="row">
            <button type="button" id="adminDeleteBtn">Delete this tenant</button>
          </div>
        </div>

        <div class="restore">
          <h3 style="margin-top:0;">Restore a tenant</h3>
          <p class="muted">Reload keeps this browser's tenant. To restore on another device, enter the tenant ID and admin token, or upload the recovery file.</p>
          <label for="restoreTenantId">Tenant ID</label>
          <input id="restoreTenantId" type="text" autocomplete="off">
          <label for="restoreAdminToken" style="margin-top:12px;">Admin token</label>
          <input id="restoreAdminToken" type="password" autocomplete="off">
          <label for="restoreRecoveryCode" style="margin-top:12px;">Recovery code, if you need a new admin token</label>
          <input id="restoreRecoveryCode" type="password" autocomplete="off">
          <div class="row">
            <button type="button" id="restoreBtn">Restore tenant</button>
            <label class="btn" for="restoreFile">Upload recovery file</label>
            <input id="restoreFile" type="file" accept=".json,application/json" hidden>
            <button type="button" id="recoverBtn">Rotate admin token</button>
          </div>
          <p class="muted" id="restoreStatus"></p>
        </div>

      </div>

      <aside class="card">
        <h2 style="margin-top:0;">One line base URL swap</h2>
        <pre>- POST https://api.lemonsqueezy.com/v1/licenses/activate
- POST https://api.lemonsqueezy.com/v1/licenses/validate
- POST https://api.lemonsqueezy.com/v1/licenses/deactivate
+ POST https://YOUR_HOST/t/TENANT_ID/v1/licenses/activate
+ POST https://YOUR_HOST/t/TENANT_ID/v1/licenses/validate
+ POST https://YOUR_HOST/t/TENANT_ID/v1/licenses/deactivate</pre>
        <h3>Same JSON contract</h3>
        <pre>{
  "valid": true,
  "error": null,
  "license_key": {
    "id": 1,
    "status": "active",
    "key": "38b1460a-5104-4067-a91d-77b872934d51",
    "activation_limit": 3,
    "activation_usage": 1,
    "created_at": "2024-05-24T14:15:07.000000Z",
    "expires_at": null
  },
  "instance": null,
  "meta": { "customer_email": "ada@example.com" }
}</pre>
        <p class="muted">Activate returns <code>activated</code> and <code>instance</code>. Deactivate returns <code>deactivated</code>. Keep sending <code>license_key</code> as form data or JSON.</p>
        <h3>CLI backup before shutdown</h3>
        <pre>npx lemonsqueezy-license-dropin export --api-key "$LEMON_SQUEEZY_API_KEY" --out backup.json
npx lemonsqueezy-license-dropin import --file backup.json</pre>
      </aside>
    </section>

    <section class="card" style="margin-top:18px;">
      <h2 style="margin-top:0;">Data and support</h2>
      <p class="muted">The hosted app stores tenant IDs, hashed admin tokens, hashed recovery codes, license keys, activations, pending imports, and the Stripe email and checkout session ID from a paid upgrade. Buyer email and checkout session ID are not shown publicly.</p>
      <p class="muted">Download an export from the admin panel, or delete the tenant there after confirmation. This service has no uptime guarantee. Payment questions can use the receipt email from Stripe.</p>
      <p class="muted">Migration guide: <a href="https://github.com/jeeem/lemonsqueezy-license-dropin/tree/main/docs">Lemon Squeezy license key migration</a>.</p>
    </section>

    <p class="footer" id="pageFooter">Open source under MIT. Free forever up to 25 keys. Pro is $19 one-time for up to 5,000 keys. Hosted at https://license-dropin.apps.grok.bot</p>
  </div>

  <script>
    const SAMPLE = ${JSON.stringify(`key,status,activation_limit,expires_at,customer_email,customer_name,product_name,variant_name,instance_id,instance_name,instance_created_at
38b1460a-5104-4067-a91d-77b872934d51,inactive,3,,ada@example.com,Ada Lovelace,Studio Plugin,Personal,,,
80e15db5-c796-436b-850c-8f9c98a48abe,active,1,,grace@example.com,Grace Hopper,Studio Plugin,Team,f70a79fa-6054-433e-9c1b-6075344292e4,office-mac,2024-06-02T10:00:00.000000Z
0f3c2a91-7d44-4b1e-9c8a-2b6d5e1f0a77,expired,5,2023-01-01T00:00:00.000000Z,alan@example.com,Alan Turing,Studio Plugin,Annual,,,
`)};
    const DEMO_BASE = "/t/demo";
    const STORAGE_KEY = "lsd.session";
    const state = {
      tenantId: null,
      adminToken: null,
      recoveryCode: null,
      dropInBaseUrl: null,
      pendingPayload: null,
      awaitingPayment: false,
      plan: null,
      selfHost: false,
      checkoutUrl: "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00",
      lastInstanceId: null,
      pollTimer: null,
    };
    const $ = (id) => document.getElementById(id);

    function setStep(n) {
      document.querySelectorAll(".step").forEach((el) => {
        const step = Number(el.dataset.step);
        el.classList.toggle("active", step <= n);
        el.classList.toggle("current", step === n);
      });
      $("step1").classList.remove("hidden");
      $("step2").classList.toggle("hidden", n < 2);
      $("step3").classList.toggle("hidden", n < 3);
    }

    function showError(message) {
      $("importStatus").textContent = message;
      $("importStatus").className = "bad";
    }

    function persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        tenantId: state.tenantId,
        adminToken: state.adminToken,
        recoveryCode: state.recoveryCode,
        dropInBaseUrl: state.dropInBaseUrl,
        pendingPayload: state.pendingPayload,
        awaitingPayment: state.awaitingPayment,
      }));
    }

    function clearSession() {
      localStorage.removeItem(STORAGE_KEY);
      state.tenantId = null;
      state.adminToken = null;
      state.recoveryCode = null;
      state.dropInBaseUrl = null;
      state.pendingPayload = null;
      state.awaitingPayment = false;
      state.plan = null;
      stopPolling();
    }

    function restoreSession() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (!saved || !saved.tenantId || saved.tenantId === "demo" || !saved.adminToken) return false;
        state.tenantId = saved.tenantId;
        state.adminToken = saved.adminToken;
        state.recoveryCode = saved.recoveryCode || null;
        state.dropInBaseUrl = saved.dropInBaseUrl;
        state.pendingPayload = saved.pendingPayload || null;
        state.awaitingPayment = Boolean(saved.awaitingPayment);
        if (state.pendingPayload) $("payload").value = state.pendingPayload;
        return true;
      } catch {
        return false;
      }
    }

    function renderTenant(plan, keyCount, keyLimit) {
      $("baseUrl").textContent = state.dropInBaseUrl || "";
      $("validateUrl").textContent = (state.dropInBaseUrl || "") + "/v1/licenses/validate";
      $("tenantId").textContent = state.tenantId || "";
      $("adminToken").textContent = state.adminToken || "";
      $("recoveryCode").textContent = state.recoveryCode || "";
      $("planLabel").textContent = (plan || "free") + " (" + (keyCount ?? 0) + " / " + (keyLimit ?? 25) + " keys)";
      $("adminPanel").classList.toggle("hidden", !state.tenantId || state.tenantId === "demo");
      if (state.tenantId && state.tenantId !== "demo") loadAdminKeys();
      $("createBtn").textContent = state.tenantId ? "Import keys into this tenant" : "Create hosted endpoint";
      $("restoreTenantId").value = state.tenantId || "";
      $("restoreAdminToken").value = state.adminToken || "";
      const isPro = plan === "pro" || state.selfHost;
      $("pricingUpgrade").classList.toggle("hidden", isPro);
      $("upgradeBtn").classList.toggle("hidden", isPro);
      $("proPriceCard").classList.toggle("hidden", state.selfHost);
      $("upgradeCopy").textContent = state.selfHost
        ? "This self-hosted server does not use the hosted Pro checkout."
        : isPro
          ? "This tenant is on Pro, with up to 5,000 keys."
          : "Need more than 25 keys? Pro is $19 one-time, up to 5,000 keys, with no monthly fee. Checkout always includes your tenant ID.";
      $("pricingNote").textContent = state.selfHost
        ? "Self-hosted installs do not use hosted Pro checkout."
        : isPro
          ? "This tenant is already on Pro."
          : "";
      $("pricingNote").className = isPro ? "ok" : "muted";
      if (state.selfHost && !state.pendingPayload) {
        $("importStatus").textContent = "Self-hosted installs can import keys without the hosted Free and Pro limits.";
        $("importStatus").className = "ok";
      } else if (isPro && !state.pendingPayload) {
        $("importStatus").textContent = "Pro is active. You can import up to 5,000 keys into this tenant.";
        $("importStatus").className = "ok";
      }
    }

    function checkoutUrlFor(tenantId) {
      const url = new URL(state.checkoutUrl || "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00");
      url.searchParams.set("client_reference_id", tenantId);
      return url.toString();
    }

    async function loadConfig() {
      const res = await fetch("/api/config");
      const data = await res.json();
      state.checkoutUrl = data.checkoutUrl || state.checkoutUrl;
      state.selfHost = Boolean(data.selfHost);
      $("demoValidateUrl").textContent = location.origin + DEMO_BASE + "/v1/licenses/validate";
      if (state.selfHost) {
        $("pricingUpgrade").classList.add("hidden");
        $("upgradeBtn").classList.add("hidden");
        $("proPriceCard").classList.add("hidden");
        $("freePriceCard").classList.add("hidden");
        $("freeLimitPill").classList.add("hidden");
        $("proPricePill").classList.add("hidden");
        $("pageFooter").textContent = "Open source under MIT. Self-hosted installs do not use hosted Free and Pro limits.";
        $("pricingNote").textContent = "Self-hosted installs do not use hosted Pro checkout.";
        $("importStatus").textContent = "Self-hosted installs can import keys without the hosted Free and Pro limits.";
      }
    }

    async function sandboxCall(action) {
      const key = $("sandboxKey").value.trim();
      const instance = $("sandboxInstance").value.trim();
      const body = { license_key: key };
      if (action === "activate") body.instance_name = instance || "sandbox-mac";
      if (action === "validate" && state.lastInstanceId) body.instance_id = state.lastInstanceId;
      if (action === "deactivate") body.instance_id = state.lastInstanceId || instance;
      const res = await fetch(DEMO_BASE + "/v1/licenses/" + action, {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data && data.instance && data.instance.id) {
        state.lastInstanceId = data.instance.id;
        $("sandboxInstance").value = data.instance.id;
      }
      $("sandboxResult").textContent = JSON.stringify(data, null, 2);
    }

    async function createTenant(payload) {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload ? { payload } : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create a tenant.");
      }
      state.tenantId = data.tenantId;
      state.adminToken = data.adminToken;
      state.recoveryCode = data.recoveryCode || state.recoveryCode;
      state.dropInBaseUrl = data.dropInBaseUrl;
      state.plan = data.plan;
      persist();
      renderTenant(data.plan, data.keyCount, data.keyLimit);
      return data;
    }

    async function ensureCheckoutTenant() {
      if (state.tenantId && state.tenantId !== "demo" && state.adminToken) {
        return { tenantId: state.tenantId, created: false };
      }
      const payload = $("payload").value.trim();
      const data = await createTenant(payload);
      if (data.pendingImport || data.upgrade) {
        state.pendingPayload = payload;
        persist();
      }
      return { tenantId: data.tenantId, created: true, pendingImport: Boolean(data.pendingImport || data.upgrade) };
    }

    async function importIntoTenant(payload) {
      const res = await fetch("/api/tenants/" + state.tenantId + "/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + state.adminToken,
        },
        body: JSON.stringify({ payload, refresh: Boolean($("importRefresh") && $("importRefresh").checked) }),
      });
      const data = await res.json();
      return { res, data };
    }

    async function refreshStatus() {
      if (!state.tenantId) return null;
      const res = await fetch("/api/tenants/" + state.tenantId + "/status");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tenant not found.");
      state.plan = data.plan;
      state.dropInBaseUrl = data.dropInBaseUrl || state.dropInBaseUrl;
      renderTenant(data.plan, data.keyCount, data.keyLimit);
      persist();
      return data;
    }

    async function importPendingIfPro() {
      const status = await refreshStatus();
      if (!status || status.plan !== "pro" || !state.pendingPayload) return status;
      const { res, data } = await importIntoTenant(state.pendingPayload);
      if (!res.ok) {
        if (data.upgrade || data.code === "KEY_LIMIT") {
          showError("This tenant needs Pro before those keys can be imported.");
          return status;
        }
        showError(data.error || "Could not import the pending keys.");
        return status;
      }
      state.pendingPayload = null;
      state.awaitingPayment = false;
      persist();
      $("importStatus").textContent = "Pro is active. Imported " + data.total + " keys.";
      $("importStatus").className = "ok";
      $("upgradeNote").textContent = "Pro is active. Pending keys were imported into this tenant.";
      $("upgradeNote").className = "ok";
      renderTenant(data.plan, data.total, data.keyLimit);
      setStep(3);
      return data;
    }

    function stopPolling() {
      if (state.pollTimer) {
        clearInterval(state.pollTimer);
        state.pollTimer = null;
      }
    }

    function startPolling() {
      stopPolling();
      let attempts = 0;
      state.pollTimer = setInterval(async () => {
        attempts += 1;
        try {
          const status = await importPendingIfPro();
          if (status && status.plan === "pro") stopPolling();
        } catch {}
        if (attempts >= 45) stopPolling();
      }, 2000);
    }

    async function startCheckout(button) {
      if (state.selfHost) {
        $("pricingNote").textContent = "Self-hosted installs do not use hosted Pro checkout.";
        $("upgradeNote").textContent = "Self-hosted installs do not use hosted Pro checkout.";
        return;
      }
      if (state.plan === "pro") {
        $("pricingNote").textContent = "This tenant is already on Pro.";
        $("upgradeNote").textContent = "This tenant is already on Pro.";
        return;
      }
      const buttons = [$("pricingUpgrade"), $("upgradeBtn")];
      buttons.forEach((el) => { el.disabled = true; });
      $("pricingNote").textContent = "Preparing a tenant for checkout...";
      $("upgradeNote").textContent = "Preparing a tenant for checkout...";
      try {
        const prepared = await ensureCheckoutTenant();
        const tenantId = prepared.tenantId;
        if (!tenantId || tenantId === "demo") {
          throw new Error("Checkout needs a real tenant ID.");
        }
        if (prepared.created || !$("savedCredentials").checked) {
          setStep(3);
          $("pricingNote").textContent = "Save the tenant ID, admin token, and recovery code, then confirm that before checkout.";
          $("upgradeNote").textContent = prepared.pendingImport
            ? "Tenant " + tenantId + " is ready. Save the credentials, then pay. After payment, the pending keys import automatically."
            : "Save the tenant ID, admin token, and recovery code, then confirm that before checkout.";
          $("pricingNote").className = "muted";
          $("upgradeNote").className = "muted";
          buttons.forEach((el) => { el.disabled = false; });
          return;
        }
        state.awaitingPayment = true;
        persist();
        startPolling();
        window.location.assign(checkoutUrlFor(tenantId));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not start checkout.";
        $("pricingNote").textContent = message;
        $("pricingNote").className = "bad";
        $("upgradeNote").textContent = message;
        $("upgradeNote").className = "bad";
        buttons.forEach((el) => { el.disabled = false; });
      }
    }

    async function handleImport() {
      const payload = $("payload").value.trim();
      if (!payload) {
        showError("Paste or upload a CSV or JSON export first.");
        return;
      }
      $("importStatus").textContent = state.tenantId ? "Importing keys..." : "Creating tenant and importing keys...";
      $("importStatus").className = "muted";

      if (state.tenantId && state.adminToken) {
        const { res, data } = await importIntoTenant(payload);
        if (!res.ok) {
          if (data.upgrade || data.code === "KEY_LIMIT") {
            state.pendingPayload = payload;
            persist();
            setStep(3);
            $("upgradeNote").textContent = "This import needs Pro. Pay with this tenant, then the pending keys import automatically.";
            $("upgradeNote").className = "muted";
            showError("This tenant needs Pro before those keys can be imported.");
            return;
          }
          showError(data.error || "Import failed.");
          return;
        }
        state.pendingPayload = null;
        persist();
        renderTenant(data.plan, data.total, data.keyLimit);
        setStep(2);
        $("importStatus").textContent = "Imported " + data.total + " keys.";
        $("importStatus").className = "ok";
        return;
      }

      const data = await createTenant(payload);
      if (data.pendingImport || data.upgrade) {
        state.pendingPayload = payload;
        persist();
        setStep(3);
        $("importStatus").textContent = "This export has more than 25 keys. Upgrade this tenant to Pro, then the keys import automatically.";
        $("importStatus").className = "muted";
        $("upgradeNote").textContent = "Tenant " + data.tenantId + " is ready. Checkout will include this tenant ID. After payment, the pending keys import automatically.";
        $("upgradeNote").className = "muted";
        return;
      }
      const match = payload.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
      $("testKey").value = match ? match[0] : "38b1460a-5104-4067-a91d-77b872934d51";
      setStep(2);
      $("importStatus").textContent = "Imported " + data.keyCount + " keys.";
      $("importStatus").className = "ok";
    }

    $("themeToggle").addEventListener("click", () => {
      const html = document.documentElement;
      const next = html.dataset.theme === "dark" ? "light" : "dark";
      html.dataset.theme = next;
      $("themeToggle").textContent = next === "dark" ? "Light theme" : "Dark theme";
    });
    $("sandboxActivate").addEventListener("click", () => sandboxCall("activate"));
    $("sandboxValidate").addEventListener("click", () => sandboxCall("validate"));
    $("sandboxDeactivate").addEventListener("click", () => sandboxCall("deactivate"));

    $("sampleBtn").addEventListener("click", () => {
      $("payload").value = SAMPLE;
      updateImportPreview();
      $("importStatus").textContent = "Sample keys loaded. Create the hosted endpoint to continue.";
      $("importStatus").className = "muted";
    });

    $("fileInput").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      $("payload").value = await file.text();
      updateImportPreview();
    });
    $("payload").addEventListener("input", updateImportPreview);

    $("createBtn").addEventListener("click", () => {
      handleImport().catch((error) => showError(error instanceof Error ? error.message : "Import failed."));
    });

    $("copyBase").addEventListener("click", async () => {
      if (state.dropInBaseUrl) await navigator.clipboard.writeText(state.dropInBaseUrl);
    });
    $("copyTenant").addEventListener("click", async () => {
      if (state.tenantId) await navigator.clipboard.writeText(state.tenantId);
    });
    $("copyToken").addEventListener("click", async () => {
      if (state.adminToken) await navigator.clipboard.writeText(state.adminToken);
    });
    $("copyRecovery").addEventListener("click", async () => {
      if (state.recoveryCode) await navigator.clipboard.writeText(state.recoveryCode);
    });
    $("downloadRecovery").addEventListener("click", () => {
      if (!state.tenantId || !state.adminToken) return;
      const blob = new Blob([JSON.stringify({
        format: "lemonsqueezy-license-dropin-recovery",
        tenantId: state.tenantId,
        adminToken: state.adminToken,
        recoveryCode: state.recoveryCode,
        dropInBaseUrl: state.dropInBaseUrl,
      }, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = state.tenantId + "-recovery.json";
      link.click();
      URL.revokeObjectURL(link.href);
    });

    $("testBtn").addEventListener("click", async () => {
      if (!state.dropInBaseUrl) return;
      const key = $("testKey").value.trim();
      const res = await fetch(state.dropInBaseUrl + "/v1/licenses/validate", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ license_key: key }).toString(),
      });
      const data = await res.json();
      $("testResult").textContent = JSON.stringify(data, null, 2);
      if (data && data.valid === true) setStep(3);
    });

    $("refreshStatus").addEventListener("click", async () => {
      try {
        await importPendingIfPro();
      } catch (error) {
        $("upgradeNote").textContent = error instanceof Error ? error.message : "Could not refresh status.";
        $("upgradeNote").className = "bad";
      }
    });

    $("importPendingBtn").addEventListener("click", async () => {
      if (!state.pendingPayload) {
        $("upgradeNote").textContent = "No pending import is saved for this tenant.";
        return;
      }
      try {
        await importPendingIfPro();
      } catch (error) {
        $("upgradeNote").textContent = error instanceof Error ? error.message : "Could not import pending keys.";
        $("upgradeNote").className = "bad";
      }
    });

    $("pricingUpgrade").addEventListener("click", () => startCheckout($("pricingUpgrade")));
    $("upgradeBtn").addEventListener("click", () => startCheckout($("upgradeBtn")));

    $("newTenantBtn").addEventListener("click", () => {
      if (!confirm("Start a new tenant? This discards the saved session in this browser.")) return;
      clearSession();
      $("payload").value = "";
      $("createBtn").textContent = "Create hosted endpoint";
      $("importStatus").textContent = "Free forever for up to 25 keys. More than 25 keys needs the $19 Pro upgrade.";
      $("importStatus").className = "muted";
      $("restoreTenantId").value = "";
      $("restoreAdminToken").value = "";
      $("restoreStatus").textContent = "";
      $("upgradeNote").textContent = "";
      $("upgradeNote").className = "muted";
      $("pricingUpgrade").classList.remove("hidden");
      $("upgradeBtn").classList.remove("hidden");
      $("pricingNote").textContent = "";
      setStep(1);
    });

    $("restoreFile").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.tenantId) $("restoreTenantId").value = data.tenantId;
        if (data.adminToken) $("restoreAdminToken").value = data.adminToken;
        if (data.recoveryCode) $("restoreRecoveryCode").value = data.recoveryCode;
        $("restoreStatus").textContent = "Recovery file loaded. Restoring tenant...";
        $("restoreStatus").className = "muted";
        $("restoreBtn").click();
      } catch {
        $("restoreStatus").textContent = "That recovery file could not be read.";
        $("restoreStatus").className = "bad";
      }
    });

    $("recoverBtn").addEventListener("click", async () => {
      const tenantId = $("restoreTenantId").value.trim();
      const recoveryCode = $("restoreRecoveryCode").value.trim();
      if (!tenantId || !recoveryCode) {
        $("restoreStatus").textContent = "Enter a tenant ID and recovery code.";
        $("restoreStatus").className = "bad";
        return;
      }
      try {
        const res = await fetch("/api/tenants/" + tenantId + "/recover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recoveryCode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not rotate the admin token.");
        $("restoreAdminToken").value = data.adminToken;
        $("restoreStatus").textContent = "New admin token issued. Click Restore tenant.";
        $("restoreStatus").className = "ok";
      } catch (error) {
        $("restoreStatus").textContent = error instanceof Error ? error.message : "Could not rotate the admin token.";
        $("restoreStatus").className = "bad";
      }
    });

    $("restoreBtn").addEventListener("click", async () => {
      const tenantId = $("restoreTenantId").value.trim();
      const adminToken = $("restoreAdminToken").value.trim();
      if (!tenantId || tenantId === "demo" || !adminToken) {
        $("restoreStatus").textContent = "Enter a real tenant ID and admin token.";
        $("restoreStatus").className = "bad";
        return;
      }
      const previous = {
        tenantId: state.tenantId,
        adminToken: state.adminToken,
        recoveryCode: state.recoveryCode,
        dropInBaseUrl: state.dropInBaseUrl,
        pendingPayload: state.pendingPayload,
        awaitingPayment: state.awaitingPayment,
        plan: state.plan,
      };
      try {
        const probe = await fetch("/api/tenants/" + tenantId + "/keys?limit=1", {
          headers: { Authorization: "Bearer " + adminToken },
        });
        const probeBody = await probe.json();
        if (!probe.ok) {
          throw new Error(probeBody.error || "Could not restore that tenant.");
        }
        state.tenantId = tenantId;
        state.adminToken = adminToken;
        state.recoveryCode = $("restoreRecoveryCode").value.trim() || state.recoveryCode;
        const status = await refreshStatus();
        persist();
        setStep(status && status.plan === "pro" ? 3 : 2);
        $("restoreStatus").textContent = "Restored tenant " + tenantId + ".";
        $("restoreStatus").className = "ok";
        if (state.awaitingPayment || (status && status.plan !== "pro" && state.pendingPayload)) startPolling();
        if (status && status.plan === "pro") await importPendingIfPro();
      } catch (error) {
        state.tenantId = previous.tenantId;
        state.adminToken = previous.adminToken;
        state.recoveryCode = previous.recoveryCode;
        state.dropInBaseUrl = previous.dropInBaseUrl;
        state.pendingPayload = previous.pendingPayload;
        state.awaitingPayment = previous.awaitingPayment;
        state.plan = previous.plan;
        $("restoreStatus").textContent = error instanceof Error ? error.message : "Could not restore that tenant.";
        $("restoreStatus").className = "bad";
      }
    });

    $("adminSearchBtn").addEventListener("click", () => loadAdminKeys());
    $("adminCreateBtn").addEventListener("click", () => createAdminKey());
    $("adminExportBtn").addEventListener("click", () => downloadAdminExport());
    $("adminDeleteBtn").addEventListener("click", () => deleteAdminTenant());

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\\"": "&quot;",
        "'": "&#39;",
      }[ch]));
    }

    function updateImportPreview() {
      const raw = $("payload").value.trim();
      if (!raw) {
        $("importPreview").textContent = "Choose a backup to preview key count and statuses.";
        return;
      }
      try {
        const preview = previewImport(raw);
        $("importPreview").textContent = preview.count + " keys. " + preview.summary;
      } catch {
        $("importPreview").textContent = "Could not preview that backup. Use a CLI export JSON or CSV.";
      }
    }

    function previewImport(raw) {
      const statuses = {};
      let count = 0;
      if (raw.startsWith("{") || raw.startsWith("[")) {
        const data = JSON.parse(raw);
        const keys = Array.isArray(data) ? data : (data.keys || data.license_keys || data.data || []);
        count = keys.length;
        keys.forEach((item) => {
          const attrs = item && item.attributes ? item.attributes : item;
          const status = String((attrs && (attrs.status || (attrs.disabled ? "disabled" : "inactive"))) || "inactive");
          statuses[status] = (statuses[status] || 0) + 1;
        });
      } else {
        const lines = raw.split(/\\r?\\n/).filter(Boolean);
        const header = lines[0].toLowerCase();
        const statusIndex = header.split(",").findIndex((cell) => cell.trim() === "status");
        const rows = header.includes("key") ? lines.slice(1) : lines;
        const seen = {};
        rows.forEach((line) => {
          const cols = line.split(",");
          const key = (cols[0] || "").trim();
          if (!key || seen[key]) return;
          seen[key] = true;
          count += 1;
          const status = statusIndex >= 0 ? (cols[statusIndex] || "inactive").trim() || "inactive" : "inactive";
          statuses[status] = (statuses[status] || 0) + 1;
        });
      }
      const summary = Object.keys(statuses).map((status) => statuses[status] + " " + status).join(", ") || "no statuses";
      return { count, summary };
    }

    async function adminFetch(path, init) {
      const res = await fetch("/api/tenants/" + state.tenantId + path, {
        ...init,
        headers: {
          Authorization: "Bearer " + state.adminToken,
          ...(init && init.headers ? init.headers : {}),
        },
      });
      return res;
    }

    async function loadAdminKeys() {
      if (!state.tenantId || !state.adminToken) return;
      const q = $("adminSearch").value.trim();
      const res = await adminFetch("/keys?q=" + encodeURIComponent(q) + "&limit=50");
      const data = await res.json();
      if (!res.ok) {
        $("adminStatus").textContent = data.error || "Could not load keys.";
        $("adminStatus").className = "bad";
        return;
      }
      const rows = (data.keys || []).map((item) => {
        const devices = (item.instances || []).map((instance) => instance.name || instance.id).join(", ") || "none";
        return "<tr><td>" + escapeHtml(item.key) + "</td><td>" + escapeHtml(item.status) + "</td><td>" + escapeHtml(devices) + "</td><td>" +
          "<button type=\\"button\\" data-admin=\\"disable\\" data-key=\\"" + escapeHtml(item.key) + "\\">Disable</button> " +
          "<button type=\\"button\\" data-admin=\\"enable\\" data-key=\\"" + escapeHtml(item.key) + "\\">Enable</button> " +
          "<button type=\\"button\\" data-admin=\\"reset-devices\\" data-key=\\"" + escapeHtml(item.key) + "\\">Reset devices</button>" +
          "</td></tr>";
      }).join("");
      $("adminKeys").innerHTML = "<table><thead><tr><th>Key</th><th>Status</th><th>Devices</th><th></th></tr></thead><tbody>" +
        (rows || "<tr><td colspan=\\"4\\">No keys found.</td></tr>") + "</tbody></table>";
      $("adminKeys").querySelectorAll("button[data-admin]").forEach((button) => {
        button.addEventListener("click", () => mutateAdminKey(button.dataset.admin, button.dataset.key));
      });
      $("adminStatus").textContent = data.total + (data.total === 1 ? " key." : " keys.");
      $("adminStatus").className = "muted";
    }

    async function mutateAdminKey(action, key) {
      const res = await adminFetch("/keys/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("adminStatus").textContent = data.error || "Could not update that key.";
        $("adminStatus").className = "bad";
        return;
      }
      await loadAdminKeys();
    }

    async function createAdminKey() {
      const res = await adminFetch("/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: $("adminNewKey").value.trim() || undefined,
          customer_email: $("adminNewEmail").value.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("adminStatus").textContent = data.error || "Could not create that key.";
        $("adminStatus").className = "bad";
        return;
      }
      $("adminNewKey").value = "";
      $("adminNewEmail").value = "";
      await loadAdminKeys();
    }

    async function downloadAdminExport() {
      const res = await adminFetch("/export");
      if (!res.ok) {
        const data = await res.json();
        $("adminStatus").textContent = data.error || "Could not export keys.";
        $("adminStatus").className = "bad";
        return;
      }
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = state.tenantId + "-keys.json";
      link.click();
      URL.revokeObjectURL(link.href);
    }

    async function deleteAdminTenant() {
      if (!confirm("Delete this tenant and all of its keys? This cannot be undone.")) return;
      const typed = prompt("Type the tenant ID to confirm deletion.");
      if (typed !== state.tenantId) {
        $("adminStatus").textContent = "Tenant ID did not match. Nothing was deleted.";
        $("adminStatus").className = "bad";
        return;
      }
      const res = await adminFetch("", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: state.tenantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("adminStatus").textContent = data.error || "Could not delete that tenant.";
        $("adminStatus").className = "bad";
        return;
      }
      clearSession();
      setStep(1);
      $("adminPanel").classList.add("hidden");
      $("importStatus").textContent = "Tenant deleted.";
      $("importStatus").className = "ok";
    }

    window.addEventListener("pageshow", () => {
      if (state.awaitingPayment) startPolling();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && state.awaitingPayment) startPolling();
    });

    loadConfig().then(async () => {
      if (!restoreSession()) {
        setStep(1);
        return;
      }
      try {
        const status = await refreshStatus();
        setStep(status && (status.plan === "pro" || state.pendingPayload) ? 3 : 2);
        if (state.pendingPayload) {
          $("importStatus").textContent = "A pending import is saved for this tenant.";
          $("importStatus").className = "muted";
        }
        if (state.awaitingPayment || (status && status.plan !== "pro")) startPolling();
        if (status && status.plan === "pro") await importPendingIfPro();
      } catch (error) {
        $("importStatus").textContent = error instanceof Error ? error.message : "Could not refresh this tenant.";
        $("importStatus").className = "bad";
        setStep(state.pendingPayload ? 3 : 2);
      }
    });
  </script>
</body>
</html>`;
}
