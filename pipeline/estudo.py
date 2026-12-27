"""Cruza exposição à IA (OIT e Anthropic) com o mercado de trabalho brasileiro (PNAD Contínua).

Uso: python pipeline/estudo.py   (depois de pipeline/pnad.py)
Saída: dados/final/profissoes.csv, dados/final/profissoes.json e dados/final/resumo.json

Unidade de análise: ocupação de 4 dígitos da COD (IBGE), que segue a ISCO-08 da OIT.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
BRUTOS = RAIZ / "dados" / "brutos"
INTER = RAIZ / "dados" / "intermediarios"
REF = RAIZ / "dados" / "referencia"
FINAL = RAIZ / "dados" / "final"

ATUAL, ANTES = "2026t2", "2022t3"  # 2022t3: último trimestre antes do ChatGPT (30/11/2022)
N_MINIMO = 100  # pessoas na amostra, em 2022 ou em 2026, para publicar a linha (ver `publicaveis`)

# Informalidade no conceito do IBGE (VD4009): empregado do setor privado sem carteira (2), doméstico
# sem carteira (4), familiar auxiliar (10) e empregador/conta própria (8, 9) sem CNPJ. O empregado do
# setor público sem carteira (6) NÃO conta como informal no IBGE.
SEM_CARTEIRA = {"2", "4", "10"}


# ---------------------------------------------------------------- exposição à IA

def exposicao_oit() -> pd.DataFrame:
    """Uma linha por ocupação ISCO-08: média e desvio das notas das tarefas e o gradiente de 2025."""
    o = pd.read_excel(BRUTOS / "oit" / "Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx")
    o["isco"] = o["ISCO_08"].astype(str).str.zfill(4)
    occ = (
        o.groupby("isco")
        .agg(
            titulo_oit=("Title", "first"),
            oit_media=("mean_score_2025", "first"),
            oit_desvio=("SD_2025", "first"),
            oit_gradiente=("potential25", "first"),
            oit_tarefas=("taskID", "count"),
            oit_media_2023=("mean_score_2023", "first"),
        )
        .reset_index()
    )
    # Confere que a média publicada é a média simples das notas das tarefas.
    # Conhecido (02/12/2026): só 7126 (Plumbers and Pipe Fitters) diverge, 0,18 publicado x 0,15
    # recalculado. Fica o valor publicado pela OIT; a divergência vai para o método.
    recalc = o.groupby("isco")["score_2025"].mean()
    dif = (recalc - occ.set_index("isco")["oit_media"]).abs()
    divergentes = sorted(dif[dif > 0.011].index)
    assert divergentes == ["7126"], f"médias da OIT que não conferem com as tarefas: {divergentes}"
    return occ


def exposicao_anthropic() -> pd.DataFrame:
    """Exposição observada no uso real do Claude (SOC 2018) levada para ISCO-08 pelo crosswalk do BLS.

    Quando uma ISCO corresponde a várias SOC, usa a média simples delas (o BLS não dá pesos).
    """
    j = pd.read_csv(BRUTOS / "anthropic" / "job_exposure.csv", dtype={"occ_code": str})
    s10_18 = pd.read_csv(BRUTOS / "crosswalk" / "soc2010_to_soc2018.csv", dtype=str)
    isco_s10 = pd.read_csv(BRUTOS / "crosswalk" / "isco08_to_soc2010.csv", dtype=str)
    m = (
        isco_s10[["isco08_code", "soc2010_code"]]
        .merge(s10_18[["soc2010_code", "soc2018_code"]], on="soc2010_code")
        .merge(j, left_on="soc2018_code", right_on="occ_code")
        .drop_duplicates(["isco08_code", "soc2018_code"])
    )
    return (
        m.groupby("isco08_code")
        .agg(anthropic_exposicao=("observed_exposure", "mean"), anthropic_soc=("soc2018_code", "nunique"))
        .reset_index()
        .rename(columns={"isco08_code": "isco"})
    )


# ---------------------------------------------------------------- ponte COD -> ISCO

def estrutura_cod() -> pd.DataFrame:
    c = pd.read_excel(BRUTOS / "ibge" / "Estrutura_Ocupacao_COD.xls", header=None, skiprows=3, dtype=str)
    c = c[c[3].notna()][[3, 4]].rename(columns={3: "cod", 4: "nome_cod"})
    c["cod"] = c["cod"].str.strip()
    c["nome_cod"] = c["nome_cod"].str.strip()
    return c


def ponte_cod_isco(cod: pd.DataFrame, oit: pd.DataFrame) -> pd.DataFrame:
    """COD = ISCO-08 na maioria dos códigos. Os ajustes ficam em dados/referencia/cod_isco_ajustes.csv.

    Regras, em ordem:
    1. código igual na ISCO-08 com nota da OIT -> usa direto ("direto");
    2. ajuste manual documentado (polícia e bombeiro militar -> polícia e bombeiro) -> "ajuste";
    3. sem correspondência -> média das ocupações do mesmo subgrupo de 3 dígitos ("subgrupo");
    4. forças armadas (sem nota na OIT) -> fica de fora.
    """
    ajustes = pd.read_csv(REF / "cod_isco_ajustes.csv", dtype=str)
    mapa = dict(zip(ajustes["cod"], ajustes["isco"]))
    com_nota = set(oit["isco"])
    linhas = []
    for cod_ in cod["cod"]:
        if cod_ in com_nota:
            linhas.append((cod_, cod_, "direto"))
        elif cod_ in mapa and isinstance(mapa[cod_], str) and mapa[cod_]:
            linhas.append((cod_, mapa[cod_], "ajuste"))
        elif cod_[:3] in {i[:3] for i in com_nota}:
            linhas.append((cod_, cod_[:3], "subgrupo"))
        else:
            linhas.append((cod_, None, "sem nota"))
    return pd.DataFrame(linhas, columns=["cod", "isco", "ligacao"])


def notas_por_cod(ponte: pd.DataFrame, oit: pd.DataFrame, ant: pd.DataFrame) -> pd.DataFrame:
    base = oit.merge(ant, on="isco", how="left")
    sub = (
        base.assign(sg=base["isco"].str[:3])
        .groupby("sg")[["oit_media", "oit_desvio", "anthropic_exposicao"]]
        .mean()
        .reset_index()
        .rename(columns={"sg": "isco"})
    )
    diretos = ponte[ponte["ligacao"].isin(["direto", "ajuste"])].merge(base, on="isco", how="left")
    subgr = ponte[ponte["ligacao"] == "subgrupo"].merge(sub, on="isco", how="left")
    subgr["oit_gradiente"] = "(média do subgrupo)"
    return pd.concat([diretos, subgr], ignore_index=True)


# ---------------------------------------------------------------- estatísticas da PNAD

def mediana_ponderada(valores: np.ndarray, pesos: np.ndarray) -> float:
    if len(valores) == 0:
        return float("nan")
    ordem = np.argsort(valores)
    v, p = valores[ordem], pesos[ordem]
    acum = np.cumsum(p)
    return float(v[np.searchsorted(acum, acum[-1] / 2)])


def variancia_total(df: pd.DataFrame, indicador: np.ndarray) -> float:
    """Variância do total estimado sum(peso * y) pelo desenho da PNAD (estrato e UPA), por linearização.

    Aproximação de amostragem com reposição das UPAs dentro de cada estrato, a mesma usada pelo
    pacote `survey` do R e pelo IBGE em notas técnicas para estimativas de total.
    """
    z = df["peso"].to_numpy() * indicador
    t = pd.DataFrame({"estrato": df["estrato"].to_numpy(), "upa": df["upa"].to_numpy(), "z": z})
    por_upa = t.groupby(["estrato", "upa"], sort=False)["z"].sum().reset_index()
    g = por_upa.groupby("estrato")["z"]
    n_h = g.transform("size")
    desvio = por_upa["z"] - g.transform("mean")
    contrib = (n_h / (n_h - 1)).where(n_h > 1, 0) * desvio**2
    return float(contrib.sum())


def informal(df: pd.DataFrame) -> pd.Series:
    """Definição do IBGE: sem carteira, familiar auxiliar, e empregador/conta própria sem CNPJ."""
    sem_cnpj = df["posicao"].isin(["8", "9"]) & (df["cnpj"] == "2")
    return df["posicao"].isin(SEM_CARTEIRA) | sem_cnpj


def estatisticas(trimestre: str) -> pd.DataFrame:
    df = pd.read_parquet(INTER / f"pnad_{trimestre}.parquet")
    df["posicao"] = df["posicao"].str.strip().str.lstrip("0")
    df["informal"] = informal(df)
    df["superior"] = df["instrucao"] == "7"
    df["mulher"] = df["sexo"] == "2"
    linhas = []
    for cod_, g in df.groupby("cod"):
        w = g["peso"].to_numpy()
        renda = g["renda_habitual"].to_numpy()
        com_renda = renda > 0
        linhas.append(
            {
                "cod": cod_,
                "amostra": len(g),
                "trabalhadores": w.sum(),
                "renda_mediana": mediana_ponderada(renda[com_renda], w[com_renda]),
                "renda_media": float(np.average(renda[com_renda], weights=w[com_renda])) if com_renda.any() else np.nan,
                "pct_informal": float(np.average(g["informal"], weights=w)),
                "pct_superior": float(np.average(g["superior"], weights=w)),
                "pct_mulheres": float(np.average(g["mulher"], weights=w)),
                "horas_semana": float(np.average(g["horas_habituais"].fillna(0), weights=w)),
            }
        )
    est = pd.DataFrame(linhas)
    # Erro padrão do nº de trabalhadores de cada ocupação (uma passada por ocupação).
    ep = {}
    cods = df["cod"].to_numpy()
    for cod_ in est["cod"]:
        ep[cod_] = math.sqrt(variancia_total(df, (cods == cod_).astype(float)))
    est["trabalhadores_ep"] = est["cod"].map(ep)
    totais = {
        "ocupados": df["peso"].sum(),
        "amostra": len(df),
        "renda_mediana": mediana_ponderada(df.loc[df.renda_habitual > 0, "renda_habitual"].to_numpy(), df.loc[df.renda_habitual > 0, "peso"].to_numpy()),
        "pct_informal": float(np.average(df["informal"], weights=df["peso"])),
    }
    return est, totais


# ---------------------------------------------------------------- montagem

def faixa_exposicao(notas: pd.Series) -> pd.Series:
    """Faixas de exposição (limites fixos na nota 0-1 da OIT; 0,5 é o piso dos gradientes 3 e 4).

    Intervalos fechados à esquerda, como na ficha do site (nota 0,50 é "muito alta"); o 1,0001 inclui a nota 1.
    """
    return pd.cut(notas, [0, 0.25, 0.4, 0.5, 1.0001], labels=["baixa (<0,25)", "média (0,25-0,40)", "alta (0,40-0,50)", "muito alta (≥0,50)"], right=False)


def publicaveis(t: pd.DataFrame) -> pd.Series:
    """Ocupações com nota da OIT e pelo menos N_MINIMO entrevistas em um dos dois trimestres.

    Olhar só o trimestre atual escondia justamente quem encolheu: caixas de banco tinham 126 entrevistas em
    2022 e 95 em 2026, e sumiam do mapa. Quem fica abaixo do mínimo em 2026 sai marcado (`amostra_pequena`).
    """
    amostra = (t["amostra"] >= N_MINIMO) | (t["amostra_2022"] >= N_MINIMO)
    return amostra & t["oit_media"].notna() & (t["cod"] != "0000")


def ic95_variacao(atual, ep_atual, antes, ep_antes):
    """Variação e intervalo de 95% pelo método delta no log.

    Amostras independentes: um domicílio fica 5 trimestres na PNAD, e entre os dois trimestres há 15.
    """
    variacao = atual / antes - 1
    ep_log = np.sqrt((ep_atual / atual) ** 2 + (ep_antes / antes) ** 2)
    return variacao, np.exp(np.log1p(variacao) - 1.96 * ep_log) - 1, np.exp(np.log1p(variacao) + 1.96 * ep_log) - 1


def ep_por_faixa(df: pd.DataFrame, faixa_por_cod: pd.Series) -> pd.Series:
    """Erro padrão do total de cada faixa pelo desenho da PNAD.

    A conta é feita na faixa inteira, e não somando as variâncias das ocupações: pessoas da mesma UPA
    podem estar em ocupações diferentes da mesma faixa.
    """
    faixa = df["cod"].map(faixa_por_cod.astype(str)).to_numpy()
    nomes = list(faixa_por_cod.cat.categories)
    return pd.Series({f: math.sqrt(variancia_total(df, (faixa == f).astype(float))) for f in nomes})


def totais_por_faixa(t: pd.DataFrame) -> pd.DataFrame:
    """Soma e variação de cada faixa, com todas as ocupações que têm nota da OIT.

    O corte de N_MINIMO entrevistas vale só para publicar a linha de uma ocupação; as pequenas também
    entram na soma. `ocupacoes`, renda e escolaridade descrevem as publicadas.
    """
    com_nota = t[t["oit_media"].notna() & (t["cod"] != "0000")]
    pub = t[t["publicavel"]]
    soma = com_nota.groupby(faixa_exposicao(com_nota["oit_media"]), observed=True)[["trabalhadores", "trabalhadores_2022"]].sum()
    desc = pub.groupby(faixa_exposicao(pub["oit_media"]), observed=True).agg(
        ocupacoes=("cod", "count"), renda_mediana_media=("renda_mediana", "median"), pct_superior=("pct_superior", "mean")
    )
    r = desc[["ocupacoes"]].join(soma).join(desc[["renda_mediana_media", "pct_superior"]])
    r["variacao"] = r["trabalhadores"] / r["trabalhadores_2022"] - 1
    return r


def main() -> None:
    FINAL.mkdir(parents=True, exist_ok=True)
    oit = exposicao_oit()
    ant = exposicao_anthropic()
    cod = estrutura_cod()
    ponte = ponte_cod_isco(cod, oit)
    notas = notas_por_cod(ponte, oit, ant)

    atual, tot_atual = estatisticas(ATUAL)
    antes, tot_antes = estatisticas(ANTES)
    antes = antes[["cod", "amostra", "trabalhadores", "trabalhadores_ep"]].add_suffix("_2022").rename(columns={"cod_2022": "cod"})

    t = cod.merge(ponte, on="cod").merge(notas.drop(columns=["isco", "ligacao"]), on="cod", how="left")
    t = t.merge(atual, on="cod", how="inner").merge(antes, on="cod", how="left")

    # Variação de 2022t3 para 2026t2.
    t["variacao"], t["variacao_ic95_min"], t["variacao_ic95_max"] = ic95_variacao(
        t["trabalhadores"], t["trabalhadores_ep"], t["trabalhadores_2022"], t["trabalhadores_ep_2022"])
    t["variacao_significativa"] = (t["variacao_ic95_min"] > 0) | (t["variacao_ic95_max"] < 0)

    t["publicavel"] = publicaveis(t)
    t["amostra_pequena"] = t["publicavel"] & (t["amostra"] < N_MINIMO)
    rot = pd.read_csv(REF / "rotulos.csv", dtype=str)
    t = t.merge(rot, on="cod", how="left")
    sem = set(rot["cod"]) - set(t.loc[t["publicavel"], "cod"])
    assert not sem, f"rótulos de ocupações não publicáveis: {sem}"
    t = t.sort_values("trabalhadores", ascending=False)

    colunas = [
        "cod", "rotulo", "nome_cod", "isco", "ligacao", "titulo_oit", "oit_media", "oit_desvio", "oit_gradiente", "oit_tarefas",
        "oit_media_2023", "anthropic_exposicao", "anthropic_soc", "amostra", "trabalhadores", "trabalhadores_ep",
        "renda_mediana", "renda_media", "pct_informal", "pct_superior", "pct_mulheres", "horas_semana",
        "amostra_2022", "trabalhadores_2022", "variacao", "variacao_ic95_min", "variacao_ic95_max",
        "variacao_significativa", "publicavel", "amostra_pequena",
    ]
    t = t[colunas]
    t.to_csv(FINAL / "profissoes.csv", index=False, float_format="%.4f")

    # Faixas de exposição e como cada faixa mudou desde 2022, com a margem de erro.
    por_faixa = totais_por_faixa(t)
    com_nota = t[t["oit_media"].notna() & (t["cod"] != "0000")]
    faixa_por_cod = faixa_exposicao(com_nota.set_index("cod")["oit_media"])
    ep_atual, ep_antes = (
        ep_por_faixa(pd.read_parquet(INTER / f"pnad_{tri}.parquet", columns=["cod", "peso", "estrato", "upa"]), faixa_por_cod)
        for tri in (ATUAL, ANTES)
    )
    _, por_faixa["variacao_ic95_min"], por_faixa["variacao_ic95_max"] = ic95_variacao(
        por_faixa["trabalhadores"], ep_atual, por_faixa["trabalhadores_2022"], ep_antes)

    pub = t[t["publicavel"]].copy()
    resumo = montar_resumo(t, pub, por_faixa, tot_atual, tot_antes)
    (FINAL / "resumo.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=2, default=float), "utf-8")
    pub.to_json(FINAL / "profissoes.json", orient="records", force_ascii=False, indent=1)

    print(f"{len(t)} ocupações, {len(pub)} publicáveis ({resumo['cobertura_publicadas']:.0%} dos ocupados), {int(pub['amostra_pequena'].sum())} com amostra pequena")
    print(f"exposição média ponderada (OIT): {resumo['exposicao_media_ponderada']:.3f}; Spearman OIT x Anthropic: {resumo['correlacao_oit_anthropic_spearman']:.2f}")
    print(por_faixa[["ocupacoes", "variacao", "variacao_ic95_min", "variacao_ic95_max"]].round(3))


def montar_resumo(t: pd.DataFrame, pub: pd.DataFrame, por_faixa: pd.DataFrame, tot_atual: dict, tot_antes: dict) -> dict:
    ocup_pub = pub["trabalhadores"].sum()
    exp_pond = np.average(pub["oit_media"], weights=pub["trabalhadores"])
    gradiente = pub.groupby("oit_gradiente")["trabalhadores"].sum().sort_values(ascending=False)
    corr = pub[["oit_media", "anthropic_exposicao"]].corr(method="spearman").iloc[0, 1]

    com_var = pub.dropna(subset=["variacao"])
    corr_var = com_var[["oit_media", "variacao"]].corr(method="spearman").iloc[0, 1]
    corr_renda = pub[["oit_media", "renda_mediana"]].corr(method="spearman").iloc[0, 1]
    return {
        "trimestre_atual": "2º trimestre de 2026",
        "trimestre_antes": "3º trimestre de 2022",
        "ocupados_atual": tot_atual["ocupados"],
        "ocupados_antes": tot_antes["ocupados"],
        "amostra_atual": tot_atual["amostra"],
        "renda_mediana_brasil": tot_atual["renda_mediana"],
        "pct_informal_brasil": tot_atual["pct_informal"],
        "ocupacoes_cod": int(len(t)),
        "ocupacoes_publicadas": int(len(pub)),
        "ocupacoes_amostra_pequena": int(pub["amostra_pequena"].sum()),
        "cobertura_publicadas": ocup_pub / tot_atual["ocupados"],
        "exposicao_media_ponderada": exp_pond,
        "trabalhadores_por_gradiente": gradiente.to_dict(),
        "correlacao_oit_anthropic_spearman": corr,
        "correlacao_exposicao_variacao_spearman": corr_var,
        "correlacao_exposicao_renda_spearman": corr_renda,
        "por_faixa": por_faixa.reset_index(names="faixa").to_dict(orient="records"),
        "nota_oit_divergente": "7126 (encanadores): média publicada 0,18; recalculada das tarefas 0,15. Usado o valor publicado.",
        "ligacoes": t.groupby("ligacao")["trabalhadores"].sum().to_dict(),
        "n_minimo": N_MINIMO,
    }


if __name__ == "__main__":
    main()
