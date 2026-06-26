"use strict";

const lang = messenger.i18n.getUILanguage().startsWith("pl") ? "pl" : "en";
const t = (pl, en) => lang === "pl" ? pl : en;

function showError(msg) {
  const el = document.getElementById("error");
  el.textContent = msg;
  el.style.display = "block";
}

async function getComposeTabId() {
  const tabs = await messenger.tabs.query({ type: "messageCompose" });
  return tabs.length > 0 ? tabs[0].id : null;
}

(async () => {
  // i18n labels
  document.getElementById("lbl-rewrite").textContent = t("Przepisz zaznaczony tekst", "Rewrite selected text");
  document.getElementById("btn-write").textContent   = t("✨ Napisz za mnie...", "✨ Write for me...");
  document.getElementById("btn-translate").textContent = t("🌐 Tłumacz email...", "🌐 Translate email...");
  document.getElementById("btn-settings").textContent  = t("⚙ Ustawienia", "⚙ Settings");

  const { styles } = await messenger.storage.local.get({ styles: [] });
  const list = document.getElementById("styles-list");

  if (styles.length === 0) {
    const p = document.createElement("p");
    p.style.cssText = "padding:8px 12px;color:#888;font-size:12px;";
    p.textContent = t("Brak stylów — dodaj w Ustawieniach.", "No styles — add them in Settings.");
    list.appendChild(p);
  } else {
    styles.forEach(style => {
      const btn = document.createElement("button");
      btn.textContent = `✏ ${style.name}`;
      btn.addEventListener("click", async () => {
        const tabId = await getComposeTabId();
        if (!tabId) { showError(t("Otwórz okno nowej wiadomości.", "Open a compose window first.")); return; }

        let context;
        try { context = await messenger.tabs.sendMessage(tabId, { type: "GET_CONTEXT" }); }
        catch (e) { showError(t("Błąd komunikacji z oknem compose.", "Compose window communication error.")); return; }

        if (!context?.hasSelection) { showError(t("Zaznacz fragment tekstu do przepisania.", "Select text to rewrite.")); return; }

        await messenger.storage.local.set({
          _pending: { mode: "rewrite", styleId: style.id, context, tabId, lang }
        });
        await messenger.windows.create({ url: "../result-popup/result.html", type: "popup", width: 720, height: 680 });
        window.close();
      });
      list.appendChild(btn);
    });
  }

  document.getElementById("btn-write").addEventListener("click", async () => {
    const tabId = await getComposeTabId();
    if (!tabId) { showError(t("Otwórz okno nowej wiadomości.", "Open a compose window first.")); return; }
    await messenger.storage.local.set({ _pending: { mode: "write", tabId, lang } });
    await messenger.windows.create({ url: "../write-popup/write.html", type: "popup", width: 640, height: 640 });
    window.close();
  });

  document.getElementById("btn-translate").addEventListener("click", async () => {
    const tabId = await getComposeTabId();
    if (!tabId) { showError(t("Otwórz okno nowej wiadomości.", "Open a compose window first.")); return; }
    let context;
    try { context = await messenger.tabs.sendMessage(tabId, { type: "GET_CONTEXT" }); }
    catch (e) { showError(t("Błąd komunikacji.", "Communication error.")); return; }

    const text = context?.selectedText || context?.fullBody || "";
    if (!text.trim()) { showError(t("Brak tekstu do przetłumaczenia.", "No text to translate.")); return; }

    await messenger.storage.local.set({ _pending: { mode: "translate", text, tabId, lang } });
    await messenger.windows.create({ url: "../translate-popup/translate.html", type: "popup", width: 540, height: 400 });
    window.close();
  });

  document.getElementById("btn-subject").addEventListener("click", async () => {
    const tabId = await getComposeTabId();
    if (!tabId) { showError(t("Otwórz okno nowej wiadomości.", "Open a compose window first.")); return; }
    let context;
    try { context = await messenger.tabs.sendMessage(tabId, { type: "GET_CONTEXT" }); }
    catch (e) { showError(t("Błąd komunikacji.", "Communication error.")); return; }
    await messenger.storage.local.set({ _pending: { mode: "subject", tabId, body: context?.fullBody || "", subject: context?.subject || "" } });
    await messenger.windows.create({ url: "../subject-popup/subject.html", type: "popup", width: 520, height: 380 });
    window.close();
  });

  document.getElementById("btn-settings").addEventListener("click", () => {
    messenger.runtime.openOptionsPage();
    window.close();
  });
})();
