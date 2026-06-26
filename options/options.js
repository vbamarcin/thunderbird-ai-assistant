"use strict";

const PROVIDER_LABELS = {
  openai:     { name: "OpenAI (GPT)",       keyLabel: "API Key",          keyPlaceholder: "sk-...",             modelPlaceholder: "gpt-4o-mini" },
  anthropic:  { name: "Anthropic (Claude)", keyLabel: "API Key",          keyPlaceholder: "sk-ant-...",         modelPlaceholder: "claude-haiku-4-5-20251001" },
  gemini:     { name: "Google (Gemini)",    keyLabel: "API Key",          keyPlaceholder: "AIza...",            modelPlaceholder: "gemini-1.5-flash" },
  grok:       { name: "xAI (Grok)",         keyLabel: "API Key",          keyPlaceholder: "xai-...",            modelPlaceholder: "grok-2" },
  groq:       { name: "Groq",               keyLabel: "API Key",          keyPlaceholder: "gsk_...",            modelPlaceholder: "llama-3.3-70b-versatile" },
  openrouter: { name: "OpenRouter",         keyLabel: "API Key",          keyPlaceholder: "sk-or-...",          modelPlaceholder: "openai/gpt-4o-mini" },
  ollama:     { name: "Ollama (lokalny)",   keyLabel: "URL (opcjonalne)", keyPlaceholder: "http://localhost:11434/v1", modelPlaceholder: "llama3.2" }
};

let settings = {
  activeProvider: "openai",
  providers: Object.fromEntries(Object.keys(PROVIDER_LABELS).map(id => [id, { apiKey: "", model: "" }])),
  styles: [],
  useSync:    false,
  encryptKeys: false
};

