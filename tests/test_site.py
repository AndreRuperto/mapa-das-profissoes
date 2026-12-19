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


def abrir_mapa(pagina, endereco):
    # Recarrega para zerar o estado do app (zoom, escolhida) deixado por outros testes.
    pagina.goto(endereco + "#/")
    pagina.reload()
    pagina.wait_for_selector("#area svg .bolha")
    pagina.locator("#area svg").scroll_into_view_if_needed()
    return pagina.locator("#area svg").bounding_box()


def test_soltar_fora_do_grafico_encerra_a_selecao(pagina, endereco):
    caixa = abrir_mapa(pagina, endereco)
    x, y = caixa["x"] + 200, caixa["y"] + 200
    pagina.mouse.move(x, y)
    pagina.mouse.down()
    pagina.mouse.move(x - 60, y + 60, steps=5)
    # sai do gráfico pela esquerda com o botão pressionado e solta lá fora
    pagina.mouse.move(caixa["x"] - 30, y + 60, steps=5)
    pagina.mouse.up()
    # volta ao gráfico sem botão pressionado
    pagina.mouse.move(x + 40, y + 40, steps=5)
    pagina.mouse.move(x + 80, y + 80, steps=5)
    assert pagina.evaluate("document.querySelector('#selecao').getAttribute('visibility')") == "hidden"


def test_clicar_na_bolha_ainda_escolhe_a_profissao(pagina, endereco):
    abrir_mapa(pagina, endereco)
    bolha = pagina.locator('#area .bolha[data-cod="4110"]')
    bolha.click(force=True)
    assert pagina.evaluate("document.querySelector('#escolha').value") == "4110"


def test_ficha_sem_dado_atualiza_o_titulo(pagina, endereco):
    pagina.goto(endereco + "#/metodo")
    pagina.wait_for_function("document.title.startsWith('Método')")
    pagina.goto(endereco + "#/p/9999")
    pagina.wait_for_selector(".vazio")
    assert pagina.title() == "Código não encontrado · Mapa das Profissões"
    pagina.goto(endereco + "#/p/0110")
    pagina.wait_for_function("document.querySelector('.vazio .t2').textContent.startsWith('Oficiais')")
    assert pagina.title() == "Oficiais das forças armadas · Mapa das Profissões"
