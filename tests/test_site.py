"""Testes do site no navegador (pulam sem o Playwright, que não está no requirements.txt)."""
import functools
import http.server
import threading
from pathlib import Path

import pytest

sync_api = pytest.importorskip("playwright.sync_api")

SITE = Path(__file__).resolve().parents[1] / "site"


@pytest.fixture(scope="module")
def endereco():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    manipulador = functools.partial(Silencioso, directory=str(SITE))
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), manipulador)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{servidor.server_port}/"
    servidor.shutdown()


@pytest.fixture(scope="module")
def pagina(endereco):
    with sync_api.sync_playwright() as pw:
        try:
            navegador = pw.chromium.launch()
        except Exception as erro:  # navegador não baixado
            pytest.skip(f"Chromium indisponível: {erro}")
        yield navegador.new_page()
        navegador.close()


def test_pular_para_o_conteudo_mantem_a_tela(pagina, endereco):
    pagina.goto(endereco + "#/metodo")
    pagina.wait_for_function("document.title.length > 0 && document.querySelector('#conteudo').children.length > 0")
    titulo = pagina.title()
    pagina.keyboard.press("Tab")
    assert pagina.evaluate("document.activeElement.className") == "pular"
    pagina.keyboard.press("Enter")
    pagina.wait_for_timeout(300)  # tempo para um eventual hashchange redesenhar a tela
    assert pagina.title() == titulo
    assert pagina.evaluate("location.hash") == "#/metodo"
    assert pagina.evaluate("document.activeElement.id") == "conteudo"
