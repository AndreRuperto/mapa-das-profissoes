# Próximos passos · Mapa das Profissões

**Data:** 03/12/2026 · **Branch:** `master` (repo público AndreRuperto/mapa-das-profissoes) · **Site:** https://andreruperto.github.io/mapa-das-profissoes/

## Profissões que encolheram e sumiam do mapa (27/12/2026, branch `fix/profissoes-que-encolheram`)

- **O erro:** o corte de 100 entrevistas olhava só 2026. Quem encolheu caía abaixo do corte e sumia. Exemplo: caixas de banco,
  de 126 para 95 entrevistas, −47% (−63% a −24%), exposição 0,58.
- **A correção:** entra quem teve 100 entrevistas em 2022 **ou** em 2026. As 8 que voltaram levam o aviso "Amostra pequena".

  | | Antes | Depois |
  |---|---|---|
  | Profissões no mapa | 244 | 252 |
  | Encolheram | 19 | 25 |
  | Exposição × variação (Spearman) | 0,23 | 0,19 |
  | Total da faixa muito alta | +7% | +7% (3% a 11%) |

- **Frase do achado no site:** dizia "não encolheram". Agora diz "somadas, não encolheram", mostra a margem e cita as caixas de banco.
- **Texto do post de 12/01:** nenhum número muda.
- **Imagem 2 do post:** mudou (252 pontos, eixo até −90%, bolinhas um pouco menores, nomes reposicionados). A imagem 1 não mudou.
- **Dados refeitos sem os microdados:** as 244 linhas que já existiam ficaram iguais; as 8 novas vieram do `profissoes.csv`.
  A margem das faixas no `resumo.json` é a da conta de 20/12, arredondada.
- **Conferido no navegador (computador e celular):** mapa nos dois eixos, lista, fichas 4211 e 4227, método e a imagem 2.
- **Não testado:** `estudo.py` de ponta a ponta com os microdados; os testes do `tests/test_site.py` (precisam do Playwright).
- [ ] Trocar a imagem 2 no post agendado do LinkedIn (12/01, 17h) por `docs/post/mapa-das-profissoes-linkedin-2.png`
- [ ] Rodar `estudo.py`, `site_dados.py` e `pytest` com os microdados: devem sair 252 profissões e as margens exatas das faixas
- [ ] Conferir a hipótese do Censo 2022 (4227 e 3314) com a PNAD de 2021 e 2023

## Imagem do post: decisão de 20/12/2026

- **Pergunta:** a imagem com as 244 bolhas e quatro cartões estava poluída demais?
- **Claude:** sim; uma ideia só, duas profissões em números grandes.
- **Segunda opinião (visualização de dados):** o mesmo, com o intervalo de 95% desenhado. Apontou que a imagem antiga
  mostrava +92%, +67% e −9% (todas as idades), e o texto, +56% e −19% (jovens).
- **Feito:** `docs/post/post.html` e `pipeline/jovens.py`. O mapa completo fica no site.
- **Segunda imagem (pedido do André):** `docs/post/grafico.html`. A primeira versão, com bolhas transparentes, virou mancha
  (nota 5,5 do designer consultado). Ficou a sugestão dele: um ponto por profissão, agrupado por faixa de exposição. Da
  sugestão, saiu o destaque para a secretária, porque essa queda não se sustenta.
- **Margem das faixas (95%):** baixa 0% a +4%; média +11% a +16%; alta +2% a +10%; muito alta +3% a +11%. Sem o
  Escriturário, a muito alta fica em +8%. Conta feita à parte, ainda não está no `resumo.json`.
- **Post agendado no LinkedIn para terça, 12/01/2027, às 17h**, com as duas imagens e os ajustes da avaliação. Antes disso, este PR
  precisa entrar: sem ele, o site mostra +10% onde o post diz 7%.
- **Avaliação do post (ajustes aplicados em 20/12):** avaliador de LinkedIn: texto 8, imagens 7,5, horário 5;
  prefere só a primeira imagem e 12/01. Leitor comum: pararia e clicaria. Os dois acharam que as imagens se contradizem
  (call center −19% entre jovens, estável em todas as idades). Primeiro passo: dizer "todas as idades" no subtítulo da segunda.
- **Contra:** são duas profissões escolhidas entre 244, com 109 entrevistas num dos grupos. Por isso a margem aparece.

