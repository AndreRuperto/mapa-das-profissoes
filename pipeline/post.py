"""Gera a imagem do post do LinkedIn (1080 × 1350) a partir de docs/post/post.html.

A página usa os mesmos tokens, ícones e dados do site (site/tokens.css, site/icones.js, site/dados/).
Uso: python pipeline/post.py  →  docs/post/mapa-das-profissoes-linkedin.png
"""
from __future__ import annotations

import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "docs" / "post" / "mapa-das-profissoes-linkedin.png"


class _Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D401 - sem log por requisição
        pass


def main() -> None:
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(_Silencioso, directory=str(RAIZ)))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{servidor.server_address[1]}/docs/post/post.html"
    avisos: list[str] = []
    try:
        with sync_playwright() as pw:
            try:
                nav = pw.chromium.launch()
            except Exception:
                nav = pw.chromium.launch(channel="chrome")
            pagina = nav.new_page(viewport={"width": 1080, "height": 1350}, device_scale_factor=1)
            pagina.on("console", lambda m: avisos.append(f"{m.type}: {m.text}") if m.type in ("warning", "error") else None)
            pagina.on("pageerror", lambda e: avisos.append(f"erro: {e}"))
            pagina.goto(url, wait_until="networkidle")
            pagina.wait_for_function("window.pronto === true", timeout=20000)
            medida = pagina.evaluate(
                "() => { const p = document.getElementById('post'); "
                "const fora = [...p.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); "
                "return r.width && (r.right > 1080.5 || r.bottom > 1350.5); }).map(e => e.className || e.tagName); "
                "return { w: p.scrollWidth, h: p.scrollHeight, fora }; }"
            )
            pagina.locator("#post").screenshot(path=str(SAIDA))
            nav.close()
    finally:
        servidor.shutdown()
    print(f"ok: {SAIDA.relative_to(RAIZ)} · conteúdo {medida['w']}×{medida['h']}")
    if medida["fora"]:
        print("passou da borda:", medida["fora"])
    for a in avisos:
        print(a)


if __name__ == "__main__":
    main()
