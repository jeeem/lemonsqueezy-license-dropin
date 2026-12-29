export function renderAppHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Keep your Lemon Squeezy license keys working</title>
  <meta name="description" content="Export your Lemon Squeezy license keys, upload them here, and change one URL in your app before March 31, 2027.">
  <meta property="og:title" content="Keep your Lemon Squeezy license keys working">
  <meta property="og:description" content="Export your keys, upload them here, and change one URL in your app before March 31, 2027.">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="Keep your Lemon Squeezy license keys working">
  <meta name="twitter:description" content="Export your keys, upload them here, and change one URL before March 31, 2027.">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%231f4d3a'/><path d='M10 16h12M16 10v12' stroke='%23f7f4ee' stroke-width='2.4' stroke-linecap='round'/></svg>">
  <style>
    :root {
      --bg: #f6f4ef;
      --card: #ffffff;
      --text: #1c1915;
      --muted: #4d4942;
      --line: #d9d3c7;
      --accent: #1f4d3a;
      --accent-ink: #f7f4ee;
      --ok: #176b3a;
      --bad: #9d2424;
      --focus: #1d4f91;
      --soft: #efebe3;
      --sans: "Segoe UI", "Helvetica Neue", sans-serif;
      --mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; max-width: 100%; overflow-x: hidden; }
    body { font-family: var(--sans); background: var(--bg); color: var(--text); font-size: 16px; line-height: 1.55; }
    a { color: var(--focus); }
    .wrap { width: min(1080px, calc(100% - 32px)); margin: 0 auto; }
    body.dash .wrap { width: min(1280px, calc(100% - 32px)); }
    header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 0; flex-wrap: nowrap; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; white-space: nowrap; }
    .mark { width: 28px; height: 28px; border-radius: 8px; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-size: 18px; line-height: 1; }
    .header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
    .header-actions a, .header-actions button { white-space: nowrap; }
    button, .btn { appearance: none; border: 1px solid var(--line); background: var(--card); color: var(--text); border-radius: 10px; padding: 10px 14px; font: inherit; font-size: 15px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
    button.primary, .btn.primary { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); font-weight: 650; }
    button:disabled { opacity: 0.6; cursor: wait; }
    button:focus-visible, textarea:focus-visible, input:focus-visible, summary:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    h1 { font-size: clamp(32px, 5vw, 52px); line-height: 1.08; letter-spacing: -0.03em; margin: 0 0 14px; }
    h2 { font-size: 24px; margin: 0 0 10px; }
    h3 { font-size: 18px; margin: 0 0 8px; }
    .lede { font-size: 18px; color: var(--text); max-width: 720px; margin: 0 0 10px; }
    .quiet { color: var(--muted); margin: 0 0 28px; }
    .steps { display: flex; flex-wrap: nowrap; gap: 8px; margin: 0 0 18px; }
    .step { flex: 1 1 0; min-width: 0; border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 8px 10px; text-align: center; font-size: 14px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .step.current { color: var(--text); border-color: var(--accent); font-weight: 650; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 22px; margin-bottom: 16px; }
    label { display: block; font-size: 15px; margin: 12px 0 6px; }
    input[type="text"], input[type="password"], textarea, select { width: 100%; border: 1px solid var(--line); border-radius: 10px; padding: 12px; font: inherit; font-size: 15px; background: #fff; color: var(--text); }
    textarea { min-height: 140px; font-family: var(--mono); font-size: 14px; }
    .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; align-items: center; }
    .muted { color: var(--muted); }
    .hidden { display: none !important; }
    .ok { color: var(--ok); }
    .bad { color: var(--bad); }
    pre, code { font-family: var(--mono); font-size: 14px; }
    pre { background: var(--soft); border-radius: 12px; padding: 14px; overflow: auto; white-space: pre-wrap; margin: 10px 0 0; }
    .command { display: flex; gap: 8px; align-items: stretch; margin-top: 12px; }
    .command pre { flex: 1; margin: 0; }
    details { border-top: 1px solid var(--line); margin-top: 16px; padding-top: 12px; }
    summary { cursor: pointer; font-weight: 650; }
    details.menu { border: 0; margin: 0 0 0 8px; padding: 0; display: inline-block; position: relative; }
    details.menu summary { font-weight: 500; }
    details.menu .menu-list { position: absolute; right: 0; top: 110%; background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 6px; min-width: 160px; z-index: 2; }
    .drop { border: 2px dashed var(--line); border-radius: 16px; padding: 28px 18px; text-align: center; background: var(--soft); }
    .drop.drag { border-color: var(--accent); }
    .preview { margin-top: 14px; padding: 14px; border-radius: 12px; background: var(--soft); }
    .dash-top { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; align-items: flex-start; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 12px 8px; border-bottom: 1px solid var(--line); vertical-align: top; font-size: 15px; }
    th { color: var(--muted); font-weight: 650; }
    .status { display: inline-block; border-radius: 999px; padding: 2px 8px; background: var(--soft); font-size: 14px; }
    .menu { position: relative; }
    .menu-list { position: absolute; right: 0; top: 110%; background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 6px; min-width: 160px; z-index: 2; }
    .menu-list button { width: 100%; justify-content: flex-start; border: 0; }
    dialog { border: 1px solid var(--line); border-radius: 16px; padding: 22px; width: min(520px, calc(100% - 24px)); }
    dialog::backdrop { background: rgba(28, 25, 21, 0.45); }
    .price { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .price article { border: 1px solid var(--line); border-radius: 14px; padding: 16px; background: var(--card); }
    .footer { padding: 28px 0 48px; color: var(--muted); }
    .key-card { display: none; }
    @media (max-width: 720px) {
      .wrap, body.dash .wrap { width: min(1080px, calc(100% - 16px)); }
      header { gap: 8px; padding: 12px 0; }
      .brand { font-size: 13px; gap: 6px; }
      .mark { width: 24px; height: 24px; font-size: 16px; }
      .header-actions { gap: 8px; }
      .header-actions a, .header-actions button { padding: 4px 0; font-size: 12px; border: 0; background: transparent; border-radius: 0; }
      .step { font-size: 11px; padding: 8px 2px; }
      .price { grid-template-columns: 1fr; }
      .command { flex-direction: column; }
      table, thead { display: none; }
      .key-card { display: grid; gap: 8px; border: 1px solid var(--line); border-radius: 12px; padding: 14px; margin-top: 10px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand"><div class="mark" aria-hidden="true">+</div> License Drop-In</div>
      <div class="header-actions">
        <a class="btn" href="https://jeeem.github.io/lemonsqueezy-license-dropin/">Migration guide</a>
        <button type="button" id="restoreOpen">Restore access</button>
        <a class="btn" href="https://github.com/jeeem/lemonsqueezy-license-dropin">GitHub</a>
      </div>
    </header>

    <section id="setupView">
      <h1>Keep your Lemon Squeezy license keys working.</h1>
      <p class="lede">Export your keys, upload them here, and change one URL in your app before March 31, 2027.</p>
      <p class="quiet" id="priceLine">Free up to 25 keys. Pro is $19 one-time for up to 5,000 keys. No account needed.</p>

      <div class="steps" id="stepBar">
        <div class="step current" data-step="1">1 Export</div>
        <div class="step" data-step="2">2 Import</div>
        <div class="step" data-step="3">3 Update your app</div>
      </div>

      <section class="card" id="exportCard">
        <h2>1. Export</h2>
        <p>Run this command to download your license keys and activations before the shutdown.</p>
        <div class="command">
          <pre id="exportCommand">npx lemonsqueezy-license-dropin export --api-key "$LEMON_SQUEEZY_API_KEY" --out backup.json</pre>
          <button type="button" id="copyExport">Copy</button>
        </div>
        <details>
          <summary>Where to find the API key and other export help</summary>
          <p>In Lemon Squeezy, open Settings, then API, and create an API key. Keep that key private.</p>
          <p>npx needs Node.js installed. If the command is not found, install Node.js and try again.</p>
          <p>Lemon Squeezy order CSVs do not include license keys. Use the export command above, then upload backup.json or backup.csv.</p>
        </details>
      </section>

      <section class="card" id="importCard">
        <h2>2. Upload</h2>
        <p>Upload the CLI backup. The tenant is created only when you import.</p>
        <div class="drop" id="dropArea">
          <p>Drop backup.json or backup.csv here</p>
          <label class="btn" for="fileInput">Choose backup file</label>
          <input id="fileInput" type="file" accept=".json,.csv,application/json,text/csv" hidden>
        </div>
        <p><button type="button" id="pasteToggle">or paste the contents</button></p>
        <div id="pasteBox" class="hidden">
          <label for="payload">Backup contents</label>
          <textarea id="payload" placeholder="Paste backup.json or backup.csv"></textarea>
        </div>
        <div class="preview hidden" id="importPreview"></div>
        <p class="muted" id="importStatus"></p>
        <div class="row">
          <button type="button" class="primary hidden" id="importBtn">Import keys</button>
        </div>
      </section>
    </section>

    <section id="saveView" class="hidden">
      <div class="steps">
        <div class="step" data-step="1">1 Export</div>
        <div class="step current" data-step="2">2 Import</div>
        <div class="step" data-step="3">3 Update your app</div>
      </div>
      <section class="card">
        <h2>Save access</h2>
        <p>There is no account. This recovery file is how you get back in. Download it before you leave this page.</p>
        <div class="row">
          <button type="button" class="primary" id="downloadRecovery">Download recovery file</button>
        </div>
        <p class="muted" id="saveStatus"></p>
        <details>
          <summary>Show details</summary>
          <p>Tenant ID</p>
          <pre id="tenantId"></pre>
          <p>Admin token</p>
          <pre id="adminToken"></pre>
          <p>Recovery code</p>
          <pre id="recoveryCode"></pre>
        </details>
        <div class="row hidden" id="payRow">
          <button type="button" class="primary" id="payBtn">Pay $19 and import keys</button>
        </div>
        <div class="row hidden" id="continueRow">
          <button type="button" class="primary" id="continueBtn">Continue</button>
        </div>
        <div class="row hidden" id="stuckRow">
          <button type="button" id="refreshStatus">Refresh plan status</button>
          <button type="button" id="importPendingBtn">Import pending keys</button>
        </div>
      </section>
    </section>

    <section id="doneView" class="hidden">
      <div class="steps">
        <div class="step" data-step="1">1 Export</div>
        <div class="step" data-step="2">2 Import</div>
        <div class="step current" data-step="3">3 Update your app</div>
      </div>
      <section class="card">
        <h2 id="importedHeading">Keys imported</h2>
        <p>Change only the host in your app. Keep the same paths, fields, and JSON.</p>
        <div class="command">
          <pre id="baseUrl"></pre>
          <button type="button" id="copyBase">Copy</button>
        </div>
        <pre id="swapExample"></pre>
        <label for="testKey">Test a key</label>
        <input id="testKey" type="text" placeholder="Paste a license key">
        <div class="row">
          <button type="button" class="primary" id="testBtn">Test a key</button>
          <button type="button" id="showJsonBtn">Show JSON</button>
        </div>
        <p id="testPlain" class="muted">A plain result will appear here.</p>
        <pre id="testResult" class="hidden"></pre>
        <div class="row">
          <button type="button" id="openDashBtn">Open dashboard</button>
        </div>
      </section>
    </section>

    <section id="dashView" class="hidden">
      <div class="dash-top">
        <div>
          <h1>License keys</h1>
          <p class="muted" id="planUsage"></p>
        </div>
        <button type="button" id="settingsOpen">Settings</button>
      </div>
      <section class="card">
        <p>Base URL</p>
        <div class="command">
          <pre id="dashBaseUrl"></pre>
          <button type="button" id="copyDashBase">Copy</button>
        </div>
        <div class="row">
          <button type="button" class="primary" id="addKeyBtn">Add key</button>
          <button type="button" id="importMoreBtn">Import more</button>
          <button type="button" id="downloadBackupBtn">Download backup</button>
        </div>
        <div id="addKeyBox" class="hidden">
          <label for="adminNewKey">Key, or leave blank to generate one</label>
          <input id="adminNewKey" type="text">
          <label for="adminNewEmail">Customer email</label>
          <input id="adminNewEmail" type="text">
          <div class="row"><button type="button" class="primary" id="adminCreateBtn">Create key</button></div>
        </div>
        <div id="importMoreBox" class="hidden">
          <label for="moreFile">Backup file</label>
          <input id="moreFile" type="file" accept=".json,.csv,application/json,text/csv">
          <label><input id="importRefresh" type="checkbox"> Refresh existing keys from this backup</label>
          <div class="row"><button type="button" class="primary" id="importMoreGo">Import into this tenant</button></div>
        </div>
        <label for="adminSearch">Search keys</label>
        <input id="adminSearch" type="text" placeholder="Key, email, or customer name">
        <div class="row"><button type="button" id="adminSearchBtn">Search</button></div>
        <div id="adminKeys"></div>
        <p class="muted" id="adminStatus"></p>
        <div class="row hidden" id="dashStuckRow">
          <button type="button" id="dashRefreshStatus">Refresh plan status</button>
          <button type="button" id="dashImportPendingBtn">Import pending keys</button>
        </div>
      </section>
    </section>

    <section class="card" id="pricingSection">
      <h2>Pricing</h2>
      <div class="price">
        <article id="freePriceCard">
          <p class="muted">Free</p>
          <h3>Up to 25 keys</h3>
          <p>Import a small catalog and get a live endpoint. No account needed.</p>
        </article>
        <article id="proPriceCard">
          <p class="muted">Pro, one-time</p>
          <h3>$19 for up to 5,000 keys</h3>
          <p>No monthly fee. Checkout starts only after keys are uploaded and access is saved.</p>
        </article>
      </div>
      <p class="muted" id="pricingNote"></p>
    </section>

    <details class="card">
      <summary>Try the live License API</summary>
      <p>This sandbox uses the demo tenant and key 38b1460a-5104-4067-a91d-77b872934d51.</p>
      <p class="muted" id="demoValidateUrl">/t/demo/v1/licenses/validate</p>
      <label for="sandboxKey">License key</label>
      <input id="sandboxKey" type="text" value="38b1460a-5104-4067-a91d-77b872934d51">
      <label for="sandboxInstance">Instance name or instance ID</label>
      <input id="sandboxInstance" type="text" value="sandbox-mac">
      <div class="row">
        <button type="button" id="sandboxActivate">Activate</button>
        <button type="button" id="sandboxValidate">Validate</button>
        <button type="button" id="sandboxDeactivate">Deactivate</button>
      </div>
      <pre id="sandboxResult">Click Activate, Validate, or Deactivate to see the JSON response.</pre>
    </details>

    <details class="card">
      <summary>API details</summary>
      <p>POST /v1/licenses/activate, POST /v1/licenses/validate, and POST /v1/licenses/deactivate keep the same form fields and JSON.</p>
      <pre>POST https://YOUR_HOST/t/TENANT_ID/v1/licenses/validate
license_key=YOUR_KEY</pre>
    </details>

    <details class="card">
      <summary>CLI reference</summary>
      <pre>npx lemonsqueezy-license-dropin export --api-key "$LEMON_SQUEEZY_API_KEY" --out backup.json
npx lemonsqueezy-license-dropin import --file backup.json</pre>
    </details>

    <details class="card">
      <summary>Self-hosting</summary>
      <p id="selfHostNote">Self-hosted installs can set SELF_HOST=1 to lift the hosted Free and Pro limits.</p>
      <pre>git clone https://github.com/jeeem/lemonsqueezy-license-dropin
cd lemonsqueezy-license-dropin
npm install
npx wrangler d1 create lemonsqueezy-license-dropin
npx wrangler d1 migrations apply lemonsqueezy-license-dropin --remote --config apps/worker/wrangler.toml
npx wrangler deploy --config apps/worker/wrangler.toml</pre>
    </details>

    <details class="card">
      <summary>Data and support</summary>
      <p>The hosted app stores tenant IDs, hashed admin tokens, hashed recovery codes, license keys, activations, pending imports, and the Stripe email and checkout session ID from a paid upgrade. Buyer email and checkout session ID are not shown publicly.</p>
      <p>Download a backup from the dashboard, or delete the tenant in Settings after confirmation. This service has no uptime guarantee. Payment questions can use the receipt email from Stripe.</p>
    </details>

    <p class="footer" id="pageFooter">Open source under MIT. Hosted at https://license-dropin.apps.grok.bot</p>
  </div>

  <dialog id="restoreDialog">
    <h2>Restore access</h2>
    <p>Upload the recovery file you downloaded when the tenant was created.</p>
    <label class="btn primary" for="restoreFile">Upload recovery file</label>
    <input id="restoreFile" type="file" accept=".json,application/json" hidden>
    <p><button type="button" id="manualRestoreToggle">Enter tenant ID and admin token</button></p>
    <div id="manualRestore" class="hidden">
      <label for="restoreTenantId">Tenant ID</label>
      <input id="restoreTenantId" type="text" autocomplete="off">
      <label for="restoreAdminToken">Admin token</label>
      <input id="restoreAdminToken" type="password" autocomplete="off">
      <div class="row"><button type="button" class="primary" id="restoreBtn">Restore tenant</button></div>
    </div>
    <p id="restoreStatus" class="muted"></p>
    <div class="row"><button type="button" id="restoreClose">Close</button></div>
  </dialog>

  <dialog id="settingsDialog">
    <h2>Settings</h2>
    <p>Tenant ID</p>
    <pre id="settingsTenantId"></pre>
    <p>Admin token</p>
    <pre id="settingsAdminToken"></pre>
    <p>Recovery code</p>
    <pre id="settingsRecoveryCode"></pre>
    <label for="settingsRecoveryInput">Recovery code, if you need a new admin token</label>
    <input id="settingsRecoveryInput" type="password" autocomplete="off">
    <div class="row">
      <button type="button" id="settingsDownloadRecovery">Download recovery file</button>
      <button type="button" id="recoverBtn">Rotate admin token</button>
      <button type="button" id="newTenantBtn">Start a new tenant</button>
      <button type="button" id="adminDeleteBtn">Delete this tenant</button>
    </div>
    <p id="settingsStatus" class="muted"></p>
    <div class="row"><button type="button" id="settingsClose">Close</button></div>
  </dialog>

  <script>
    const DEMO_BASE = "/t/demo";
    const STORAGE_KEY = "lsd.session";
    const EXPORT_COMMAND = "npx lemonsqueezy-license-dropin export --api-key " + JSON.stringify("$LEMON_SQUEEZY_API_KEY") + " --out backup.json";
    const state = {
      tenantId: null,
      adminToken: null,
      recoveryCode: null,
      dropInBaseUrl: null,
      pendingPayload: null,
      pendingName: null,
      awaitingPayment: false,
      needsPay: false,
      plan: null,
      keyCount: 0,
      keyLimit: 25,
      selfHost: false,
      checkoutUrl: "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00",
      lastInstanceId: null,
      pollTimer: null,
      fileName: "",
      previewCount: 0,
      savedAccess: false,
      view: "setup",
    };
    const $ = (id) => document.getElementById(id);

    function showView(name) {
      state.view = name;
      document.body.classList.toggle("dash", name === "dash");
      $("setupView").classList.toggle("hidden", name !== "setup");
      $("saveView").classList.toggle("hidden", name !== "save");
      $("doneView").classList.toggle("hidden", name !== "done");
      $("dashView").classList.toggle("hidden", name !== "dash");
      $("pricingSection").classList.toggle("hidden", name === "dash");
    }

    function resetTransientUi() {
      $("saveStatus").textContent = "";
      $("saveStatus").className = "muted";
      $("importStatus").textContent = "";
      $("importStatus").className = "muted";
      $("testKey").value = "";
      $("testPlain").textContent = "A plain result will appear here.";
      $("testPlain").className = "muted";
      $("testResult").textContent = "";
      $("testResult").classList.add("hidden");
      $("pasteBox").classList.add("hidden");
      $("payload").value = "";
      $("importPreview").classList.add("hidden");
      $("importBtn").classList.add("hidden");
      $("addKeyBox").classList.add("hidden");
      $("importMoreBox").classList.add("hidden");
      document.querySelectorAll("details").forEach((item) => { item.open = false; });
    }

    function persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        tenantId: state.tenantId,
        adminToken: state.adminToken,
        recoveryCode: state.recoveryCode,
        dropInBaseUrl: state.dropInBaseUrl,
        pendingPayload: state.pendingPayload,
        pendingName: state.pendingName,
        awaitingPayment: state.awaitingPayment,
        savedAccess: state.savedAccess,
        view: state.view,
      }));
    }

    function clearSession() {
      localStorage.removeItem(STORAGE_KEY);
      state.tenantId = null;
      state.adminToken = null;
      state.recoveryCode = null;
      state.dropInBaseUrl = null;
      state.pendingPayload = null;
      state.pendingName = null;
      state.awaitingPayment = false;
      state.plan = null;
      state.savedAccess = false;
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
        state.pendingName = saved.pendingName || null;
        state.awaitingPayment = Boolean(saved.awaitingPayment);
        state.savedAccess = Boolean(saved.savedAccess);
        state.view = saved.view || "dash";
        return true;
      } catch {
        return false;
      }
    }

    function checkoutUrlFor(tenantId) {
      const url = new URL(state.checkoutUrl || "https://buy.stripe.com/00w5kFgmA67nbut0mm1gs00");
      url.searchParams.set("client_reference_id", tenantId);
      return url.toString();
    }

    function setText(id, value) {
      $(id).textContent = value || "";
    }

    function fillCredentials() {
      setText("tenantId", state.tenantId);
      setText("adminToken", state.adminToken);
      setText("recoveryCode", state.recoveryCode);
      setText("settingsTenantId", state.tenantId);
      setText("settingsAdminToken", state.adminToken);
      setText("settingsRecoveryCode", state.recoveryCode || "Not saved in this browser");
      setText("baseUrl", state.dropInBaseUrl);
      setText("dashBaseUrl", state.dropInBaseUrl);
      $("swapExample").textContent = "Before: POST https://api.lemonsqueezy.com/v1/licenses/validate\\nAfter: POST " + (state.dropInBaseUrl || "") + "/v1/licenses/validate";
      $("planUsage").textContent = (state.plan || "free") + " plan, " + state.keyCount + " of " + state.keyLimit + " keys";
    }

    async function loadConfig() {
      const res = await fetch("/api/config");
      const data = await res.json();
      state.checkoutUrl = data.checkoutUrl || state.checkoutUrl;
      state.selfHost = Boolean(data.selfHost);
      $("demoValidateUrl").textContent = location.origin + DEMO_BASE + "/v1/licenses/validate";
      if (state.selfHost) {
        $("priceLine").textContent = "This self-hosted server does not use the hosted Free and Pro limits.";
        $("pricingSection").classList.add("hidden");
        $("selfHostNote").textContent = "Self-hosted installs do not use hosted Pro checkout.";
        $("pageFooter").textContent = "Open source under MIT. Self-hosted installs do not use hosted Free and Pro limits.";
      }
    }

    function splitLines(raw) {
      return raw.split(String.fromCharCode(10)).map((line) => line.charAt(line.length - 1) === String.fromCharCode(13) ? line.slice(0, -1) : line).filter(Boolean);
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
        const lines = splitLines(raw);
        const header = (lines[0] || "").toLowerCase();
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

    function updateImportPreview() {
      const raw = $("payload").value.trim();
      const box = $("importPreview");
      const button = $("importBtn");
      if (!raw) {
        box.classList.add("hidden");
        button.classList.add("hidden");
        state.previewCount = 0;
        return;
      }
      try {
        const preview = previewImport(raw);
        state.previewCount = preview.count;
        box.classList.remove("hidden");
        box.textContent = (state.fileName || "Pasted backup") + ". " + preview.count + " keys. " + preview.summary + ".";
        if (!state.selfHost && preview.count > 5000) {
          $("importStatus").textContent = "Hosted tenants can import up to 5,000 keys. This backup has " + preview.count + " keys.";
          $("importStatus").className = "bad";
          button.classList.add("hidden");
          return;
        }
        $("importStatus").textContent = "";
        $("importStatus").className = "muted";
        button.classList.remove("hidden");
        if (!state.selfHost && preview.count > 25) {
          button.textContent = "Pay $19 and import " + preview.count + " keys";
        } else {
          button.textContent = "Import " + preview.count + " keys";
        }
      } catch {
        box.classList.remove("hidden");
        box.textContent = "Could not preview that backup. Use a CLI export JSON or CSV.";
        button.classList.add("hidden");
      }
    }

    async function createTenant(payload) {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload ? { payload } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create a tenant.");
      state.tenantId = data.tenantId;
      state.adminToken = data.adminToken;
      state.recoveryCode = data.recoveryCode || null;
      state.dropInBaseUrl = data.dropInBaseUrl;
      state.plan = data.plan;
      state.keyCount = data.keyCount || 0;
      state.keyLimit = data.keyLimit || 25;
      persist();
      return data;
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
      state.keyCount = data.keyCount || 0;
      state.keyLimit = data.keyLimit || state.keyLimit;
      state.dropInBaseUrl = data.dropInBaseUrl || state.dropInBaseUrl;
      fillCredentials();
      persist();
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
        try { await finishPaymentIfReady(); } catch {}
        if (attempts >= 45) {
          stopPolling();
          showStuck(true);
        }
      }, 2000);
    }

    function showStuck(stuck) {
      $("stuckRow").classList.toggle("hidden", !stuck);
      $("dashStuckRow").classList.toggle("hidden", !stuck);
    }

    async function finishPaymentIfReady() {
      const status = await refreshStatus();
      if (!status) return status;
      if (status.plan === "pro" && state.pendingPayload) {
        const { res, data } = await importIntoTenant(state.pendingPayload);
        if (res.ok) {
          state.pendingPayload = null;
          state.awaitingPayment = false;
          state.keyCount = data.total || state.keyCount;
          persist();
          showStuck(false);
          showDone();
          return data;
        }
      }
      if (status.plan === "pro" && !state.pendingPayload && status.keyCount > 0) {
        state.awaitingPayment = false;
        persist();
        showStuck(false);
        showDone();
      }
      return status;
    }

    function showSave(needsPay) {
      fillCredentials();
      state.needsPay = Boolean(needsPay);
      $("saveStatus").textContent = state.savedAccess ? "Recovery file downloaded." : "";
      $("saveStatus").className = state.savedAccess ? "ok" : "muted";
      document.querySelectorAll("#saveView details").forEach((item) => { item.open = false; });
      $("payBtn").textContent = "Pay $19 and import " + (state.previewCount || state.keyCount || "") + " keys";
      revealSaveActions();
      showView("save");
    }

    function revealSaveActions() {
      const ready = Boolean(state.savedAccess);
      $("payRow").classList.toggle("hidden", !(ready && state.needsPay));
      $("continueRow").classList.toggle("hidden", !(ready && !state.needsPay));
    }

    async function showDone() {
      fillCredentials();
      $("importedHeading").textContent = state.keyCount + " keys imported";
      showView("done");
      persist();
      try {
        const res = await adminFetch("/keys?limit=50");
        const data = await res.json();
        if (res.ok && data.keys && data.keys.length && !$("testKey").value) {
          const usable = data.keys.find((item) => item.status === "active" || item.status === "inactive") || data.keys[0];
          $("testKey").value = usable.key;
        }
      } catch {}
    }

    async function showDash() {
      fillCredentials();
      showView("dash");
      await loadAdminKeys();
    }

    async function handleImport() {
      const payload = $("payload").value.trim();
      if (!payload) {
        $("importStatus").textContent = "Choose or paste a backup first.";
        $("importStatus").className = "bad";
        return;
      }
      if (!state.selfHost && state.previewCount > 5000) {
        $("importStatus").textContent = "Hosted tenants can import up to 5,000 keys. This backup has " + state.previewCount + " keys.";
        $("importStatus").className = "bad";
        return;
      }
      $("importBtn").disabled = true;
      $("importStatus").textContent = "Importing keys...";
      $("importStatus").className = "muted";
      try {
        const data = await createTenant(payload);
        state.previewCount = data.pendingKeyCount || data.keyCount || state.previewCount;
        if (data.pendingImport || data.upgrade) {
          state.pendingPayload = payload;
          state.pendingName = state.fileName;
          persist();
          showSave(true);
          return;
        }
        showSave(false);
      } catch (error) {
        $("importStatus").textContent = error instanceof Error ? error.message : "Import failed.";
        $("importStatus").className = "bad";
      } finally {
        $("importBtn").disabled = false;
      }
    }

    async function startCheckout() {
      if (!state.tenantId || state.tenantId === "demo") return;
      if (!state.savedAccess) {
        $("saveStatus").textContent = "Download the recovery file before checkout.";
        $("saveStatus").className = "bad";
        return;
      }
      state.awaitingPayment = true;
      persist();
      startPolling();
      window.location.assign(checkoutUrlFor(state.tenantId));
    }

    function downloadRecovery() {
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
      state.savedAccess = true;
      persist();
      $("saveStatus").textContent = "Recovery file downloaded.";
      $("saveStatus").className = "ok";
      revealSaveActions();
    }

    async function copyText(value) {
      if (value) await navigator.clipboard.writeText(value);
    }

    async function adminFetch(path, init) {
      return fetch("/api/tenants/" + state.tenantId + path, {
        ...init,
        headers: {
          Authorization: "Bearer " + state.adminToken,
          ...(init && init.headers ? init.headers : {}),
        },
      });
    }

    function keyAction(item) {
      if (item.disabled || item.status === "disabled") return { action: "enable", label: "Enable" };
      return { action: "disable", label: "Disable" };
    }

    function customerLabel(item) {
      return item.customer_email || item.customer_name || "None";
    }

    function deviceLabel(item) {
      return (item.instances || []).map((instance) => instance.name || instance.id).join(", ") || "None";
    }

    function actionButton(action, key, label) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => mutateAdminKey(action, key));
      return button;
    }

    function moreMenu(key) {
      const wrap = document.createElement("details");
      wrap.className = "menu";
      const summary = document.createElement("summary");
      summary.textContent = "More";
      const list = document.createElement("div");
      list.className = "menu-list";
      list.appendChild(actionButton("reset-devices", key, "Reset devices"));
      wrap.appendChild(summary);
      wrap.appendChild(list);
      return wrap;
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
      const keys = data.keys || [];
      const root = $("adminKeys");
      root.replaceChildren();
      const table = document.createElement("table");
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      ["Key", "Customer", "Status", "Devices", ""].forEach((label) => {
        const th = document.createElement("th");
        th.textContent = label;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      const tbody = document.createElement("tbody");
      if (!keys.length) {
        const empty = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "No keys found.";
        empty.appendChild(cell);
        tbody.appendChild(empty);
      }
      keys.forEach((item) => {
        const primary = keyAction(item);
        const row = document.createElement("tr");
        [item.key, customerLabel(item), item.status, deviceLabel(item)].forEach((value, index) => {
          const cell = document.createElement("td");
          if (index === 2) {
            const badge = document.createElement("span");
            badge.className = "status";
            badge.textContent = value;
            cell.appendChild(badge);
          } else {
            cell.textContent = value;
          }
          row.appendChild(cell);
        });
        const actions = document.createElement("td");
        actions.appendChild(actionButton(primary.action, item.key, primary.label));
        actions.appendChild(moreMenu(item.key));
        row.appendChild(actions);
        tbody.appendChild(row);

        const card = document.createElement("article");
        card.className = "key-card";
        const title = document.createElement("strong");
        title.textContent = item.key;
        card.appendChild(title);
        [customerLabel(item), item.status, "Devices: " + deviceLabel(item)].forEach((value) => {
          const line = document.createElement("div");
          line.textContent = value;
          card.appendChild(line);
        });
        const cardActions = document.createElement("div");
        cardActions.className = "row";
        cardActions.appendChild(actionButton(primary.action, item.key, primary.label));
        cardActions.appendChild(moreMenu(item.key));
        card.appendChild(cardActions);
        root.appendChild(card);
      });
      table.appendChild(thead);
      table.appendChild(tbody);
      root.insertBefore(table, root.firstChild);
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

    async function restoreTenant(tenantId, adminToken, recoveryCode) {
      const previous = {
        tenantId: state.tenantId,
        adminToken: state.adminToken,
        recoveryCode: state.recoveryCode,
        dropInBaseUrl: state.dropInBaseUrl,
        pendingPayload: state.pendingPayload,
        awaitingPayment: state.awaitingPayment,
        plan: state.plan,
        view: state.view,
      };
      try {
        const probe = await fetch("/api/tenants/" + tenantId + "/keys?limit=1", {
          headers: { Authorization: "Bearer " + adminToken },
        });
        const probeBody = await probe.json();
        if (!probe.ok) throw new Error(probeBody.error || "Could not restore that tenant.");
        state.tenantId = tenantId;
        state.adminToken = adminToken;
        state.recoveryCode = recoveryCode || state.recoveryCode;
        state.savedAccess = true;
        await refreshStatus();
        persist();
        $("restoreDialog").close();
        await showDash();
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
    }

    $("copyExport").addEventListener("click", () => copyText($("exportCommand").textContent));
    $("pasteToggle").addEventListener("click", () => $("pasteBox").classList.toggle("hidden"));
    $("payload").addEventListener("input", () => {
      state.fileName = "";
      updateImportPreview();
    });
    $("fileInput").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      state.fileName = file.name;
      $("payload").value = await file.text();
      updateImportPreview();
    });
    $("dropArea").addEventListener("dragover", (event) => {
      event.preventDefault();
      $("dropArea").classList.add("drag");
    });
    $("dropArea").addEventListener("dragleave", () => $("dropArea").classList.remove("drag"));
    $("dropArea").addEventListener("drop", async (event) => {
      event.preventDefault();
      $("dropArea").classList.remove("drag");
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (!file) return;
      state.fileName = file.name;
      $("payload").value = await file.text();
      updateImportPreview();
    });
    $("importBtn").addEventListener("click", () => handleImport());
    $("downloadRecovery").addEventListener("click", downloadRecovery);
    $("continueBtn").addEventListener("click", () => {
      if (!state.savedAccess) {
        $("saveStatus").textContent = "Download the recovery file before continuing.";
        $("saveStatus").className = "bad";
        return;
      }
      showDone();
    });
    $("settingsDownloadRecovery").addEventListener("click", downloadRecovery);
    $("payBtn").addEventListener("click", () => startCheckout());
    $("copyBase").addEventListener("click", () => copyText(state.dropInBaseUrl));
    $("copyDashBase").addEventListener("click", () => copyText(state.dropInBaseUrl));
    $("openDashBtn").addEventListener("click", () => showDash());
    $("testBtn").addEventListener("click", async () => {
      const key = $("testKey").value.trim();
      const res = await fetch(state.dropInBaseUrl + "/v1/licenses/validate", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ license_key: key }).toString(),
      });
      const data = await res.json();
      $("testPlain").textContent = data && data.valid ? "This key is valid." : "This key is not valid.";
      $("testPlain").className = data && data.valid ? "ok" : "bad";
      $("testResult").textContent = JSON.stringify(data, null, 2);
    });
    $("showJsonBtn").addEventListener("click", () => $("testResult").classList.toggle("hidden"));
    $("refreshStatus").addEventListener("click", () => finishPaymentIfReady().catch(() => showStuck(true)));
    $("importPendingBtn").addEventListener("click", () => finishPaymentIfReady().catch(() => showStuck(true)));
    $("dashRefreshStatus").addEventListener("click", () => finishPaymentIfReady().catch(() => showStuck(true)));
    $("dashImportPendingBtn").addEventListener("click", () => finishPaymentIfReady().catch(() => showStuck(true)));

    $("restoreOpen").addEventListener("click", () => $("restoreDialog").showModal());
    $("restoreClose").addEventListener("click", () => $("restoreDialog").close());
    $("manualRestoreToggle").addEventListener("click", () => $("manualRestore").classList.toggle("hidden"));
    $("restoreFile").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!data.tenantId || !data.adminToken) throw new Error("That recovery file is missing a tenant ID or admin token.");
        await restoreTenant(data.tenantId, data.adminToken, data.recoveryCode || null);
      } catch (error) {
        $("restoreStatus").textContent = error instanceof Error ? error.message : "That recovery file could not be read.";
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
      await restoreTenant(tenantId, adminToken, null);
    });

    $("settingsOpen").addEventListener("click", () => {
      fillCredentials();
      $("settingsDialog").showModal();
    });
    $("settingsClose").addEventListener("click", () => $("settingsDialog").close());
    $("adminSearchBtn").addEventListener("click", () => loadAdminKeys());
    $("addKeyBtn").addEventListener("click", () => $("addKeyBox").classList.toggle("hidden"));
    $("importMoreBtn").addEventListener("click", () => $("importMoreBox").classList.toggle("hidden"));
    $("adminCreateBtn").addEventListener("click", async () => {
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
      await refreshStatus();
      await loadAdminKeys();
    });
    $("moreFile").addEventListener("change", async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      $("moreFile").dataset.payload = await file.text();
    });
    $("importMoreGo").addEventListener("click", async () => {
      const payload = $("moreFile").dataset.payload || "";
      if (!payload) {
        $("adminStatus").textContent = "Choose a backup file first.";
        $("adminStatus").className = "bad";
        return;
      }
      const { res, data } = await importIntoTenant(payload);
      if (!res.ok) {
        $("adminStatus").textContent = data.error || "Import failed.";
        $("adminStatus").className = "bad";
        return;
      }
      await refreshStatus();
      await loadAdminKeys();
    });
    $("downloadBackupBtn").addEventListener("click", async () => {
      const res = await adminFetch("/export");
      if (!res.ok) {
        $("adminStatus").textContent = "Could not export keys.";
        $("adminStatus").className = "bad";
        return;
      }
      const blob = await res.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = state.tenantId + "-keys.json";
      link.click();
      URL.revokeObjectURL(link.href);
    });
    $("recoverBtn").addEventListener("click", async () => {
      const recoveryCode = $("settingsRecoveryInput").value.trim() || state.recoveryCode || "";
      if (!state.tenantId || !recoveryCode) {
        $("settingsStatus").textContent = "Enter the recovery code to rotate the admin token.";
        $("settingsStatus").className = "bad";
        return;
      }
      const res = await fetch("/api/tenants/" + state.tenantId + "/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recoveryCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("settingsStatus").textContent = data.error || "Could not rotate the admin token.";
        $("settingsStatus").className = "bad";
        return;
      }
      state.adminToken = data.adminToken;
      persist();
      fillCredentials();
      $("settingsStatus").textContent = "New admin token issued. Download a new recovery file if you need one.";
      $("settingsStatus").className = "ok";
    });
    $("newTenantBtn").addEventListener("click", () => {
      if (!confirm("Start a new tenant? This discards the saved session in this browser.")) return;
      clearSession();
      $("settingsDialog").close();
      resetTransientUi();
      showView("setup");
    });
    $("adminDeleteBtn").addEventListener("click", async () => {
      if (!confirm("Delete this tenant and all of its keys? This cannot be undone.")) return;
      const typed = prompt("Type the tenant ID to confirm deletion.");
      if (typed !== state.tenantId) {
        $("settingsStatus").textContent = "Tenant ID did not match. Nothing was deleted.";
        $("settingsStatus").className = "bad";
        return;
      }
      const res = await adminFetch("", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: state.tenantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        $("settingsStatus").textContent = data.error || "Could not delete that tenant.";
        $("settingsStatus").className = "bad";
        return;
      }
      clearSession();
      $("settingsDialog").close();
      resetTransientUi();
      showView("setup");
    });

    async function sandboxCall(action) {
      const key = $("sandboxKey").value.trim();
      const instance = $("sandboxInstance").value.trim();
      const body = { license_key: key };
      if (action === "activate") body.instance_name = instance || "sandbox-mac";
      if (action === "validate" && state.lastInstanceId) body.instance_id = state.lastInstanceId;
      if (action === "deactivate") body.instance_id = state.lastInstanceId || instance;
      const res = await fetch(DEMO_BASE + "/v1/licenses/" + action, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data && data.instance && data.instance.id) {
        state.lastInstanceId = data.instance.id;
        $("sandboxInstance").value = data.instance.id;
      }
      $("sandboxResult").textContent = JSON.stringify(data, null, 2);
    }
    $("sandboxActivate").addEventListener("click", () => sandboxCall("activate"));
    $("sandboxValidate").addEventListener("click", () => sandboxCall("validate"));
    $("sandboxDeactivate").addEventListener("click", () => sandboxCall("deactivate"));

    window.addEventListener("pageshow", () => {
      if (state.awaitingPayment) startPolling();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && state.awaitingPayment) startPolling();
    });

    loadConfig().then(async () => {
      $("exportCommand").textContent = EXPORT_COMMAND;
      if (!restoreSession()) {
        showView("setup");
        return;
      }
      try {
        const status = await refreshStatus();
        if (state.awaitingPayment || (status && status.pendingImport)) {
          showStuck(true);
          if (state.savedAccess) showSave(status && status.plan !== "pro");
          else showSave(true);
          startPolling();
          if (status && status.plan === "pro") await finishPaymentIfReady();
          return;
        }
        if (!state.savedAccess) {
          showSave(status && status.plan !== "pro" && state.pendingPayload);
          return;
        }
        await showDash();
      } catch {
        showView("setup");
      }
    });
  </script>
</body>
</html>`;
}
