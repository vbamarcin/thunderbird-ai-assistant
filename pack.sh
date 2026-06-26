#!/usr/bin/env python3
"""Buduje .xpi z poprawnymi ścieżkami (forward slash). Użycie: python pack.sh"""
import zipfile, os, json, sys

base = os.path.dirname(os.path.abspath(__file__))
version = json.load(open(os.path.join(base, "manifest.json")))["version"]
out = os.path.join(base, f"ai-email-assistant-{version}.xpi")

include = [
    "manifest.json", "background.js", "ai-client.js", "compose-script.js",
    "icons/icon-16.png", "icons/icon-32.png", "icons/icon-48.png", "icons/icon-64.png",
    "result-popup/result.html", "result-popup/result.js",
    "write-popup/write.html",   "write-popup/write.js",
    "options/options.html",     "options/options.js", "options/options.css",
]

if os.path.exists(out):
    os.remove(out)

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for rel in include:
        z.write(os.path.join(base, rel.replace("/", os.sep)), rel)
        print(f"  {rel}")

print(f"\nSpakowano: {out}")
print("\nInstalacja: Thunderbird → Narzędzia → Dodatki → koło zębate → Zainstaluj z pliku")
