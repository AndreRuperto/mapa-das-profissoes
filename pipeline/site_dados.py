"""Gera os dados enxutos do site (site/dados/) a partir de dados/final/.

Para cada ocupação publicável: campos do gráfico e da ficha, mais as tarefas da OIT
(nota de cada tarefa, texto original em inglês) quando a ocupação tem ligação direta com a ISCO.
"""
from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
FINAL = RAIZ / "dados" / "final"
NOTAS = RAIZ / "dados" / "referencia" / "notas.csv"  # ressalvas de leitura por ocupação
OIT = RAIZ / "dados" / "brutos" / "oit" / "4digits_with_tasks.xlsx"
SAIDA = RAIZ / "site" / "dados"
TOKENS = RAIZ / "docs" / "design" / "tokens.css"

GRADIENTE = {
    "Not Exposed": "nao-exposta",
    "Minimal Exposure": "minima",
    "Exposed: Gradient 1": "g1",
    "Exposed: Gradient 2": "g2",
    "Exposed: Gradient 3": "g3",
    "Exposed: Gradient 4": "g4",
}
TAREFA = re.compile(r"^\(\s*([\d.]+)\s*\)\s*-\s*(.+?);?\s*$", re.S)


def tarefas_oit() -> dict[str, list[dict]]:
    df = pd.read_excel(OIT, dtype=str)
    saida: dict[str, list[dict]] = {}
    for _, linha in df.iterrows():
        isco = str(linha["isco08_4d"]).split(" - ")[0].strip()
        m = TAREFA.match(str(linha["isco08_5d"]).strip())
        if not m:
            continue
        saida.setdefault(isco, []).append({"nota": round(float(m.group(1)), 2), "texto": m.group(2).strip()})
    for lista in saida.values():
        lista.sort(key=lambda t: -t["nota"])
    return saida


def maiuscula(s: str) -> str:
    return s[:1].upper() + s[1:]


def r(v, casas=4):
    return None if pd.isna(v) else round(float(v), casas)


def main() -> None:
    SAIDA.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(TOKENS, SAIDA.parent / "tokens.css")  # o site usa a mesma fonte de verdade dos tokens
    prof = json.loads((FINAL / "profissoes.json").read_text(encoding="utf-8"))
    resumo = json.loads((FINAL / "resumo.json").read_text(encoding="utf-8"))
    tarefas = tarefas_oit()
    notas = dict(pd.read_csv(NOTAS, dtype=str).itertuples(index=False))
    sem = set(notas) - {p["cod"] for p in prof}
    assert not sem, f"notas de ocupações não publicáveis: {sem}"

    linhas = []
    for p in prof:
        if p["variacao_ic95_min"] > 0:
            estado = "cresceu"
        elif p["variacao_ic95_max"] < 0:
            estado = "encolheu"
        else:
            estado = "estavel"
        com_tarefas = p["ligacao"] in ("direto", "ajuste")
        linhas.append({
            "cod": p["cod"],
            "nome": maiuscula(p["rotulo"] or p["nome_cod"]),
            "nome_cod": p["nome_cod"],
            "isco": p["isco"],
            "ligacao": p["ligacao"],
            "titulo_oit": p["titulo_oit"],
            "expo": r(p["oit_media"], 2),
            "expo_dp": r(p["oit_desvio"], 2),
            "gradiente": GRADIENTE.get(p["oit_gradiente"], "subgrupo"),
            "anthropic": r(p["anthropic_exposicao"], 3),
            "amostra": int(p["amostra"]),
            "amostra_2022": int(p["amostra_2022"]),
            "pequena": bool(p["amostra_pequena"]),
            "obs": notas.get(p["cod"]),
            "trab": round(p["trabalhadores"]),
            "trab_ep": round(p["trabalhadores_ep"]),
            "trab_2022": round(p["trabalhadores_2022"]),
            "renda": r(p["renda_mediana"], 0),
            "informal": r(p["pct_informal"], 3),
            "superior": r(p["pct_superior"], 3),
            "mulheres": r(p["pct_mulheres"], 3),
            "horas": r(p["horas_semana"], 1),
            "var": r(p["variacao"], 4),
            "var_min": r(p["variacao_ic95_min"], 4),
            "var_max": r(p["variacao_ic95_max"], 4),
            "estado": estado,
            "tarefas": tarefas.get(p["isco"], []) if com_tarefas else [],
        })
    (SAIDA / "profissoes.json").write_text(json.dumps(linhas, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (SAIDA / "resumo.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")
    todas = pd.read_csv(FINAL / "profissoes.csv", dtype={"cod": str})
    poucos = todas[~todas["publicavel"]].sort_values("amostra", ascending=False)
    poucos = [{"cod": c, "nome": maiuscula(rot if isinstance(rot, str) else nome), "amostra": int(a),
               "motivo": "oit" if pd.isna(nota) else "amostra"}
              for c, rot, nome, a, nota in poucos[["cod", "rotulo", "nome_cod", "amostra", "oit_media"]].itertuples(index=False)]
    (SAIDA / "poucos.json").write_text(json.dumps(poucos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    contagem = pd.Series([l["estado"] for l in linhas]).value_counts().to_dict()
    print(f"site/dados: {len(linhas)} ocupações; {contagem}; com tarefas: {sum(1 for l in linhas if l['tarefas'])}; sem amostra: {len(poucos)}")


if __name__ == "__main__":
    main()
