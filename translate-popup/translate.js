"use strict";

const lang = (() => { try { return messenger.i18n.getUILanguage().startsWith("pl") ? "pl" : "en"; } catch { return "pl"; } })();
const t = (pl, en) => lang === "pl" ? pl : en;

document.getElementById("lbl-target").textContent    = t("Przetłumacz na język:", "Translate to:");
document.getElementById("btn-translate").textContent = t("🌐 Tłumacz", "🌐 Translate");
document.getElementById("btn-accept").textContent    = t("✓ Wstaw w email", "✓ Insert in email");
document.getElementById("btn-cancel").textContent    = t("✕ Anuluj", "✕ Cancel");

function showError(msg) {
  const el = document.getElementById("error");
  el.textContent = msg; el.style.display = "block";
}

(async () => {
  const { _pending, activeProvider, providers } = await messenger.storage.local.get({
    _pending: null, activeProvider: "openai", providers: {}
  });

  if (!_pending?.text) { showError(t("Brak tekstu do tłumaczenia.", "No text to translate.")); return; }

  const cfg = (providers || {})[activeProvider] || {};
  const resultEl = document.getElementById("result-text");
  let lastResult = "";

  async function runTranslation() {
    const targetLang = document.getElementById("target-lang").value;
    const langNames = { pl: "Polish", en: "English", de: "German", fr: "French", es: "Spanish", uk: "Ukrainian", ru: "Russian" };
    const systemPrompt = `You are a professional translator. Translate to ${langNames[targetLang] || targetLang}. Preserve formatting and tone. Return ONLY the translated text.`;

    document.getElementById("btn-translate").disabled = true;
    document.getElementById("btn-accept").disabled = true;
    resultEl.textContent = "";
    lastResult = "";
    document.getElementById("result-section").style.display = "block";

    const port = messenger.runtime.connect({ name: "ai-stream" });

    await new Promise((resolve, reject) => {
      port.onMessage.addListener(msg => {
        if (msg.type === "CHUNK") { lastResult += msg.text; resultEl.textContent = lastResult; }
        if (msg.type === "DONE")  { resolve(); port.disconnect(); }
        if (msg.type === "ERROR") { reject(new Error(msg.message)); port.disconnect(); }
      });
      port.postMessage({
        type: "START_STREAM",
        providerId: activeProvider,
        model: cfg.model || "",
        systemPrompt,
        userMessage: _pending.text,
        historyEntry: { mode: "translate", targetLang, provider: activeProvider }
      });
    });

    document.getElementById("btn-translate").disabled = false;
    document.getElementById("btn-accept").disabled = false;
  }

  document.getElementById("btn-translate").addEventListener("click", async () => {
    try { await runTranslation(); } catch (err) { showError(err.message); document.getElementById("btn-translate").disabled = false; }
  });

  document.getElementById("btn-accept").addEventListener("click", async () => {
    const tabId = _pending.tabId;
    if (!tabId) { showError(t("Brak ID okna compose.", "No compose window.")); return; }
    try {
      await messenger.runtime.sendMessage({ type: "APPLY_RESULT", tabId, mode: "write", text: resultEl.textContent });
      window.close();
    } catch (err) { showError(err.message); }
  });

  document.getElementById("btn-cancel").addEventListener("click", () => window.close());
})();
