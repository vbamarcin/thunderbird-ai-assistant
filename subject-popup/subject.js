"use strict";

const lang = (() => { try { return messenger.i18n.getUILanguage().startsWith("pl") ? "pl" : "en"; } catch { return "pl"; } })();

function showError(msg) {
  const el = document.getElementById("error");
  el.textContent = msg; el.style.display = "block";
}

(async () => {
  const { _pending, activeProvider, providers } = await messenger.storage.local.get({
    _pending: null, activeProvider: "openai", providers: {}
  });

  if (!_pending?.tabId) { showError("Brak kontekstu. Zamknij i spróbuj ponownie."); return; }

  const body    = _pending.body    || "";
  const subject = _pending.subject || "";
  const tabId   = _pending.tabId;
  const cfg     = (providers || {})[activeProvider] || {};

  const systemPrompt = lang === "pl"
    ? "Jesteś asystentem do pisania emaili. Na podstawie treści emaila zaproponuj DOKŁADNIE 3 konkretne tematy wiadomości. Każdy temat w osobnej linii, bez numeracji, bez cudzysłowów, bez komentarzy. Tematy powinny być zwięzłe (max 80 znaków) i opisywać sedno wiadomości."
    : "You are an email writing assistant. Based on the email body, suggest EXACTLY 3 concise subject lines. One per line, no numbering, no quotes, no comments. Max 80 characters each.";

  const userMessage = `${subject ? `Current subject: ${subject}\n\n` : ""}Email body:\n${body.slice(0, 2000)}`;

  async function generate() {
    document.getElementById("btn-generate").disabled = true;
    document.getElementById("loading").style.display = "block";
    document.getElementById("suggestions").style.display = "none";
    document.getElementById("error").style.display = "none";
    document.getElementById("usage-bar").textContent = "";

    let fullText = "";

    const port = messenger.runtime.connect({ name: "ai-stream" });

    try {
      await new Promise((resolve, reject) => {
        port.onMessage.addListener(msg => {
          if (msg.type === "CHUNK") { fullText += msg.text; }
          if (msg.type === "DONE") {
            if (msg.usage) {
              const u = msg.usage;
              document.getElementById("usage-bar").textContent =
                `${u.inp}↑ ${u.out}↓ tokenów${u.cost ? ` · ${u.cost}` : ""}`;
            }
            resolve(); port.disconnect();
          }
          if (msg.type === "ERROR") { reject(new Error(msg.message)); port.disconnect(); }
        });
        port.postMessage({
          type: "START_STREAM",
          providerId: activeProvider,
          model: cfg.model || "",
          systemPrompt,
          userMessage,
          historyEntry: { mode: "subject", provider: activeProvider }
        });
      });
    } catch (err) {
      showError(`Błąd: ${err.message}`);
      document.getElementById("btn-generate").disabled = false;
      document.getElementById("loading").style.display = "none";
      return;
    }

    // Parse suggestions — split by newlines, clean up
    const suggestions = fullText
      .split("\n")
      .map(s => s.trim().replace(/^[-•*\d.]+\s*/, "").replace(/^["']|["']$/g, "").trim())
      .filter(s => s.length > 0 && s.length <= 120)
      .slice(0, 3);

    document.getElementById("loading").style.display = "none";

    if (suggestions.length === 0) {
      showError("Nie udało się wygenerować propozycji. Spróbuj ponownie.");
      document.getElementById("btn-generate").disabled = false;
      return;
    }

    const list = document.getElementById("suggestions-list");
    list.innerHTML = "";
    suggestions.forEach(s => {
      const div = document.createElement("div");
      div.className = "suggestion";
      div.textContent = s;
      div.addEventListener("click", async () => {
        try {
          await messenger.tabs.sendMessage(tabId, { type: "SET_SUBJECT", text: s });
          window.close();
        } catch (e) {
          showError("Nie można ustawić tematu — czy okno compose jest otwarte?");
        }
      });
      list.appendChild(div);
    });

    document.getElementById("suggestions").style.display = "block";
    document.getElementById("btn-generate").disabled = false;
  }

  document.getElementById("btn-generate").addEventListener("click", generate);

  // Auto-generate on open
  generate();
})();
