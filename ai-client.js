"use strict";

const AI_PROVIDERS = {
  openai:     { type: "openai-compat", baseUrl: "https://api.openai.com/v1" },
  grok:       { type: "openai-compat", baseUrl: "https://api.x.ai/v1" },
  groq:       { type: "openai-compat", baseUrl: "https://api.groq.com/openai/v1" },
  openrouter: { type: "openai-compat", baseUrl: "https://openrouter.ai/api/v1" },
  ollama:     { type: "openai-compat", baseUrl: "http://localhost:11434/v1", noAuth: true },
  anthropic:  { type: "anthropic",     baseUrl: "https://api.anthropic.com/v1" },
  gemini:     { type: "gemini",        baseUrl: "https://generativelanguage.googleapis.com/v1beta" }
};

// ── NON-STREAMING (single response) ──────────────────────────────────────────

async function callAI({ providerId, apiKey, model, systemPrompt, userMessage }) {
  const provider = AI_PROVIDERS[providerId];
  if (!provider) throw new Error(`Nieznany provider: ${providerId}`);
  switch (provider.type) {
    case "openai-compat": return _callOpenAICompat({ provider, apiKey, model, systemPrompt, userMessage });
    case "anthropic":     return _callAnthropic({ provider, apiKey, model, systemPrompt, userMessage });
    case "gemini":        return _callGemini({ provider, apiKey, model, systemPrompt, userMessage });
    default: throw new Error(`Nieznany typ: ${provider.type}`);
  }
}

async function _callOpenAICompat({ provider, apiKey, model, systemPrompt, userMessage }) {
  const headers = { "Content-Type": "application/json" };
  if (!provider.noAuth) {
    if (!apiKey) throw new Error("Brak klucza API. Skonfiguruj go w Ustawieniach.");
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST", headers,
    body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }], max_tokens: 2048, temperature: 0.7 })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }
  const data = await response.json();
  return data.choices[0].message.content.trim();
}

async function _callAnthropic({ provider, apiKey, model, systemPrompt, userMessage }) {
  if (!apiKey) throw new Error("Brak klucza API Anthropic.");
  const response = await fetch(`${provider.baseUrl}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 2048, system: systemPrompt, messages: [{ role: "user", content: userMessage }] })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }
  const data = await response.json();
  return data.content[0].text.trim();
}

async function _callGemini({ provider, apiKey, model, systemPrompt, userMessage }) {
  if (!apiKey) throw new Error("Brak klucza API Google.");
  const response = await fetch(`${provider.baseUrl}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: userMessage }] }], systemInstruction: { parts: [{ text: systemPrompt }] }, generationConfig: { maxOutputTokens: 2048, temperature: 0.7 } })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }
  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}

// ── STREAMING ─────────────────────────────────────────────────────────────────

async function* callAIStream({ providerId, apiKey, model, systemPrompt, userMessage }) {
  const provider = AI_PROVIDERS[providerId];
  if (!provider) throw new Error(`Nieznany provider: ${providerId}`);
  switch (provider.type) {
    case "openai-compat": yield* _streamOpenAICompat({ provider, apiKey, model, systemPrompt, userMessage }); break;
    case "anthropic":     yield* _streamAnthropic({ provider, apiKey, model, systemPrompt, userMessage }); break;
    case "gemini":        yield* _streamGemini({ provider, apiKey, model, systemPrompt, userMessage }); break;
  }
}

async function* _streamOpenAICompat({ provider, apiKey, model, systemPrompt, userMessage }) {
  const headers = { "Content-Type": "application/json" };
  if (!provider.noAuth) {
    if (!apiKey) throw new Error("Brak klucza API.");
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST", headers,
    body: JSON.stringify({ model, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }], max_tokens: 2048, temperature: 0.7, stream: true })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      const trimmed = line.replace(/^data:\s*/, "");
      if (!trimmed || trimmed === "[DONE]") continue;
      try { const chunk = JSON.parse(trimmed).choices[0]?.delta?.content; if (chunk) yield chunk; } catch {}
    }
  }
}

async function* _streamAnthropic({ provider, apiKey, model, systemPrompt, userMessage }) {
  if (!apiKey) throw new Error("Brak klucza API Anthropic.");
  const response = await fetch(`${provider.baseUrl}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 2048, system: systemPrompt, messages: [{ role: "user", content: userMessage }], stream: true })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      try { const json = JSON.parse(data); if (json.type === "content_block_delta") yield json.delta?.text || ""; } catch {}
    }
  }
}

async function* _streamGemini({ provider, apiKey, model, systemPrompt, userMessage }) {
  // Gemini streaming via SSE
  const response = await fetch(`${provider.baseUrl}/models/${model}:streamGenerateContent?alt=sse`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: userMessage }] }], systemInstruction: { parts: [{ text: systemPrompt }] }, generationConfig: { maxOutputTokens: 2048, temperature: 0.7 } })
  });
  if (!response.ok) { const err = await response.json().catch(() => ({})); throw new Error(err.error?.message || `Błąd HTTP ${response.status}`); }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      try { const json = JSON.parse(line.slice(5).trim()); const chunk = json.candidates?.[0]?.content?.parts?.[0]?.text; if (chunk) yield chunk; } catch {}
    }
  }
}

// ── PROMPT BUILDERS ───────────────────────────────────────────────────────────

function buildRewritePrompt(style, selectedText, fullBody, subject, lang = "pl") {
  const langNote = lang === "pl"
    ? "Zachowaj oryginalny język tekstu."
    : "Preserve the original language of the text.";
  return {
    systemPrompt: `You are an email editing assistant.\nRewrite ONLY the fragment provided by the user in this style: "${style.name}".\nStyle instructions: ${style.prompt}\n${langNote} Return ONLY the rewritten fragment, no comments, no preamble, no quotes.`,
    userMessage: `Full email (context only, do NOT rewrite):\nSubject: ${subject || "(no subject)"}\n---\n${fullBody}\n---\n\nFragment to rewrite:\n${selectedText}`
  };
}

function buildWritePrompt(style, description, subject, lang = "pl") {
  const langNote = lang === "pl"
    ? "Napisz email po polsku chyba że opis sugeruje inny język."
    : "Write the email in English unless the description suggests otherwise.";
  return {
    systemPrompt: `You are an email writing assistant.\nWrite an email in this style: "${style.name}".\nStyle instructions: ${style.prompt}\n${langNote}\nReturn ONLY the email body, no subject line, no "Subject:", no quotes, no meta-commentary.`,
    userMessage: `Subject: ${subject || "(no subject)"}\n\nDescription of what the email should contain:\n${description}`
  };
}

function buildRefinePrompt(originalText, aiResult, userComment, lang = "pl") {
  return {
    systemPrompt: lang === "pl"
      ? "Jesteś asystentem do redagowania emaili. Popraw zaproponowany tekst zgodnie z komentarzem użytkownika. Zwróć TYLKO poprawiony tekst, bez komentarzy."
      : "You are an email editing assistant. Improve the proposed text according to the user's comment. Return ONLY the improved text, no commentary.",
    userMessage: `Original text:\n${originalText}\n\nAI proposal:\n${aiResult}\n\nUser's comment:\n${userComment}`
  };
}

function buildTranslatePrompt(text, targetLang) {
  const langNames = { pl: "Polish", en: "English", de: "German", fr: "French", es: "Spanish", uk: "Ukrainian", ru: "Russian" };
  const target = langNames[targetLang] || targetLang;
  return {
    systemPrompt: `You are a professional translator. Translate the provided text to ${target}. Preserve formatting and tone. Return ONLY the translated text.`,
    userMessage: text
  };
}
