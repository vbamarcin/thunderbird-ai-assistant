"use strict";

const DEFAULT_STYLES = [
  { id: "style-official", name: "Oficjalnie",  prompt: "Przepisz w formalnym, profesjonalnym tonie. Używaj form grzecznościowych (Pan/Pani). Unikaj skrótów i potocznych wyrażeń." },
  { id: "style-it",       name: "Język IT",    prompt: "Przepisz używając technicznego języka IT. Możesz używać angielskich terminów technicznych. Styl precyzyjny i konkretny." },
  { id: "style-casual",   name: "Na luzie",    prompt: "Przepisz w nieformalnym, przyjaznym tonie. Możesz używać potocznych wyrażeń i skrótów. Styl swobodny i naturalny." },
  { id: "style-humor",    name: "Z humorem",   prompt: "Przepisz z lekkim humorem i pozytywną energią. Dodaj odrobinę żartu lub ciepłego komentarza, zachowując sens wiadomości." }
];

const MAX_HISTORY = 50;

// ── HISTORY ───────────────────────────────────────────────────────────────────

async function saveHistory(entry) {
  const { history = [] } = await messenger.storage.local.get({ history: [] });
  history.unshift({ ...entry, timestamp: Date.now() });
  await messenger.storage.local.set({ history: history.slice(0, MAX_HISTORY) });
}

// ── CRYPTO (API key obfuscation) ──────────────────────────────────────────────

async function encryptKey(plaintext) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plaintext));
  const exportedKey = await crypto.subtle.exportKey("raw", key);
  return {
    key: Array.from(new Uint8Array(exportedKey)),
    iv:  Array.from(iv),
    data: Array.from(new Uint8Array(encrypted))
  };
}

async function decryptKey(stored) {
  const dec = new TextDecoder();
  const key = await crypto.subtle.importKey("raw", new Uint8Array(stored.key), { name: "AES-GCM" }, false, ["decrypt"]);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(stored.iv) }, key, new Uint8Array(stored.data));
  return dec.decode(decrypted);
}

// Helper: get API key (handles both plain string and encrypted object)
async function resolveApiKey(keyOrObj) {
  if (!keyOrObj) return "";
  if (typeof keyOrObj === "string") return keyOrObj;
  if (keyOrObj.key && keyOrObj.iv && keyOrObj.data) {
    try { return await decryptKey(keyOrObj); } catch { return ""; }
  }
  return String(keyOrObj);
}

// ── STREAMING via runtime.connect port ────────────────────────────────────────

messenger.runtime.onConnect.addListener(port => {
  if (port.name !== "ai-stream") return;

  port.onMessage.addListener(async msg => {
    if (msg.type !== "START_STREAM") return;

    try {
      const { providerId, model, systemPrompt, userMessage, historyEntry } = msg;
      const { providers = {} } = await messenger.storage.local.get({ providers: {} });
      const cfg = providers[providerId] || {};
      const apiKey = await resolveApiKey(cfg.apiKey);

      let usageData = null;
      for await (const chunk of callAIStream({ providerId, apiKey, model, systemPrompt, userMessage })) {
        if (chunk && typeof chunk === "object" && chunk.__usage) {
          usageData = chunk.__usage;
          continue;
        }
        try { port.postMessage({ type: "CHUNK", text: chunk }); } catch { break; }
      }
      const usageFormatted = usageData ? formatUsage(providerId, model, usageData) : null;
      port.postMessage({ type: "DONE", usage: usageFormatted });

      // Save to history
      if (historyEntry) await saveHistory(historyEntry);

    } catch (err) {
      try { port.postMessage({ type: "ERROR", message: err.message }); } catch {}
    }
  });
});

// ── MESSAGE HANDLER ───────────────────────────────────────────────────────────

messenger.runtime.onMessage.addListener(async (msg) => {

  if (msg.type === "CALL_AI") {
    const { providers = {} } = await messenger.storage.local.get({ providers: {} });
    const cfg = providers[msg.providerId] || {};
    const apiKey = await resolveApiKey(cfg.apiKey);
    const result = await callAI({ providerId: msg.providerId, apiKey, model: msg.model, systemPrompt: msg.systemPrompt, userMessage: msg.userMessage });
    if (msg.historyEntry) await saveHistory({ ...msg.historyEntry, result });
    return result;
  }

  if (msg.type === "APPLY_RESULT") {
    const type = msg.mode === "rewrite" ? "REPLACE_SELECTION" : "INSERT_AT_CURSOR";
    try {
      await messenger.tabs.sendMessage(msg.tabId, { type, text: msg.text });
    } catch (e) {
      throw new Error("Nie udało się wstawić tekstu. Czy okno compose jest nadal otwarte?");
    }
    return { success: true };
  }

  if (msg.type === "TEST_AI") {
    const apiKey = await resolveApiKey(msg.apiKey);
    return callAI({
      providerId: msg.providerId, apiKey, model: msg.model,
      systemPrompt: "Jesteś pomocnym asystentem. Odpowiadaj bardzo krótko.",
      userMessage:  "Odpowiedz tylko słowem: OK"
    });
  }

  if (msg.type === "GET_HISTORY") {
    const { history = [] } = await messenger.storage.local.get({ history: [] });
    return history;
  }

  if (msg.type === "CLEAR_HISTORY") {
    await messenger.storage.local.set({ history: [] });
    return { success: true };
  }

  if (msg.type === "ENCRYPT_KEY") {
    return encryptKey(msg.plaintext);
  }

  if (msg.type === "SAVE_HISTORY") {
    await saveHistory(msg.entry);
    return { success: true };
  }
});

