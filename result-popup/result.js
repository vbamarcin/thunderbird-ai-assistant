"use strict";

function buildRewritePrompt(style, selectedText, fullBody, subject, lang = "pl") {
  const langNote = lang === "pl" ? "Zachowaj oryginalny język tekstu." : "Preserve the original language.";
  return {
    systemPrompt: `You are an email editing assistant.\nRewrite ONLY the fragment in this style: "${style.name}".\nStyle: ${style.prompt}\n${langNote}\nReturn ONLY the rewritten fragment, no comments.`,
    userMessage: `Full email (context):\nSubject: ${subject || ""}\n---\n${fullBody}\n---\n\nRewrite this fragment:\n${selectedText}`
  };
}

function buildRefinePrompt(original, aiResult, comment, lang = "pl") {
  return {
    systemPrompt: lang === "pl"
      ? "Jesteś asystentem do redagowania emaili. Popraw zaproponowany tekst zgodnie z komentarzem. Zwróć TYLKO poprawiony tekst."
      : "Improve the proposed text according to the comment. Return ONLY the improved text.",
    userMessage: `Original:\n${original}\n\nAI proposal:\n${aiResult}\n\nComment:\n${comment}`
  };
}

const lang = (() => {
  try { return messenger.i18n.getUILanguage().startsWith("pl") ? "pl" : "en"; } catch { return "pl"; }
})();
const t = (pl, en) => lang === "pl" ? pl : en;

function showError(msg) {
  document.getElementById("loading").style.display = "none";
  document.getElementById("result").style.display  = "none";
  const el = document.getElementById("error");
  el.textContent = `Błąd: ${msg}`;
  el.style.display = "block";
}

// i18n
document.getElementById("lbl-original").textContent  = t("Oryginał", "Original");
document.getElementById("lbl-proposal").textContent  = t("Propozycja AI (możesz edytować)", "AI Proposal (editable)");
document.getElementById("lbl-accept").textContent    = t("Przyjmij", "Accept");
document.getElementById("lbl-retry").textContent     = t("Ponów", "Retry");
document.getElementById("lbl-refine").textContent    = t("Popraw...", "Refine...");
document.getElementById("lbl-reject").textContent    = t("Anuluj", "Cancel");
document.getElementById("lbl-refine-hint").textContent = t("Co chcesz zmienić?", "What to change?");
document.getElementById("lbl-refine-send").textContent = t("Popraw", "Refine");
document.getElementById("loading-text").textContent  = t("Generuję...", "Generating...");

(async () => {
  const { _pending, styles, activeProvider, providers } = await messenger.storage.local.get({
    _pending: null, styles: [], activeProvider: "openai", providers: {}
  });

  if (!_pending || _pending.mode !== "rewrite") { showError(t("Brak danych zadania.", "No task data.")); return; }

  const style = styles.find(s => s.id === _pending.styleId);
  if (!style) { showError(t("Nie znaleziono stylu.", "Style not found.")); return; }

  document.getElementById("style-badge").textContent = style.name;
  document.getElementById("original").textContent    = _pending.context.selectedText;

  const cfg        = (providers || {})[activeProvider] || {};
  const rewrittenEl = document.getElementById("rewritten");
  let   lastResult  = "";

  // ── STREAMING RUN ───────────────────────────────────────────────────────────

  async function runStream(systemPrompt, userMessage) {
    document.getElementById("loading").style.display = "block";
    document.getElementById("result").style.display  = "none";
    document.getElementById("btn-accept").disabled   = true;
    rewrittenEl.textContent = "";
    lastResult = "";

    const port = messenger.runtime.connect({ name: "ai-stream" });

    await new Promise((resolve, reject) => {
      port.onMessage.addListener(msg => {
        if (msg.type === "CHUNK") {
          if (rewrittenEl.textContent === "") {
            document.getElementById("loading").style.display = "none";
            document.getElementById("result").style.display  = "block";
          }
          lastResult += msg.text;
          rewrittenEl.textContent = lastResult;
          rewrittenEl.scrollTop = rewrittenEl.scrollHeight;
        }
        if (msg.type === "DONE") {
          if (msg.usage) {
            const u = msg.usage;
            const bar = document.getElementById("usage-bar");
            bar.textContent = `${u.inp}↑ ${u.out}↓ tokenów${u.cost ? ` · ${u.cost}` : ""}`;
            bar.style.display = "block";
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
        historyEntry: {
          mode: "rewrite",
          style: style.name,
          original: _pending.context.selectedText,
          provider: activeProvider
        }
      });
    });

    document.getElementById("loading").style.display = "none";
    document.getElementById("result").style.display  = "block";
    document.getElementById("btn-accept").disabled   = false;
    rewrittenEl.focus();
  }

  // ── INITIAL RUN ─────────────────────────────────────────────────────────────

  const { systemPrompt, userMessage } = buildRewritePrompt(
    style, _pending.context.selectedText, _pending.context.fullBody, _pending.context.subject, lang
  );

  try { await runStream(systemPrompt, userMessage); }
  catch (err) { showError(err.message); }

  // ── ACCEPT ──────────────────────────────────────────────────────────────────

  document.getElementById("btn-accept").addEventListener("click", async () => {
    const text = rewrittenEl.textContent;
    try {
      await messenger.runtime.sendMessage({ type: "APPLY_RESULT", tabId: _pending.tabId, mode: "rewrite", text });
      window.close();
    } catch (err) {
      showError(err.message);
    }
  });

  // ── RETRY ───────────────────────────────────────────────────────────────────

  document.getElementById("btn-retry").addEventListener("click", async () => {
    const { systemPrompt: sp, userMessage: um } = buildRewritePrompt(
      style, _pending.context.selectedText, _pending.context.fullBody, _pending.context.subject, lang
    );
    try { await runStream(sp, um); } catch (err) { showError(err.message); }
  });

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
    const { systemPrompt: sp, userMessage: um } = buildRefinePrompt(
      _pending.context.selectedText, lastResult, comment, lang
    );
    try { await runStream(sp, um); } catch (err) { showError(err.message); }
  });

  document.getElementById("btn-reject").addEventListener("click", () => window.close());
})();
