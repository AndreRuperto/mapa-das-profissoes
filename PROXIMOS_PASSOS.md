# Próximos passos · Mapa das Profissões

**Data:** 02/12/2026 · **Branch:** `wip/2026-12-02-mapa-profissoes`

## O que foi feito
- Pipeline de dados (`pipeline/pnad.py`, `pipeline/estudo.py`): PNAD Contínua 3º tri/2022 e 2º tri/2026 × índice de exposição à IA da OIT (WP 140, 2025) × Anthropic Economic Index (via crosswalk SOC→ISCO do BLS).
  - Saída: `dados/final/profissoes.csv|json` (431 ocupações, 244 publicáveis com n ≥ 100, 96% dos ocupados) e `resumo.json`.
  - Erro amostral pelo desenho (estrato/UPA); variação com IC 95% (método delta).
  - Conferido com o SIDRA: ocupados 103.057 mil / 97.435 mil e informalidade 37,4% / 39,5% batem (teste automático).
  - 8 testes passando (`.venv/Scripts/python -m pytest -q`).
- Achados: exposição muito alta (≥0,50) cresceu +9% desde 2022, baixa +3%; Spearman exposição × variação 0,23; OIT × Anthropic 0,74. 76 cresceram, 19 encolheram, 149 estáveis.
- Identidade (rota "Carteira de Trabalho"): `docs/design/tokens.json`, `tokens.css`, `DESIGN.md`, `montar-tokens.mjs`; 58 pares de contraste ok.
- Prancha essencial publicada: https://claude.ai/artifact/7oahmbDwbnLSPkhU4KsJp7 (Main, Componentes, telas Mapa, Ocupação, Busca). Arquivos locais da prancha só no scratchpad da sessão.

## Estado
- Funciona: pipeline, testes, tokens, prancha publicada.
- Não feito: conferência visual da prancha no Chrome; cópia local em `C:\projetos\pranchas\Mapa das Profissões - Identidade e sistema de design` + README de lá; o site em si (gráfico + método + tabela); registro na auditoria.
- `sincronia.mjs`: só avisos (hex das amostras de rampa no Main, esperado) e 2 pares não declarados (texto.marca sobre fundo.hover e fundo.selecionado, ambos > 8:1).

## Próximos passos
- [ ] Baixar a prancha para `C:\projetos\pranchas\...` (Artifact `read` com `paths`) e atualizar o README de lá
- [ ] Declarar os 2 pares em `montar-tokens.mjs` e rodar `tokens.mjs --design-md`
- [ ] Conferir a prancha no Chrome (Fill, Play nas 3 telas)
- [ ] Construir o site (`site/`): gráfico com as 244, filtro, busca, ficha, página de método (`docs/METODO.md`), usando `docs/design/tokens.css`
- [ ] README com achados, método, limites e como reproduzir; licença e atribuição da OIT (CC BY 4.0, aviso de adaptação)
- [ ] Registrar na auditoria (`_trabalho/lote-*.json`, `lentes.json`, regerar e push)
- [ ] Imagem 1080×1350 para o post do LinkedIn

## Decisões
- 2022t3 como "antes do ChatGPT"; N mínimo 100; estável quando IC 95% cruza zero.
- PM → 5412 e bombeiro militar → 5411; forças armadas fora; códigos sem nota usam a média do subgrupo de 3 dígitos (`dados/referencia/cod_isco_ajustes.csv`).
- OIT 7126 (encanadores): média publicada 0,18 ≠ recalculada 0,15; usado o publicado.
- Trabalho parecido já existe: coach-sarmelo/exposicao-ia-trabalho-informal-brasil (foco em informalidade); citar como trabalho relacionado.

## Retomar
```bash
python -m venv .venv && .venv/Scripts/python -m pip install -r requirements.txt
# baixar de novo os brutos (ver URLs em dados/referencia e no histórico): PNAD FTP IBGE, OIT pgmyrek/2025_GenAI_scores_ISCO08, Anthropic/EconomicIndex
.venv/Scripts/python pipeline/pnad.py && .venv/Scripts/python pipeline/estudo.py && .venv/Scripts/python -m pytest -q
```
