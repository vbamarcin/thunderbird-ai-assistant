"use strict";

(async () => {
  // Zachowaj ostatnią selekcję — popup kradnie fokus i niszczy zaznaczenie
  let _savedSelection = "";
  let _savedRange     = null;

  document.addEventListener("selectionchange", () => {
    const sel = window.getSelection();
    const text = sel?.toString() ?? "";
    if (text.length > 0) {
      _savedSelection = text;
      _savedRange = (sel.rangeCount > 0) ? sel.getRangeAt(0).cloneRange() : null;
    }
  });

  function getSelectedText() {
    const live = window.getSelection()?.toString() ?? "";
    return live.length > 0 ? live : _savedSelection;
  }

  function getFullBodyText() {
    const editor =
      document.querySelector("div[contenteditable='true']") ||
      document.querySelector("body[contenteditable]") ||
      document.querySelector(".moz-text-plain") ||
      document.body;
    return editor ? (editor.innerText || editor.textContent || "") : "";
  }

  function getSubject() {
    const f =
      document.querySelector("#msgSubject") ||
      document.querySelector("input[id*='subject']") ||
      document.querySelector("input[name='subject']");
    return f ? f.value : "";
  }

  function getThreadContext() {
    const quoteSelectors = [
      ".moz-cite-prefix",
      "blockquote[type='cite']",
      ".moz-forward-container",
      "div.gmail_quote",
      "div[data-marker='__QUOTED_TEXT__']"
    ];
    for (const sel of quoteSelectors) {
      const el = document.querySelector(sel);
      if (el) {
        const text = el.innerText || el.textContent || "";
        if (text.trim().length > 10) return text.trim().slice(0, 1500);
      }
    }
    return "";
  }

  // Buduje DocumentFragment: \n -> <br>, zachowuje formatowanie
  function textToFragment(text) {
    const fragment = document.createDocumentFragment();
    const lines = text.split("\n");
    let lastNode = null;
    lines.forEach((line, i) => {
      if (line) {
        const node = document.createTextNode(line);
        fragment.appendChild(node);
        lastNode = node;
      }
      if (i < lines.length - 1) {
        const br = document.createElement("br");
        fragment.appendChild(br);
        lastNode = br;
      }
    });
    return { fragment, lastNode };
  }

  function replaceSelectedText(newText) {
    // Użyj zapisanego range jeśli bieżące zaznaczenie zostało utracone przez fokus
    const selection = window.getSelection();
    const hasLive = selection && selection.rangeCount > 0 && selection.toString().length > 0;
    const range = hasLive ? selection.getRangeAt(0) : _savedRange;
    if (!range) return false;
    range.deleteContents();
    const { fragment, lastNode } = textToFragment(newText);
    range.insertNode(fragment);
    if (lastNode) {
      range.setStartAfter(lastNode);
      range.setEndAfter(lastNode);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    return true;
  }

  function insertAtCursor(text) {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      const { fragment, lastNode } = textToFragment(text);
      range.insertNode(fragment);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.setEndAfter(lastNode);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } else {
      // Fallback: wstaw na końcu edytora jako HTML
      const editor =
        document.querySelector("div[contenteditable='true']") ||
        document.body;
      if (editor) {
        const html = text
          .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
          .replace(/\n/g, "<br>");
        editor.innerHTML += "<br>" + html;
      }
    }
  }

  messenger.runtime.onMessage.addListener((msg) => {
    if (msg.type === "GET_CONTEXT") {
      const selectedText = getSelectedText();
      return Promise.resolve({
        selectedText,
        fullBody:      getFullBodyText(),
        subject:       getSubject(),
        threadContext: getThreadContext(),
        hasSelection:  selectedText.length > 0
      });
    }
    if (msg.type === "REPLACE_SELECTION") {
      return Promise.resolve({ success: replaceSelectedText(msg.text) });
    }
    if (msg.type === "INSERT_AT_CURSOR") {
      insertAtCursor(msg.text);
      return Promise.resolve({ success: true });
    }

    if (msg.type === "SET_SUBJECT") {
      const f =
        document.querySelector("#msgSubject") ||
        document.querySelector("input[id*='subject']") ||
        document.querySelector("input[name='subject']");
      if (f) {
        f.value = msg.text;
        f.dispatchEvent(new Event("input",  { bubbles: true }));
        f.dispatchEvent(new Event("change", { bubbles: true }));
        return Promise.resolve({ success: true });
      }
      return Promise.resolve({ success: false });
    }
  });

  console.log("AI Email Assistant: compose-script zaladowany.");
})();
