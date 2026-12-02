"""Lê os microdados da PNAD Contínua (largura fixa) e guarda só as colunas usadas, em parquet.

Uso: python pipeline/pnad.py
Entrada: dados/brutos/ibge/PNADC_*/*.txt e o dicionário de entrada (input_PNADC_trimestral.txt).
Saída: dados/intermediarios/pnad_<ano>t<tri>.parquet (uma linha por pessoa ocupada).
"""
from __future__ import annotations

import re
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
BRUTOS = RAIZ / "dados" / "brutos" / "ibge"
SAIDA = RAIZ / "dados" / "intermediarios"

# Colunas usadas e por quê:
COLUNAS = {
    "Ano": "ano",
    "Trimestre": "trimestre",
    "UF": "uf",
    "UPA": "upa",  # conglomerado do desenho amostral
    "Estrato": "estrato",
    "V1028": "peso",  # peso com calibração (expande a amostra para a população)
    "V2007": "sexo",
    "V2009": "idade",
    "VD3004": "instrucao",
    "VD4002": "condicao_ocupacao",  # 1 = ocupado
    "V4010": "cod",  # ocupação no trabalho principal (COD, 4 dígitos)
    "VD4009": "posicao",  # posição na ocupação (com/sem carteira, conta própria...)
    "V4019": "cnpj",  # empregador/conta própria com CNPJ (para a taxa de informalidade)
    "VD4016": "renda_habitual",  # rendimento habitual do trabalho principal (R$/mês)
    "V4039": "horas_habituais",  # horas habituais no trabalho principal (por semana)
}


def ler_layout() -> list[tuple[str, int, int, bool]]:
    """Extrai (nome, início, largura, é_texto) do input SAS que o IBGE publica."""
    texto = (BRUTOS / "Dicionario_e_input_20221031" / "input_PNADC_trimestral.txt").read_text("latin-1")
    layout = []
    for m in re.finditer(r"@(\d+)\s+(\w+)\s+(\$?)(\d+)\.", texto):
        inicio, nome, texto_flag, largura = int(m[1]), m[2], m[3] == "$", int(m[4])
        if nome in COLUNAS:
            layout.append((nome, inicio - 1, largura, texto_flag))
    faltando = set(COLUNAS) - {n for n, *_ in layout}
    if faltando:
        raise SystemExit(f"Colunas ausentes no layout: {faltando}")
    return layout


def ler_trimestre(arquivo: Path, layout) -> pd.DataFrame:
    nomes = [n for n, *_ in layout]
    colspecs = [(i, i + w) for _, i, w, _ in layout]
    tipos = {n: str for n, *_ in layout}  # tudo como texto; converte depois
    partes = []
    for bloco in pd.read_fwf(arquivo, colspecs=colspecs, names=nomes, dtype=tipos, chunksize=200_000, encoding="latin-1"):
        bloco = bloco[bloco["VD4002"] == "1"]  # só pessoas ocupadas
        partes.append(bloco)
    df = pd.concat(partes, ignore_index=True).rename(columns=COLUNAS)
    for c in ("peso", "idade", "renda_habitual", "horas_habituais"):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    df["cod"] = df["cod"].str.strip().str.zfill(4)
    return df


def main() -> None:
    SAIDA.mkdir(parents=True, exist_ok=True)
    layout = ler_layout()
    for arquivo in sorted(BRUTOS.glob("PNADC_*/PNADC_*.txt")):
        df = ler_trimestre(arquivo, layout)
        ano, tri = df["ano"].iloc[0], df["trimestre"].iloc[0]
        destino = SAIDA / f"pnad_{ano}t{tri}.parquet"
        df.to_parquet(destino, index=False)
        print(f"{arquivo.name}: {len(df):,} ocupados na amostra, {df['peso'].sum() / 1e6:.1f} mi na população -> {destino.name}")


if __name__ == "__main__":
    main()
