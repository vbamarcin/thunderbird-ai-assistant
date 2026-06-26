# 🤖 AI Email Assistant for Thunderbird

> **Write smarter emails, faster — directly in Mozilla Thunderbird**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.4.0-blue.svg)](https://github.com/vbamarcin/thunderbird-ai-assistant/releases)
[![Thunderbird](https://img.shields.io/badge/Thunderbird-115%2B-orange.svg)](https://www.thunderbird.net)
[![Free](https://img.shields.io/badge/Free-100%25-brightgreen.svg)](#supported-ai-providers)

**AI Email Assistant** is a free, open-source Thunderbird extension that integrates AI directly into your email compose window. No subscriptions, no data collection — just bring your own API key and start writing better emails in seconds.

---

## ✨ Why Use AI Email Assistant?

- 📧 **Stop agonizing over wording** — select any text and rewrite it in seconds
- ⏱️ **Save hours every week** — generate complete professional emails from a short description
- 🌐 **Break language barriers** — translate emails to 7 languages instantly
- 💡 **Never blank on subject lines** — AI suggests 3 options based on your email content
- 🔒 **100% private** — your emails never leave your computer (except to your chosen AI provider)
- 💸 **Costs pennies** — GPT-4o-mini costs ~$0.0001 per email; Gemini and Groq are **free**

---

## 🚀 Features

| Feature | Description |
|---------|-------------|
| ✏️ **Rewrite** | Select text → choose a style → AI rewrites it live |
| ✨ **Write for me** | Describe what you need → full email generated instantly |
| 🌐 **Translate** | PL · EN · DE · FR · ES · UK · RU |
| 💡 **Subject generator** | AI suggests 3 subject lines — click to insert |
| 💬 **Refine** | Not happy? Add a comment and AI improves the result |
| ⚡ **Live streaming** | Text appears character by character (no waiting) |
| 🖱️ **Right-click menu** | All AI actions available via context menu |
| ⌨️ **Keyboard shortcut** | `Ctrl+Shift+Space` opens AI popup instantly |
| 🔢 **Token counter** | See cost estimate after every generation |
| 📋 **History** | Last 50 operations stored locally |
| 🔒 **Encrypted keys** | AES-256-GCM encryption for stored API keys |
| 🌍 **PL/EN UI** | Interface auto-adapts to Thunderbird's language |

### Built-in writing styles
- **Oficjalnie / Formal** — professional, polite, no slang
- **Język IT / Technical** — precise, uses English tech terms
- **Na luzie / Casual** — friendly, conversational
- **Z humorem / Humorous** — warm, adds a touch of personality
- ➕ **Add your own** — unlimited custom styles in Settings

---

## 🔌 Supported AI Providers

Use any of these — **Gemini Flash and Groq are completely free**:

| Provider | Free Tier | Best For |
|----------|-----------|----------|
| 🟢 [Google Gemini](https://aistudio.google.com/app/apikey) | ✅ **Free** | Daily use, fast |
| 🟢 [Groq](https://console.groq.com/keys) | ✅ **Free** | Ultra-fast responses |
| 🟡 [OpenAI (GPT-4o mini)](https://platform.openai.com) | ~$0.0001/email | Best quality |
| 🟡 [Anthropic (Claude)](https://console.anthropic.com) | ~$0.0002/email | Long emails |
| 🟡 [xAI (Grok)](https://console.x.ai) | Limited free | Fast |
| 🟡 [OpenRouter](https://openrouter.ai/keys) | Varies | Access to 100+ models |
| 🟢 [Ollama (local)](https://ollama.com) | ✅ **100% free** | Complete privacy |

> 💡 **New to AI APIs?** Start with **Google Gemini** — create a free API key in 2 minutes at [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey), no credit card required.

---

## 📥 Installation

### Quick Install (recommended)

1. [**⬇️ Download the latest .xpi**](https://github.com/vbamarcin/thunderbird-ai-assistant/releases/latest/download/ai-email-assistant-0.4.0.xpi)
2. Open Thunderbird → **Tools → Add-ons and Themes**
3. Click the **⚙ gear icon** → **Install Add-on From File...**
4. Select the downloaded `.xpi` file → click **Add**
5. **Restart Thunderbird**
6. Open a **new compose window** — the 🤖 AI button appears in the toolbar

> ⚠️ Always open a **new** compose window after installation. Old windows won't show the button.

### First-time Setup (2 minutes)

1. Click **🤖 AI** in the compose toolbar → **⚙ Settings**
2. Select your AI provider from the dropdown
3. Paste your API key
4. Click **Test** → you should see ✓ OK
5. Click **Save** — you're ready!

---

## 📖 How to Use

### Rewrite selected text
```
1. Write your email draft
2. Select the text you want to improve
3. Click the 🤖 AI button (or right-click → AI)
4. Choose a style (Formal / Casual / Technical / etc.)
5. Review the result → click ✓ Accept
```

### Write a complete email from scratch
```
1. Open New Message window
2. Click 🤖 AI → ✨ Write for me...
3. Type a short description: "sick day notification for tomorrow"
4. Choose a style → click Generate ✨
5. Click ✓ Insert in email
```

### Generate subject line suggestions
```
1. Write your email content
2. Click 🤖 AI → 💡 Suggest subject...
3. AI proposes 3 options
4. Click your favorite — it's inserted automatically
```

### Keyboard shortcut
Press `Ctrl+Shift+Space` in any compose window to open the AI menu instantly.

### Right-click anywhere in the email body
Context menu includes all AI actions — no need to click the toolbar button.

---

## 🔧 Development

```bash
# Clone
git clone https://github.com/vbamarcin/thunderbird-ai-assistant
cd thunderbird-ai-assistant

# Load in Thunderbird (no XPI needed for development):
# Tools → Add-ons → Debug Add-ons → Load Temporary Add-on → select manifest.json
# Changes take effect after clicking "Reload" — no reinstall needed

# Build .xpi for distribution:
python pack.sh
```

### Project structure
```
├── manifest.json          # WebExtension manifest v2
├── ai-client.js           # AI providers, streaming, token counting
├── background.js          # Core logic, history, encryption, context menu
├── compose-script.js      # Injected into compose windows
├── popup/                 # Main AI menu popup
├── result-popup/          # Rewrite result with streaming + Refine
├── write-popup/           # "Write for me" with streaming + Refine
├── translate-popup/       # Translation window
├── subject-popup/         # Subject line generator
├── options/               # Settings: providers, styles, history, advanced
├── icons/                 # 16/32/48/64px icons
└── _locales/pl, en/       # Internationalization
```

---

## 🤝 Contributing

Pull requests are welcome! Areas where contributions would be especially valuable:

- 📸 **Screenshots / GIFs** showing the extension in action
- 🌍 **Translations** — add your language to `_locales/`
- 🔌 **New AI providers** — add to `ai-client.js`
- 🐛 **Bug reports** — open an [issue](https://github.com/vbamarcin/thunderbird-ai-assistant/issues)
- 💡 **Feature ideas** — open a [discussion](https://github.com/vbamarcin/thunderbird-ai-assistant/discussions)

---

## 🔒 Privacy

- ✅ No telemetry, no analytics, no tracking
- ✅ Your emails are only sent to the AI provider you choose
- ✅ API keys stored locally (optionally encrypted with AES-256-GCM)
- ✅ History stored locally, never synced to external servers
- ✅ Open source — audit the code yourself

---

## 📄 License

**MIT License** — free for personal and commercial use. See [LICENSE](LICENSE).

---

## 🇵🇱 Polski opis

**AI Email Assistant** to darmowe, open-source rozszerzenie do Thunderbirda integrujące AI bezpośrednio w oknie tworzenia wiadomości.

**Główne funkcje:**
- ✏️ Przepisz zaznaczony fragment w wybranym stylu
- ✨ Napisz email od zera na podstawie krótkiego opisu
- 🌐 Tłumacz emaile (PL/EN/DE/FR/ES/UK/RU)
- 💡 Generator tematu wiadomości (3 propozycje AI)
- 💬 Popraw wynik z komentarzem
- ⚡ Streaming — tekst pojawia się na żywo
- 🖱️ Menu kontekstowe (prawy klik w treści)
- ⌨️ Skrót klawiszowy `Ctrl+Shift+Space`
- 🔢 Licznik tokenów i szacowany koszt
- 🔒 Szyfrowanie kluczy API (AES-256-GCM)

**Obsługiwani dostawcy AI:** OpenAI, Anthropic, Google Gemini, xAI Grok, Groq, OpenRouter, Ollama

**Google Gemini i Groq są całkowicie bezpłatne.** Ollama działa lokalnie — zero kosztów, zero danych w chmurze.

[⬇️ Pobierz najnowszą wersję](https://github.com/vbamarcin/thunderbird-ai-assistant/releases/latest)

---

<p align="center">
  <strong>⭐ If this saves you time, please star the repo — it helps others find it! ⭐</strong>
</p>
