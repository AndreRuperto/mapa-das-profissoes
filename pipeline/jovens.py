"""Recorte do post: programação e centrais de atendimento, 18 a 29 anos, com intervalo de 95%.

Uso: python pipeline/jovens.py   (depois de pipeline/pnad.py)
Saída: dados/final/jovens.json
"""
from __future__ import annotations

import json
import math

import pandas as pd

import estudo

IDADE = (18, 29)
GRUPOS = {"programacao": ["2512", "2514"], "centrais": ["4222"]}


def variacao(antes: pd.DataFrame, atual: pd.DataFrame, cods: list[str]) -> dict:
    """Variação do total, com o mesmo método do estudo (delta no log, amostras independentes)."""
    total, rel, n = [], 0.0, []
    for df in (antes, atual):
        ind = (df["cod"].isin(cods) & df["idade"].between(*IDADE)).to_numpy().astype(float)
        soma = float((df["peso"] * ind).sum())
        rel += estudo.variancia_total(df, ind) / soma**2
        total.append(soma)
        n.append(int(ind.sum()))
    log, ep = math.log(total[1] / total[0]), math.sqrt(rel)
    return {
        "cods": cods, "amostra_2022": n[0], "amostra": n[1], "trabalhadores_2022": total[0], "trabalhadores": total[1],
        "variacao": math.exp(log) - 1, "min": math.exp(log - 1.96 * ep) - 1, "max": math.exp(log + 1.96 * ep) - 1,
    }


def main() -> None:
    antes, atual = (pd.read_parquet(estudo.INTER / f"pnad_{t}.parquet") for t in (estudo.ANTES, estudo.ATUAL))
    prof = pd.read_csv(estudo.FINAL / "profissoes.csv", dtype={"cod": str}).set_index("cod")
    saida = {"idade": list(IDADE)}
    for nome, cods in GRUPOS.items():
        saida[nome] = variacao(antes, atual, cods) | {"notas": sorted(float(prof.loc[c, "oit_media"]) for c in cods)}
    (estudo.FINAL / "jovens.json").write_text(json.dumps(saida, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(json.dumps(saida, ensure_ascii=False))


if __name__ == "__main__":
    main()
