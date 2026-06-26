# AI Email Assistant for Thunderbird

> 🇵🇱 [Polski](#polski) | 🇬🇧 [English](#english)

---

## English

A Thunderbird extension that integrates AI directly into the email compose window. Rewrite selected text in different styles, generate complete emails from a description, translate emails, and more — all powered by your choice of AI provider.

### Features

- ✏️ **Rewrite** — Select any text and rewrite it in a chosen style (formal, casual, IT jargon, humorous)
- ✨ **Write for me** — Describe what the email should say; AI writes the full draft
- 🌐 **Translate** — Translate email content to PL/EN/DE/FR/ES/UK/RU
- 💬 **Refine** — After generation, add a comment to iteratively improve the result
- ⚡ **Streaming** — Text appears live, character by character
- 📋 **History** — Last 50 operations stored locally (Settings → History tab)
- 🔒 **Encrypted API keys** — AES-256-GCM encryption (Settings → Advanced)
- 🔄 **Style sync** — Sync writing styles across devices via Thunderbird Sync
- 🧵 **Thread context** — Automatically detects quoted reply text for better AI context
- 🌍 **PL/EN UI** — Interface and prompts adapt to Thunderbird's language setting

### Supported AI Providers

| Provider | Type | Free tier |
|----------|------|-----------|
| [OpenAI (GPT)](https://platform.openai.com) | Cloud | ❌ Pay-as-you-go |
| [Anthropic (Claude)](https://console.anthropic.com) | Cloud | ❌ Pay-as-you-go |
| [Google Gemini](https://aistudio.google.com/app/apikey) | Cloud | ✅ Free tier |
| [xAI (Grok)](https://console.x.ai) | Cloud | Limited free |
| [Groq](https://console.groq.com/keys) | Cloud | ✅ Free tier |
| [OpenRouter](https://openrouter.ai/keys) | Aggregator | Varies |
| [Ollama](https://ollama.com) | Local | ✅ Fully free |

### Installation

1. Download the latest `.xpi` file from [Releases](../../releases)
2. In Thunderbird: **Tools → Add-ons and Themes → ⚙ gear icon → Install Add-on From File**
3. Select the downloaded `.xpi` file
4. Restart Thunderbird
5. Open a new compose window — the **AI** button will appear in the toolbar
6. Go to **AI → Settings** to enter your API key

> ⚠️ After installation, always open a **new** compose window (existing ones won't have the AI button).

### Usage

#### Rewrite selected text
1. Write your email, select a fragment
2. Click the **AI** toolbar button
3. Choose a style → AI rewrites the selection live
4. Edit if needed → click **Accept**

#### Write from scratch
1. Open a new compose window
2. Click **AI → ✨ Write for me...**
3. Describe what the email should contain
4. Choose a style → click **Generate**
5. Click **✓ Insert in email**

#### Translate
1. Click **AI → 🌐 Translate email...**
2. Choose target language
3. Click **Translate** → click **✓ Insert in email**

### Development

```bash
git clone https://github.com/mkraszew/thunderbird-ai-assistant
cd thunderbird-ai-assistant

# Load in Thunderbird (dev mode, no XPI needed):
# Tools → Add-ons → Debug Add-ons → Load Temporary Add-on → select manifest.json

# Build .xpi:
python pack.sh
```

### File Structure

```
├── manifest.json          # WebExtension manifest (v2)
├── ai-client.js           # AI provider abstraction + streaming generators
├── background.js          # Main logic, history, crypto, port streaming
├── compose-script.js      # Injected into compose windows
├── popup/                 # Main toolbar popup (style list + actions)
├── result-popup/          # Rewrite result with streaming + Refine button
├── write-popup/           # "Write for me" with streaming + Refine button
├── translate-popup/       # Translation popup
├── options/               # Settings page (providers, styles, history, advanced)
├── icons/                 # Extension icons
└── _locales/              # i18n: pl, en
```

### License

MIT — free for personal and commercial use. See [LICENSE](LICENSE).

---

## Polski

Rozszerzenie do Thunderbirda integrujące AI bezpośrednio w oknie tworzenia wiadomości. Przepisuj zaznaczony tekst w różnych stylach, generuj gotowe emaile z opisu, tłumacz wiadomości i wiele więcej — wszystko przy użyciu wybranego dostawcy AI.

### Funkcje

- ✏️ **Przepisz** — Zaznacz dowolny fragment i przepisz go w wybranym stylu (oficjalny, na luzie, język IT, z humorem)
- ✨ **Napisz za mnie** — Opisz co ma zawierać email; AI pisze pełną wersję roboczą
- 🌐 **Tłumacz** — Przetłumacz email na PL/EN/DE/FR/ES/UK/RU
- 💬 **Popraw** — Po wygenerowaniu dodaj komentarz, aby iteracyjnie ulepszyć wynik
- ⚡ **Streaming** — Tekst pojawia się na żywo, znak po znaku
- 📋 **Historia** — Ostatnie 50 operacji (Ustawienia → zakładka Historia)
- 🔒 **Szyfrowanie kluczy API** — AES-256-GCM (Ustawienia → Zaawansowane)
- 🔄 **Synchronizacja stylów** — Synchronizacja stylów przez Thunderbird Sync
- 🧵 **Kontekst wątku** — Automatyczne wykrywanie cytowanego tekstu odpowiedzi
- 🌍 **UI PL/EN** — Interfejs i prompty dostosowują się do języka Thunderbirda

### Obsługiwani dostawcy AI

| Dostawca | Typ | Bezpłatny tier |
|----------|-----|----------------|
| [OpenAI (GPT)](https://platform.openai.com) | Chmura | ❌ Pay-as-you-go |
| [Anthropic (Claude)](https://console.anthropic.com) | Chmura | ❌ Pay-as-you-go |
| [Google Gemini](https://aistudio.google.com/app/apikey) | Chmura | ✅ Bezpłatny |
| [xAI (Grok)](https://console.x.ai) | Chmura | Ograniczony bezpłatny |
| [Groq](https://console.groq.com/keys) | Chmura | ✅ Bezpłatny |
| [OpenRouter](https://openrouter.ai/keys) | Agregator | Zależy od modelu |
| [Ollama](https://ollama.com) | Lokalny | ✅ W pełni bezpłatny |

### Instalacja

1. Pobierz najnowszy plik `.xpi` z sekcji [Releases](../../releases)
2. W Thunderbirdzie: **Narzędzia → Dodatki i motywy → ⚙ koło zębate → Zainstaluj dodatek z pliku**
3. Wskaż pobrany plik `.xpi`
4. Zrestartuj Thunderbirda
5. Otwórz nowe okno tworzenia wiadomości — przycisk **AI** pojawi się na pasku narzędzi
6. Wejdź w **AI → Ustawienia** i wprowadź klucz API

### Licencja

MIT — bezpłatne do użytku osobistego i komercyjnego.
