# Método

Pergunta: **as profissões em que a IA generativa consegue fazer mais tarefas estão perdendo gente no Brasil?**
O estudo cruza três fontes públicas, com um script para cada etapa (`pipeline/`). Todo número do site e do
README sai de `dados/final/`.

## Fontes

| Fonte | O que dá | Recorte |
|---|---|---|
| PNAD Contínua (IBGE), microdados trimestrais | ocupação (COD 4 dígitos, V4010), renda habitual (VD4016), posição (VD4009), CNPJ (V4019), horas (V4039), sexo, escolaridade, peso (V1028), estrato e UPA | 3º tri/2022 e 2º tri/2026; só ocupados (VD4002 = 1) |
| OIT, Working Paper 140 (Gmyrek et al., 2025) | nota de exposição de cada tarefa da ISCO-08 (0 a 1), média e desvio por ocupação, gradiente | 4 dígitos ISCO-08 |
| Anthropic Economic Index (`job_exposure.csv`) | parte das tarefas de cada ocupação dos EUA em que as pessoas já usam o Claude | SOC 2018 |
| BLS, equivalências ISCO-08 → SOC 2010 → SOC 2018 | ponte entre OIT e Anthropic | — |

**Por que 3º tri/2022:** é o último trimestre inteiro antes do lançamento do ChatGPT (30/11/2022).
**Por que 2º tri/2026:** o mais recente com microdados publicados quando o estudo foi feito.

## Etapas

1. **Leitura** (`pnad.py`): o layout de largura fixa vem do `input_PNADC_trimestral.txt` do IBGE; as colunas
   usadas vão para `dados/intermediarios/pnad_<ano>t<tri>.parquet`.
2. **COD → ISCO-08** (`estudo.py`, `dados/referencia/cod_isco_ajustes.csv`):
   - direta quando o código existe na OIT (98,1% dos ocupados);
   - policiais militares (0411, 0412) → 5412 (policiais) e bombeiros militares (0511, 0512) → 5411;
   - códigos sem nota usam a média do subgrupo de 3 dígitos;
   - forças armadas (0110, 0210) ficam fora: não há equivalente civil razoável.
3. **Estimativas por ocupação:** total de trabalhadores (soma dos pesos), renda mediana ponderada (só quem
   tem renda > 0), informalidade, nível superior, mulheres e horas por semana.
4. **Informalidade** no conceito do IBGE: empregado do setor privado sem carteira (VD4009 = 2), doméstico sem
   carteira (4), trabalhador familiar auxiliar (10), empregador (8) e conta própria (9) sem CNPJ. O setor
   público sem carteira (6) não entra, como no SIDRA. Resultado: 37,4% em 2026 e 39,5% em 2022, iguais ao
   SIDRA (tabela 8529).
5. **Erro amostral** pelo desenho da PNAD: variância do total por linearização, somando os desvios dos totais
   por UPA dentro de cada estrato com o fator n_h/(n_h − 1). Os trimestres são amostras independentes para
   este fim.
6. **Variação 2022 → 2026:** razão dos totais, com intervalo de 95% pelo método delta no logaritmo:
   `var(log R) ≈ (ep₁/T₁)² + (ep₀/T₀)²`. **Cresceu** se o intervalo inteiro fica acima de zero,
   **encolheu** se fica abaixo, **estável** se cruza o zero.
7. **Corte de publicação:** pelo menos 100 entrevistas no 3º tri/2022 **ou** no 2º tri/2026. Ficam 252 das 431
   ocupações, com 97% dos ocupados. Até 27/12/2026 o corte olhava só 2026 e escondia quem encolheu: caixas de
   banco foram de 126 para 95 entrevistas e sumiam do mapa. As 8 que passam só por 2022 saem marcadas
   (`amostra_pequena`): a variação vale, com o intervalo dela, mas renda, informalidade e escolaridade são
   pouco precisas. As demais estão em `dados/final/profissoes.csv` com `publicavel = False`.
8. **Segunda medida:** ISCO → SOC 2010 → SOC 2018 e média das notas da Anthropic dos SOC ligados.

## Conferências automáticas (`tests/test_estudo.py`)

