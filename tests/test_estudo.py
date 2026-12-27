import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "pipeline"))
import estudo  # noqa: E402


def test_mediana_ponderada():
    assert estudo.mediana_ponderada(np.array([1.0, 2.0, 3.0]), np.array([1.0, 1.0, 1.0])) == 2.0
    # O peso grande puxa a mediana.
    assert estudo.mediana_ponderada(np.array([1.0, 2.0, 3.0]), np.array([1.0, 1.0, 10.0])) == 3.0
    assert np.isnan(estudo.mediana_ponderada(np.array([]), np.array([])))


def test_variancia_total_um_estrato():
    # Um estrato com duas UPAs de totais 2 e 4: n/(n-1) * soma dos desvios² = 2 * (1 + 1) = 4.
    df = pd.DataFrame({"estrato": ["A"] * 3, "upa": ["u1", "u2", "u2"], "peso": [2.0, 2.0, 2.0]})
    assert estudo.variancia_total(df, np.array([1.0, 1.0, 1.0])) == pytest.approx(4.0)


def test_variancia_total_estrato_com_uma_upa_nao_contribui():
    df = pd.DataFrame({"estrato": ["A", "B", "B"], "upa": ["u1", "u2", "u3"], "peso": [5.0, 1.0, 3.0]})
    assert estudo.variancia_total(df, np.ones(3)) == pytest.approx(2 * 2.0)


def test_informalidade_conceito_ibge():
    df = pd.DataFrame(
        {
            "posicao": ["1", "2", "4", "6", "7", "8", "9", "9", "10"],
            "cnpj": [None, None, None, None, None, "1", "1", "2", None],
        }
    )
    # setor público sem carteira (6) não é informal; conta própria só é informal sem CNPJ.
    assert estudo.informal(df).tolist() == [False, True, True, False, False, False, False, True, True]


def test_ponte_cod_isco():
    oit = pd.DataFrame({"isco": ["2512", "2511", "5412", "5411"]})
    cod = pd.DataFrame({"cod": ["2512", "2519", "0412", "0110", "9999"]})
    p = estudo.ponte_cod_isco(cod, oit).set_index("cod")
    assert p.loc["2512"].tolist() == ["2512", "direto"]
    assert p.loc["2519"].tolist() == ["251", "subgrupo"]
    assert p.loc["0412"].tolist() == ["5412", "ajuste"]
    assert p.loc["0110", "ligacao"] == "sem nota"
    assert p.loc["9999", "ligacao"] == "sem nota"


INTER = RAIZ / "dados" / "intermediarios"


@pytest.mark.parametrize("trimestre", ["2026t2", "2022t3"])
def test_confere_com_sidra(trimestre):
    if not (INTER / f"pnad_{trimestre}.parquet").exists():
        pytest.skip("microdados não processados")
    ref = json.loads((RAIZ / "dados" / "referencia" / "sidra.json").read_text("utf-8"))[trimestre]
    df = pd.read_parquet(INTER / f"pnad_{trimestre}.parquet")
    df["posicao"] = df["posicao"].str.strip().str.lstrip("0")
    assert df["peso"].sum() / 1e3 == pytest.approx(ref["ocupados_mil"], abs=1)
    taxa = 100 * np.average(estudo.informal(df), weights=df["peso"])
    assert taxa == pytest.approx(ref["taxa_informalidade_pct"], abs=0.05)


FINAL = RAIZ / "dados" / "final" / "profissoes.csv"


@pytest.mark.skipif(not FINAL.exists(), reason="estudo não gerado")
def test_saida_final_coerente():
    t = pd.read_csv(FINAL, dtype={"cod": str})
    pub = t[t["publicavel"]]
    assert (pub[["amostra", "amostra_2022"]].max(axis=1) >= estudo.N_MINIMO).all()
    assert (t["amostra_pequena"] == (t["publicavel"] & (t["amostra"] < estudo.N_MINIMO))).all()
    assert (t["publicavel"] == estudo.publicaveis(t)).all()
    assert pub["oit_media"].between(0, 1).all()
    assert pub["cod"].is_unique
    assert pub["rotulo"].dropna().is_unique
    assert (pub["variacao_ic95_min"] <= pub["variacao"]).all() and (pub["variacao"] <= pub["variacao_ic95_max"]).all()
    # Cobertura: as ocupações publicadas somam a maior parte dos ocupados.
    assert pub["trabalhadores"].sum() / t["trabalhadores"].sum() > 0.9


def test_publica_quem_encolheu_abaixo_do_minimo():
    """Caso real: caixas de banco (4211) foram de 126 para 95 entrevistas e sumiam do mapa."""
    t = pd.DataFrame({
        "cod": ["encolheu", "cresceu", "pequena", "nova", "sem_nota", "0000"],
        "amostra_2022": [126.0, 74.0, 99.0, np.nan, 500.0, 500.0],
        "amostra": [95, 140, 99, 120, 500, 500],
        "oit_media": [0.6, 0.6, 0.6, 0.6, np.nan, 0.6],
    })
    assert estudo.publicaveis(t).tolist() == [True, True, False, True, False, False]


