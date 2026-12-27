# Mapa das Profissões

**Quem a IA alcança no Brasil.** 252 profissões brasileiras num gráfico de bolhas: a exposição à IA
generativa (índice da OIT, 2025) no eixo horizontal, a renda mediana no vertical, o tamanho pelo número de
trabalhadores e a cor pela variação de empregos desde o 3º trimestre de 2022, antes do ChatGPT.
Todos os números saem dos microdados da PNAD Contínua do IBGE, com erro amostral calculado pelo desenho
da pesquisa.

**Site:** https://andreruperto.github.io/mapa-das-profissoes/

## O que os dados dizem

- **Somadas, as profissões mais expostas não encolheram.** As de exposição muito alta (nota ≥ 0,50) somaram **+7%**
  (IC 95%: +3% a +11%) de trabalhadores entre o 3º tri/2022 e o 2º tri/2026, perto do emprego total (**+6%**); as de
  exposição baixa, **+2%** (0% a +4%).
- **Mas algumas delas encolheram, e bastante.** Caixas de banco (0,58): **−47%** (−63% a −24%), com 95 entrevistas em 2026.
- **Tecnologia cresceu muito.** Desenvolvedores de software (exposição 0,53): +67% (IC 95%: +30% a +115%).
  Programadores (0,57): +92% (+25% a +192%).
- **Secretárias(os) (0,58): −17% (−26% a −6%), com ressalva.** Os secretários executivos (0,54) cresceram 57%; somadas,
  as duas ocupações ficam estáveis (+2%), então parte da queda pode ser troca de classificação. Televendas
  (0,61) e call center (0,58) caíram 13% e 9%, mas dentro da margem de erro.
- **Encolheram também profissões pouco expostas:** serviço doméstico (0,14) −8% e agricultores (0,18) −16%.
- A exposição anda com a renda (Spearman 0,42) e só um pouco com o crescimento (0,19).
- A medida da OIT (potencial técnico) e a do Anthropic Economic Index (uso real do Claude) concordam
  bastante: Spearman 0,74 nas 252 profissões.
- 76 profissões cresceram, 25 encolheram e 151 ficaram estáveis (o intervalo de 95% cruza o zero).

Isso é correlação, não causa: entre 2022 e 2026 o emprego total subiu de 97,4 para 103,1 milhões.
Os limites estão em [docs/METODO.md](docs/METODO.md#limites).

## O site

Estático, sem dependências: `site/` (HTML, CSS e um `app.js`). Publicado no GitHub Pages a cada push na `master` que mexe em `site/`
(`.github/workflows/pages.yml`). Telas: o mapa (com eixo vertical de renda ou de variação e zoom por botão
ou arrastando o mouse), a lista com busca e ordenação, a ficha de cada profissão (renda, informalidade,
escolaridade, variação com intervalo de confiança, nota de cada tarefa na OIT, segunda medida da
Anthropic) e a página de método.

```powershell
python -m http.server 8737 --directory site
```

Identidade e sistema de design: [docs/design/DESIGN.md](docs/design/DESIGN.md), tokens em
`docs/design/tokens.json` → `tokens.css` (o site usa só esses tokens). Prancha:
https://claude.ai/artifact/7oahmbDwbnLSPkhU4KsJp7

## Como reproduzir

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
```

1. Baixe os brutos para `dados/brutos/` (fora do Git; uns 3,7 GB com os microdados descompactados):
   - IBGE, PNAD Contínua trimestral: `PNADC_022026.zip` e `PNADC_032022_20250815.zip`, o dicionário e
     input (`Dicionario_e_input_20221031.zip`) e a estrutura da COD (`Estrutura_Ocupacao_COD.xls`), no
     FTP do IBGE (`Trabalho_e_Rendimento/Pesquisa_Nacional_por_Amostra_de_Domicilios_continua/Trimestral/Microdados`).
   - OIT: `Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx` e `4digits_with_tasks.xlsx` do repositório
     `pgmyrek/2025_GenAI_scores_ISCO08` no GitHub.
   - Anthropic: `job_exposure.csv` do dataset `Anthropic/EconomicIndex` no Hugging Face.
   - Equivalências do BLS: ISCO-08 → SOC 2010 e SOC 2010 → SOC 2018 (`isco_soc_crosswalk.xls` do BLS; cópia em CSV no repositório coach-sarmelo/exposicao-ia-trabalho-informal-brasil, com a procedência no `SOURCES.md` dele).
2. Rode:

```powershell
.venv\Scripts\python pipeline\pnad.py
.venv\Scripts\python pipeline\estudo.py
.venv\Scripts\python pipeline\site_dados.py
.venv\Scripts\python -m pytest -q
```

`pnad.py` lê os microdados (largura fixa) e grava `dados/intermediarios/*.parquet`; `estudo.py` faz as
estimativas e grava `dados/final/` (`profissoes.csv`, com as 431 ocupações, e `resumo.json`);
`site_dados.py` prepara `site/dados/`. Os testes conferem os totais com o SIDRA (tabelas 4093 e 8529).

## Estrutura

```
pipeline/   pnad.py · estudo.py · site_dados.py
dados/      referencia/ (ajustes COD→ISCO, rótulos curtos, notas de leitura, totais do SIDRA) · final/ (resultados)
site/       o site estático
docs/       METODO.md · design/ (tokens, DESIGN.md)
tests/      test_estudo.py
```

## Fontes e atribuição

- **IBGE**, PNAD Contínua, microdados do 3º tri/2022 e do 2º tri/2026.
- **OIT**: Gmyrek, P. et al. (2025). *Generative AI and Jobs: A Refined Global Index of Occupational
  Exposure*. ILO Working Paper 140. Licença CC BY 4.0. Esta é uma adaptação da obra original; a OIT não é
  responsável pelo conteúdo nem pela precisão da adaptação, e as opiniões aqui não são endossadas por ela.
- **Anthropic Economic Index**, `job_exposure.csv`.
- **BLS**, tabelas de equivalência ISCO-08 ↔ SOC.
- Trabalho relacionado: [coach-sarmelo/exposicao-ia-trabalho-informal-brasil](https://github.com/coach-sarmelo/exposicao-ia-trabalho-informal-brasil),
  que cruza a mesma PNAD com o índice da OIT com foco em informalidade.