- Total de ocupados e informalidade de cada trimestre contra o SIDRA (tabelas 4093 e 8529).
- Mediana ponderada, variância por desenho e regra de informalidade em casos pequenos feitos à mão.
- Ponte COD → ISCO e coerência da saída final (n ≥ 100 em um dos dois trimestres, notas entre 0 e 1, códigos únicos, intervalo contém a estimativa, cobertura acima de 90%).

## O que saiu

| Faixa de exposição (OIT) | Profissões | Trabalhadores 2026 | Variação desde 2022 | Intervalo de 95% |
|---|---|---|---|---|
| baixa (< 0,25) | 115 | 52,8 milhões | +2% | 0% a +4% |
| média (0,25 a 0,40) | 84 | 28,8 milhões | +13% | +11% a +16% |
| alta (0,40 a 0,50) | 28 | 10,9 milhões | +6% | +2% a +10% |
| muito alta (≥ 0,50) | 25 | 10,2 milhões | +7% | +3% a +11% |

A coluna de profissões conta as publicadas. Trabalhadores e variação somam **todas** as ocupações com nota da OIT,
também as pequenas. O intervalo sai do desenho da PNAD, com a faixa inteira como um total só (etapas 5 e 6). Os valores
desta coluna estão arredondados: são da conta de 20/12/2026, e o `estudo.py` passa a gravar os exatos quando rodar com os microdados.

Correlações de Spearman nas 252: exposição × variação 0,19; exposição × renda 0,42; OIT × Anthropic 0,74.

**A faixa cresceu, mas nem toda profissão dela.** Entre as muito expostas, encolheram caixas de banco (−47%; intervalo de
−63% a −24%), secretárias, entrevistadores de pesquisa e técnicos de estatística (sobre os dois últimos, ver Limites).

## Limites

- **Exposição não é demissão.** A nota da OIT mede o que a IA conseguiria fazer em cada tarefa, não o que as
  empresas automatizaram. Pode virar produtividade, mudança de rotina ou perda de vagas.
- **Correlação, não causa.** Entre 2022 e 2026 o emprego total cresceu 5,8% e o país saiu da pandemia.
  Profissões de escritório podem ter crescido por motivos que nada têm a ver com IA. Não há grupo de controle.
- **Dois retratos, não uma série.** Comparamos dois trimestres; sazonalidade entre o 3º e o 2º trimestre
  afeta algumas ocupações (agricultura, por exemplo).
- **Amostra.** Ocupações pequenas têm intervalos largos; por isso 151 das 252 aparecem como estáveis.
- **Censo 2022 no trimestre de comparação.** A coleta do Censo começou em 1º/08/2022, dentro do 3º trimestre, e
  contratou muita gente por alguns meses. Isso provavelmente explica parte da queda de entrevistadores de pesquisa
  (4227, −85%) e técnicos de estatística (3314, −86%). É hipótese: confirmar pede a série de 2021 e 2023. Sem as duas,
  a faixa muito alta iria de +7% para perto de +9%.
- **Tarefas internacionais.** A ISCO-08 descreve as tarefas de forma genérica; a rotina no Brasil pode ser
  outra. O índice da Anthropic mede uso nos EUA.
- **Equivalências.** COD → ISCO e ISCO → SOC não são um para um. Na OIT, a média publicada dos encanadores
  (7126) é 0,18, mas a média das suas tarefas dá 0,15; usamos a publicada.
- **Renda** é a habitual do trabalho principal, nominal, sem deflacionar: o estudo compara empregos entre os
  anos, não renda.

## Trabalho relacionado

[coach-sarmelo/exposicao-ia-trabalho-informal-brasil](https://github.com/coach-sarmelo/exposicao-ia-trabalho-informal-brasil)
cruza a PNAD com o índice da OIT com foco em informalidade. Este estudo acrescenta a comparação com 2022, o
erro amostral pelo desenho e a segunda medida (Anthropic).

## Licença e atribuição

Índice da OIT: Gmyrek, P. et al. (2025), *Generative AI and Jobs: A Refined Global Index of Occupational
Exposure*, ILO Working Paper 140, CC BY 4.0. Esta é uma adaptação; a OIT não é responsável pelo conteúdo nem
pela precisão dela, e as opiniões aqui não são endossadas pela OIT.