// ── TABS ──────────────────────────────────────────────────────────────────────

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}-content`).classList.add("active");
    if (tab.dataset.tab === "history") renderHistory();
  });
});

// ── PROVIDERS ─────────────────────────────────────────────────────────────────

function escHtml(s) { return String(s || "").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

function renderProviders() {
  const container = document.getElementById("providers-list");
  container.innerHTML = "";
  Object.entries(PROVIDER_LABELS).forEach(([id, meta]) => {
    const cfg = settings.providers[id] || { apiKey: "", model: "" };
    const apiKeyValue = (typeof cfg.apiKey === "string") ? cfg.apiKey : (cfg.apiKey ? "••••••••" : "");
    const block = document.createElement("div");
    block.className = "provider-block";
    block.innerHTML = `
      <h3>${meta.name}</h3>
      <div class="field">
        <label>${meta.keyLabel}</label>
        <input type="password" id="prov-key-${id}" value="${escHtml(apiKeyValue)}" placeholder="${meta.keyPlaceholder}" autocomplete="off">
        <button class="btn btn-sm btn-test" data-provider="${id}">Test</button>
      </div>
      <div class="field">
        <label>Model</label>
        <input type="text" id="prov-model-${id}" value="${escHtml(cfg.model)}" placeholder="${meta.modelPlaceholder}">
        <span class="test-result" id="test-result-${id}"></span>
      </div>
    `;
    container.appendChild(block);
  });
  container.querySelectorAll(".btn-test").forEach(btn => {
    btn.addEventListener("click", () => testProvider(btn.dataset.provider));
  });
}

async function testProvider(providerId) {
  readProvidersFromDOM();
  const cfg = settings.providers[providerId];
  const el  = document.getElementById(`test-result-${providerId}`);
  el.textContent = "…"; el.className = "test-result";
  try {
    await messenger.runtime.sendMessage({ type: "TEST_AI", providerId, apiKey: cfg.apiKey, model: cfg.model });
    el.textContent = "✓ OK"; el.className = "test-result test-ok";
  } catch (err) {
    el.textContent = `✕ ${err.message}`; el.className = "test-result test-err";
  }
}

// ── STYLES ────────────────────────────────────────────────────────────────────

function renderStyles() {
  const container = document.getElementById("styles-list");
  container.innerHTML = "";
  settings.styles.forEach((style, idx) => {
    const row = document.createElement("div");
    row.className = "style-row"; row.dataset.idx = idx;
    row.innerHTML = `
      <div class="style-row-header">
        <input type="text" class="style-name" value="${escHtml(style.name)}" placeholder="Nazwa stylu">
        <button class="btn btn-sm btn-danger btn-delete-style" data-idx="${idx}">Usuń</button>
      </div>
      <textarea class="style-prompt" placeholder="Instrukcja dla AI…">${escHtml(style.prompt)}</textarea>
    `;
    container.appendChild(row);
  });
  container.querySelectorAll(".btn-delete-style").forEach(btn => {
    btn.addEventListener("click", () => { settings.styles.splice(parseInt(btn.dataset.idx, 10), 1); renderStyles(); });
  });
}

function addStyle() {
  settings.styles.push({ id: `style-${Date.now()}`, name: "", prompt: "" });
  renderStyles();
  const rows = document.querySelectorAll(".style-row");
  rows[rows.length - 1]?.querySelector(".style-name")?.focus();
}

// ── HISTORY ───────────────────────────────────────────────────────────────────

async function renderHistory() {
  const history = await messenger.runtime.sendMessage({ type: "GET_HISTORY" }) || [];
  const container = document.getElementById("history-list");
  document.getElementById("history-count").textContent = `${history.length} wpisów`;
  container.innerHTML = "";
  if (history.length === 0) {
    container.innerHTML = '<div class="history-empty">Brak historii.<br>Historia pojawi się po użyciu wtyczki.</div>';
    return;
  }
  history.forEach(entry => {
    const div = document.createElement("div");
    div.className = "history-item";
    const badgeClass = `badge-${entry.mode || "write"}`;
    const modeLabel = { rewrite: "✏ Przepisz", write: "✨ Napisz", translate: "🌐 Tłumacz" }[entry.mode] || entry.mode;
    const date = new Date(entry.timestamp).toLocaleString("pl-PL");
    div.innerHTML = `
      <div class="history-meta">
        <span class="badge ${badgeClass}">${modeLabel}</span>
        ${entry.style ? `<span class="badge" style="background:#f3f4f6;color:#374151">${escHtml(entry.style)}</span>` : ""}
        ${entry.provider ? `<span class="badge" style="background:#f3f4f6;color:#374151">${escHtml(entry.provider)}</span>` : ""}
        <span class="history-time">${date}</span>
      </div>
      ${entry.original ? `<div class="history-text" style="color:#888;font-size:11px;margin-bottom:4px">Oryginał: ${escHtml(entry.original.slice(0, 150))}</div>` : ""}
      ${entry.description ? `<div class="history-text" style="color:#888;font-size:11px;margin-bottom:4px">Opis: ${escHtml(entry.description.slice(0, 150))}</div>` : ""}
    `;
    container.appendChild(div);
  });
}

document.getElementById("btn-clear-history").addEventListener("click", async () => {
  if (!confirm("Wyczyścić całą historię?")) return;
  await messenger.runtime.sendMessage({ type: "CLEAR_HISTORY" });
  renderHistory();
});

// ── READ FROM DOM ─────────────────────────────────────────────────────────────

function readProvidersFromDOM() {
  Object.keys(PROVIDER_LABELS).forEach(id => {
    const keyEl   = document.getElementById(`prov-key-${id}`);
    const modelEl = document.getElementById(`prov-model-${id}`);
    if (keyEl && modelEl) {
      const keyVal = keyEl.value.trim();
      settings.providers[id] = {
        apiKey: keyVal !== "••••••••" ? keyVal : (settings.providers[id]?.apiKey || ""),
        model:  modelEl.value.trim()
      };
    }
  });
}

function readStylesFromDOM() {
  document.querySelectorAll(".style-row").forEach((row, idx) => {
    const nameEl   = row.querySelector(".style-name");
    const promptEl = row.querySelector(".style-prompt");
    if (nameEl && promptEl && settings.styles[idx]) {
      settings.styles[idx].name   = nameEl.value.trim();
      settings.styles[idx].prompt = promptEl.value.trim();
    }
  });
  settings.styles = settings.styles.filter(s => s.name.length > 0);
}

// ── SAVE ──────────────────────────────────────────────────────────────────────

async function save() {
  readProvidersFromDOM();
  readStylesFromDOM();
  settings.activeProvider = document.getElementById("active-provider").value;
  settings.useSync        = document.getElementById("opt-sync").checked;
  settings.encryptKeys    = document.getElementById("opt-encrypt").checked;

  // If encrypt option is on, encrypt any plaintext keys
  if (settings.encryptKeys) {
    for (const [id, cfg] of Object.entries(settings.providers)) {
      if (cfg.apiKey && typeof cfg.apiKey === "string" && cfg.apiKey.length > 0 && cfg.apiKey !== "••••••••") {
        try {
          const encrypted = await messenger.runtime.sendMessage({ type: "ENCRYPT_KEY", plaintext: cfg.apiKey });
          settings.providers[id] = { ...cfg, apiKey: encrypted };
        } catch (e) { /* keep as plain if encryption fails */ }
      }
    }
  }

  const storage = settings.useSync ? messenger.storage.sync : messenger.storage.local;
  await storage.set({
    activeProvider: settings.activeProvider,
    providers:      settings.providers,
    styles:         settings.styles,
    useSync:        settings.useSync,
    encryptKeys:    settings.encryptKeys
  });

  // If switched to sync, also save styles to local for immediate use
  if (settings.useSync) {
    await messenger.storage.local.set({ styles: settings.styles, activeProvider: settings.activeProvider });
  }

  const statusEl = document.getElementById("save-status");
  statusEl.textContent = "✓ Zapisano!";
  setTimeout(() => { statusEl.textContent = ""; }, 2000);
  renderStyles();
}

// ── INIT ──────────────────────────────────────────────────────────────────────

(async () => {
  // Detect language
  const uiLang = messenger.i18n.getUILanguage();
  const langEl = document.getElementById("detected-lang");
  if (langEl) langEl.textContent = uiLang.startsWith("pl") ? `🇵🇱 Polski (${uiLang})` : `🇬🇧 English (${uiLang})`;

  // Load from sync if available, else local
  let stored = await messenger.storage.sync.get({ useSync: false }).catch(() => ({ useSync: false }));
  const useSync = stored.useSync;
  const storage = useSync ? messenger.storage.sync : messenger.storage.local;
  stored = await storage.get({
    activeProvider: "openai",
    providers: settings.providers,
    styles: [],
    useSync: false,
    encryptKeys: false
  });

  settings.activeProvider = stored.activeProvider;
  settings.providers      = { ...settings.providers, ...stored.providers };
  settings.styles         = stored.styles;
  settings.useSync        = stored.useSync;
  settings.encryptKeys    = stored.encryptKeys;

  document.getElementById("active-provider").value = settings.activeProvider;
  document.getElementById("opt-sync").checked    = settings.useSync;
  document.getElementById("opt-encrypt").checked = settings.encryptKeys;

  document.getElementById("opt-encrypt").addEventListener("change", () => {
    document.getElementById("encrypt-note").style.display =
      document.getElementById("opt-encrypt").checked ? "block" : "none";
  });

  renderProviders();
  renderStyles();

  document.getElementById("btn-add-style").addEventListener("click", addStyle);
  document.getElementById("btn-save").addEventListener("click", save);
})();