// ── CONTEXT MENU ─────────────────────────────────────────────────────────────

async function buildContextMenu() {
  await messenger.menus.removeAll();

  const { styles = [] } = await messenger.storage.local.get({ styles: [] });

  messenger.menus.create({ id: "ai-separator-top", type: "separator", contexts: ["compose_body"] });

  styles.forEach(style => {
    messenger.menus.create({
      id: `ctx-rewrite-${style.id}`,
      title: `AI: ✏ Przepisz — ${style.name}`,
      contexts: ["compose_body"]
    });
  });

  messenger.menus.create({ id: "ctx-separator-1", type: "separator", contexts: ["compose_body"] });
  messenger.menus.create({ id: "ctx-write",     title: "AI: ✨ Napisz za mnie...",     contexts: ["compose_body"] });
  messenger.menus.create({ id: "ctx-translate", title: "AI: 🌐 Tłumacz...",            contexts: ["compose_body"] });
  messenger.menus.create({ id: "ctx-subject",   title: "AI: 💡 Zaproponuj temat...",  contexts: ["compose_body"] });
  messenger.menus.create({ id: "ctx-separator-2", type: "separator", contexts: ["compose_body"] });
  messenger.menus.create({ id: "ctx-settings",  title: "AI: ⚙ Ustawienia",            contexts: ["compose_body"] });
}

messenger.menus.onClicked.addListener(async (info, tab) => {
  const tabId = tab?.id;
  if (!tabId) return;

  let context;
  try { context = await messenger.tabs.sendMessage(tabId, { type: "GET_CONTEXT" }); } catch {}

  const menuId = String(info.menuItemId);

  if (menuId.startsWith("ctx-rewrite-")) {
    const styleId = menuId.replace("ctx-rewrite-", "");
    if (!context?.hasSelection) return;
    await messenger.storage.local.set({ _pending: { mode: "rewrite", styleId, context, tabId } });
    messenger.windows.create({ url: "result-popup/result.html", type: "popup", width: 720, height: 680 });
    return;
  }

  if (menuId === "ctx-write") {
    await messenger.storage.local.set({ _pending: { mode: "write", tabId } });
    messenger.windows.create({ url: "write-popup/write.html", type: "popup", width: 640, height: 640 });
    return;
  }

  if (menuId === "ctx-translate") {
    const text = context?.selectedText || context?.fullBody || "";
    if (!text.trim()) return;
    await messenger.storage.local.set({ _pending: { mode: "translate", text, tabId } });
    messenger.windows.create({ url: "translate-popup/translate.html", type: "popup", width: 540, height: 400 });
    return;
  }

  if (menuId === "ctx-subject") {
    await messenger.storage.local.set({ _pending: { mode: "subject", tabId, body: context?.fullBody || "", subject: context?.subject || "" } });
    messenger.windows.create({ url: "subject-popup/subject.html", type: "popup", width: 520, height: 380 });
    return;
  }

  if (menuId === "ctx-settings") {
    messenger.runtime.openOptionsPage();
  }
});

messenger.storage.onChanged.addListener(changes => {
  if ("styles" in changes) buildContextMenu();
});

async function init() {
  const data = await messenger.storage.local.get({ styles: null, activeProvider: null });
  if (!data.styles || data.styles.length === 0) {
    await messenger.storage.local.set({ styles: DEFAULT_STYLES });
  }
  if (!data.activeProvider) {
    await messenger.storage.local.set({
      activeProvider: "openai",
      providers: {
        openai:     { apiKey: "", model: "gpt-4o-mini" },
        anthropic:  { apiKey: "", model: "claude-haiku-4-5-20251001" },
        gemini:     { apiKey: "", model: "gemini-1.5-flash" },
        grok:       { apiKey: "", model: "grok-2" },
        groq:       { apiKey: "", model: "llama-3.3-70b-versatile" },
        openrouter: { apiKey: "", model: "openai/gpt-4o-mini" },
        ollama:     { apiKey: "", model: "llama3.2" }
      }
    });
  }
  await messenger.composeScripts.register({ js: [{ file: "compose-script.js" }] });
  await buildContextMenu();
  console.log("AI Email Assistant: gotowy.");
}

init();
