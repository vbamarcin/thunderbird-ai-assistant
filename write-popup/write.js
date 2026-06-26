"use strict";

function buildWritePrompt(style, description, subject, lang = "pl") {
  const langNote = lang === "pl"
    ? "Napisz email po polsku chyba że opis sugeruje inny język."
    : "Write the email in English unless the description suggests otherwise.";
  return {
    systemPrompt: `You are an email writing assistant.\nWrite an email in this style: "${style.name}".\nStyle: ${style.prompt}\n${langNote}\nReturn ONLY the email body, no subject line, no quotes.`,
    userMessage: `Subject: ${subject || ""}\n\nDescription:\n${description}`
  };
}

function buildRefinePrompt(original, aiResult, comment, lang = "pl") {
  return {
    systemPrompt: lang === "pl"
      ? "Jesteś asystentem do pisania emaili. Popraw email zgodnie z komentarzem. Zwróć TYLKO poprawiony email."
      : "Improve the email according to the comment. Return ONLY the improved email.",
    userMessage: `Original description:\n${original}\n\nAI draft:\n${aiResult}\n\nComment:\n${comment}`
  };
}

const lang = (() => {
  try { return messenger.i18n.getUILanguage().startsWith("pl") ? "pl" : "en"; } catch { return "pl"; }
})();
const t = (pl, en) => lang === "pl" ? pl : en;

(async () => {
  const descEl        = document.getElementById("description");
  const styleSelect   = document.getElementById("style-select");
  const resultSection = document.getElementById("result-section");
  const resultTextEl  = document.getElementById("result-text");
  const errorEl       = document.getElementById("error");
  const btnGenerate   = document.getElementById("btn-generate");

  // i18n
  document.getElementById("lbl-desc").textContent      = t("Co ma zawierać email?", "What should the email contain?");
  document.getElementById("lbl-style").textContent     = t("Styl", "Style");
  btnGenerate.textContent                               = t("Generuj ✨", "Generate ✨");
  document.getElementById("btn-accept").textContent    = t("✓ Wstaw w email", "✓ Insert in email");
  document.getElementById("btn-retry").textContent     = t("↺ Ponów", "↺ Retry");
  document.getElementById("btn-refine").textContent    = t("💬 Popraw...", "💬 Refine...");
  document.getElementById("btn-cancel").textContent    = t("✕ Anuluj", "✕ Cancel");
  document.getElementById("lbl-refine-hint").textContent = t("Co chcesz zmienić?", "What to change?");
  document.getElementById("lbl-refine-send").textContent = t("Popraw", "Refine");

  function showError(msg) { errorEl.style.display = "block"; errorEl.textContent = msg; }
  function hideError()    { errorEl.style.display = "none"; }

  const { styles, activeProvider, providers, _pending } = await messenger.storage.local.get({
    styles: [], activeProvider: "openai", providers: {}, _pending: null
  });

  if (!styles.length) { showError(t("Brak stylów — otwórz Ustawienia.", "No styles — open Settings.")); btnGenerate.disabled = true; }

  styles.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id; opt.textContent = s.name;
    styleSelect.appendChild(opt);
  });

  const cfg   = (providers || {})[activeProvider] || {};
  const tabId = _pending?.tabId;
  let   lastResult  = "";
  let   lastDescription = "";

  // ── STREAMING RUN ───────────────────────────────────────────────────────────

  async function runStream(systemPrompt, userMessage) {
    resultTextEl.textContent = "";
    lastResult = "";
    resultSection.style.display = "block";
    document.getElementById("btn-accept").disabled = true;
    btnGenerate.disabled = true;
    btnGenerate.textContent = t("Generuję...", "Generating...");

    const port = messenger.runtime.connect({ name: "ai-stream" });

    await new Promise((resolve, reject) => {
      port.onMessage.addListener(msg => {
        if (msg.type === "CHUNK") {
          lastResult += msg.text;
          resultTextEl.textContent = lastResult;
          resultTextEl.scrollTop = resultTextEl.scrollHeight;
        }
        if (msg.type === "DONE") {
          if (msg.usage) {
            const u = msg.usage;
            const bar = document.getElementById("usage-bar");
            if (bar) { bar.textContent = `${u.inp}↑ ${u.out}↓ tokenów${u.cost ? ` · ${u.cost}` : ""}`; bar.style.display = "block"; }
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
        historyEntry: { mode: "write", style: styleSelect.options[styleSelect.selectedIndex]?.text, description: lastDescription, provider: activeProvider }
      });
    });

    document.getElementById("btn-accept").disabled = false;
    btnGenerate.disabled  = false;
    btnGenerate.textContent = t("Generuj ✨", "Generate ✨");
    resultTextEl.focus();
  }

  // ── GENERATE ────────────────────────────────────────────────────────────────

  async function generate() {
    const description = descEl.value.trim();
    if (!description) { showError(t("Wpisz opis emaila.", "Enter email description.")); return; }
    const style = styles.find(s => s.id === styleSelect.value);
    if (!style) { showError(t("Wybierz styl.", "Select a style.")); return; }
    hideError();
    lastDescription = description;

    // Get subject from compose window if possible
    let subject = "";
    if (tabId) {
      try {
        const ctx = await messenger.tabs.sendMessage(tabId, { type: "GET_CONTEXT" });
        subject = ctx?.subject || "";
      } catch {}
    }

    const { systemPrompt, userMessage } = buildWritePrompt(style, description, subject, lang);
    try { await runStream(systemPrompt, userMessage); }
    catch (err) { showError(`${t("Błąd", "Error")}: ${err.message}`); }
  }

  btnGenerate.addEventListener("click", generate);
  descEl.addEventListener("keydown", e => { if (e.key === "Enter" && e.ctrlKey) generate(); });

  // ── ACCEPT ──────────────────────────────────────────────────────────────────

  document.getElementById("btn-accept").addEventListener("click", async () => {
    if (!tabId) { showError(t("Brak ID okna compose.", "No compose window ID.")); return; }
    try {
      await messenger.runtime.sendMessage({ type: "APPLY_RESULT", tabId, mode: "write", text: resultTextEl.textContent });
      window.close();
    } catch (err) { showError(err.message); }
  });

  // ── RETRY ───────────────────────────────────────────────────────────────────

  document.getElementById("btn-retry").addEventListener("click", generate);

  // ── REFINE ──────────────────────────────────────────────────────────────────

  document.getElementById("btn-refine").addEventListener("click", () => {
    const area = document.getElementById("refine-area");
    area.style.display = area.style.display === "none" ? "block" : "none";
    if (area.style.display === "block") document.getElementById("refine-input").focus();
  });

  document.getElementById("btn-refine-cancel").addEventListener("click", () => {
    document.getElementById("refine-area").style.display = "none";
  });

  document.getElementById("btn-refine-send").addEventListener("click", async () => {
    const comment = document.getElementById("refine-input").value.trim();
    if (!comment) return;
    document.getElementById("refine-area").style.display = "none";
    const { systemPrompt: sp, userMessage: um } = buildRefinePrompt(lastDescription, lastResult, comment, lang);
    try { await runStream(sp, um); } catch (err) { showError(err.message); }
  });

  document.getElementById("btn-cancel").addEventListener("click", () => window.close());
})();