## O que foi feito
- Pipeline (`pipeline/pnad.py` → `estudo.py` → `site_dados.py`): PNAD Contínua 3º tri/2022 e 2º tri/2026 × OIT (WP 140, 2025) × Anthropic Economic Index. 252 profissões publicáveis (n ≥ 100 em 2022 ou 2026, 97% dos ocupados). Totais e informalidade batem com o SIDRA; 8 testes passando.
- Site estático em `site/` (mapa com eixo de renda ou variação, lista com busca e "sem dado", ficha por profissão com IC e tarefas da OIT, página de método). Conferido no navegador a 375 px e ~800 px, sem erros no console.
- README (achados, reprodução, atribuição) e `docs/METODO.md` (fontes, etapas, fórmulas, limites, trabalho relacionado).
- Identidade: tokens com 60 pares de contraste; DESIGN.md com o link da prancha. Prancha: https://claude.ai/artifact/7oahmbDwbnLSPkhU4KsJp7, cópia local em `C:\projetos\pranchas\Mapa das Profissões - Identidade e sistema de design` (README das pranchas atualizado, 61).
- Registrado na auditoria: categoria A, nota 68,5, 7º no ranking (commit 527b2e3 no `_auditoria-profissional`).

## Estado
- Funciona: pipeline, testes, site local (`python -m http.server 8737 --directory site`; no Claude, servidor `mapa-das-profissoes` do `C:\projetos\.claude\launch.json`).
- Gráfico maior, bolhas menores e zoom (botão "Ampliar a parte cheia" e arrastar com o mouse).
- Não feito: script de download dos brutos.
- Imagem do post: `docs/post/mapa-das-profissoes-linkedin.png` (1080×1350), gerada por `python pipeline/post.py` a partir de `docs/post/post.html` (mesmos tokens, ícones e dados do site).
- Tarefas da OIT aparecem em inglês no site (a prancha mostrava tradução feita à mão só para 2512).

## Próximos passos
Datas: seção "Com data" do `BACKLOG-PRIORIZADO.md` da auditoria (`C:/projetos/_auditoria-profissional`).

- [x] Marcas do gráfico (board **Marcas**, v1.1): B na visão inteira + A no zoom, no site (`site/icones.js`)
- [x] Deploy no GitHub Pages e repo público (02/12/2026)
- [x] Tema escuro no site (segue o sistema, botão no topo), tokens nos dois temas
- [x] Tema escuro na prancha (tela "O mapa no escuro", v1.3), publicado e conferido no Chrome em 03/12/2026
- [x] GitHub Actions com os testes (`.github/workflows/testes.yml`; os de SIDRA pulam sem os parquet)
- [ ] Testes de navegador no CI: instalar Playwright e Chromium no `testes.yml`. Pronto é o log mostrar os 4 de `tests/test_site.py` passando, não pulados
- [ ] Script de download dos brutos (`pipeline/baixar.py`)
- [x] Texto da prancha igual ao do site ("exposição 0,53 de 1"), v1.2, conferido no Chrome
- [x] Imagem 1080×1350 para o post do LinkedIn (`pipeline/post.py`)
- [x] Texto do post: `docs/post/texto-linkedin.md` (também na nota verde da prancha)
- [ ] Conferir se o post agendado no LinkedIn saiu em 12/01/2027, às 17h
- [x] Branches mergeadas apagadas (`wip/2026-12-02-mapa-profissoes`, `feat/modo-escuro`, `fix/dica-fora-da-tela`), 12/12/2026

## Decisões
- 2022t3 como "antes do ChatGPT"; N mínimo 100 em 2022 ou em 2026 (até 27/12/2026, só em 2026); estável quando IC 95% cruza zero.
- PM → 5412 e bombeiro militar → 5411; forças armadas fora; códigos sem nota usam a média do subgrupo.
- OIT 7126: média publicada 0,18 ≠ recalculada 0,15; usado o publicado.
- **CI no backlog geral (23/12/2026):** o item "GitHub Actions" foi marcado como feito, sem recriar a tarefa.
  Claude: feito, o workflow existe desde 12/12 e passa. Segunda opinião (CI e backlog): o mesmo, mas os 4 testes de
  navegador são pulados no CI por falta do Playwright (confirmado no log de 20/12). Viraram tarefa nova, sem data.
- Site sem framework: JSON + SVG desenhado no `app.js`; rótulos do gráfico com detecção de colisão.

## Retomar
```bash
python -m venv .venv && .venv/Scripts/python -m pip install -r requirements.txt
.venv/Scripts/python pipeline/pnad.py && .venv/Scripts/python pipeline/estudo.py && .venv/Scripts/python pipeline/site_dados.py && .venv/Scripts/python -m pytest -q
```