@pytest.mark.skipif(not FINAL.exists(), reason="estudo não gerado")
def test_quem_encolheu_esta_no_site_e_marcado():
    site = {p["cod"]: p for p in json.loads((RAIZ / "site" / "dados" / "profissoes.json").read_text("utf-8"))}
    poucos = {p["cod"] for p in json.loads((RAIZ / "site" / "dados" / "poucos.json").read_text("utf-8"))}
    assert site["4211"]["estado"] == "encolheu" and site["4211"]["pequena"]
    assert not site["2512"]["pequena"]
    assert not poucos & set(site)
    pub = pd.read_csv(FINAL, dtype={"cod": str}).query("publicavel")
    assert set(site) == set(pub["cod"])
    assert {c for c, p in site.items() if p["pequena"]} == set(pub.loc[pub["amostra_pequena"], "cod"])


def test_erro_da_faixa_soma_a_faixa_inteira_por_upa():
    """Duas ocupações da mesma faixa que se compensam na mesma UPA não geram erro; somar as variâncias geraria."""
    df = pd.DataFrame({"estrato": ["A"] * 4, "upa": ["u1", "u1", "u2", "u2"], "peso": [3.0, 1.0, 1.0, 3.0],
                       "cod": ["1", "2", "1", "2"]})
    faixas = estudo.faixa_exposicao(pd.Series({"1": 0.6, "2": 0.7}))
    ep = estudo.ep_por_faixa(df, faixas)
    assert ep["muito alta (≥0,50)"] == pytest.approx(0)
    assert estudo.ep_por_faixa(df.assign(cod=["1", "9", "1", "9"]), faixas)["muito alta (≥0,50)"] == pytest.approx(2.0)


def test_intervalo_da_variacao():
    v, lo, hi = estudo.ic95_variacao(110.0, 0.0, 100.0, 0.0)
    assert (v, lo, hi) == pytest.approx((0.1, 0.1, 0.1))
    v, lo, hi = estudo.ic95_variacao(100.0, 10.0, 100.0, 0.0)
    assert (lo, hi) == pytest.approx((np.exp(-0.196) - 1, np.exp(0.196) - 1))


def test_faixa_exposicao_limites_caem_na_faixa_de_cima():
    # Mesmo critério da ficha do site (expo >= 0,5 é "muito alta", >= 0,4 "alta", >= 0,25 "média").
    notas = pd.Series([0.0, 0.2499, 0.25, 0.3999, 0.40, 0.4999, 0.50, 1.0])
    assert estudo.faixa_exposicao(notas).tolist() == [
        "baixa (<0,25)", "baixa (<0,25)",
        "média (0,25-0,40)", "média (0,25-0,40)",
        "alta (0,40-0,50)", "alta (0,40-0,50)",
        "muito alta (≥0,50)", "muito alta (≥0,50)",
    ]


@pytest.mark.skipif(not FINAL.exists(), reason="estudo não gerado")
def test_totais_por_faixa_batem_com_as_profissoes():
    """O resumo (e a cópia do site) tem de sair da mesma regra de faixa que está no código."""
    p = pd.read_csv(FINAL, dtype={"cod": str})
    esperado = estudo.totais_por_faixa(p)
    for pasta in (FINAL.parent, RAIZ / "site" / "dados"):
        faixas = json.loads((pasta / "resumo.json").read_text(encoding="utf-8"))["por_faixa"]
        assert [f["faixa"] for f in faixas] == list(esperado.index)
        assert [f["ocupacoes"] for f in faixas] == esperado["ocupacoes"].tolist()
        assert [f["trabalhadores"] for f in faixas] == pytest.approx(esperado["trabalhadores"].tolist())
        assert [f["variacao"] for f in faixas] == pytest.approx(esperado["variacao"].tolist())
        assert all(f["variacao_ic95_min"] <= f["variacao"] <= f["variacao_ic95_max"] for f in faixas)


def test_total_da_faixa_inclui_ocupacao_abaixo_do_corte():
    """Quem encolheu e saiu da amostra mínima conta no total; senão a faixa parece crescer."""
    t = pd.DataFrame({"cod": ["1", "2"], "oit_media": [0.6, 0.6], "publicavel": [True, False],
                      "trabalhadores": [110.0, 40.0], "trabalhadores_2022": [100.0, 100.0],
                      "renda_mediana": [1.0, 1.0], "pct_superior": [0.1, 0.1]})
    f = estudo.totais_por_faixa(t).iloc[0]
    assert f["ocupacoes"] == 1
    assert f["variacao"] == pytest.approx(-0.25)


def test_recorte_dos_jovens_usa_so_a_idade_e_os_codigos_pedidos():
    import jovens

    def base(n: int) -> pd.DataFrame:
        linhas = [("1", str(i), 10.0, "4222", 25) for i in range(n)]
        linhas += [("1", "a", 10.0, "4222", 40), ("1", "b", 10.0, "9111", 25)]  # fora: idade e profissão
        return pd.DataFrame(linhas, columns=["estrato", "upa", "peso", "cod", "idade"])

    r = jovens.variacao(base(10), base(8), ["4222"])
    assert (r["amostra_2022"], r["amostra"]) == (10, 8)
    assert r["variacao"] == pytest.approx(-0.2)
    assert r["min"] < r["variacao"] < r["max"]
