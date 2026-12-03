// Acrescenta ao tokens.json (que já tem as rampas do rampa.mjs) a camada de função e os demais grupos.
// Uso: node docs/design/montar-tokens.mjs  → depois: node <skill>/scripts/tokens.mjs docs/design --design-md docs/design/DESIGN.md
import { readFileSync, writeFileSync } from "node:fs";

const caminho = new URL("./tokens.json", import.meta.url);
const t = JSON.parse(readFileSync(caminho, "utf8"));
const r = (s) => ({ $value: `{escala.${s}}` });
const px = (v) => ({ $value: { value: v, unit: "px" } });

t.cor = {
  $type: "color",
  $description: "Camada de função: nome pelo uso. Só ela aparece em componente e tela.",
  fundo: {
    base: { ...r("carteira.1"), $description: "A página da carteira: fundo de tudo" },
    superficie: { ...r("papel.1"), $description: "Folha solta: cartão, tabela, gráfico" },
    sutil: { ...r("carteira.3"), $description: "Linha zebrada, chip neutro, desabilitado" },
    hover: r("carteira.4"),
    pressionado: r("carteira.5"),
    selecionado: { ...r("capa.3"), $description: "Filtro ativo, linha escolhida" },
  },
  texto: {
    primario: { ...r("carteira.12"), $description: "Tinta da caneta" },
    secundario: r("carteira.11"),
    desabilitado: r("carteira.9"),
    "na-acao": r("papel.1"),
    link: r("capa.11"),
    marca: { ...r("capa.10"), $description: "O azul da capa em títulos e no símbolo" },
  },
  borda: {
    padrao: { ...r("carteira.6"), $description: "Linha do formulário da carteira" },
    interativa: r("carteira.7"),
    forte: r("carteira.8"),
  },
  acao: {
    primaria: { ...r("capa.9"), $description: "Capa azul-marinho" },
    "primaria-hover": r("capa.10"),
    "primaria-pressionada": r("capa.12"),
    foco: { ...r("capa.9"), $description: "Anel de foco: o azul da capa (o degrau 8 não passa 3:1 sobre hover e seleção)" },
    destrutiva: r("carimbo.10"),
  },
  carimbo: {
    $description: "Vermelhão do carimbo: destaque editorial (uma vez por tela), nunca botão",
    tinta: r("carimbo.11"),
    borda: r("carimbo.8"),
  },
  variacao: {
    $description: "Empregos 2022→2026 (divergente azul × vermelhão; neutro quando o intervalo de 95% cruza o zero)",
    cresceu: { texto: r("capa.11"), fundo: r("capa.3"), borda: r("capa.7"), grafico: r("capa.9") },
    encolheu: { texto: r("carimbo.11"), fundo: r("carimbo.3"), borda: r("carimbo.7"), grafico: r("carimbo.9") },
    estavel: { texto: r("carteira.11"), fundo: r("carteira.3"), borda: r("carteira.7"), grafico: r("carteira.8") },
    "sem-dado": { texto: r("carteira.11"), fundo: r("papel.2"), borda: r("carteira.7"), grafico: r("carteira.6") },
  },
  exposicao: {
    $description: "Gradientes da OIT (2025): sequencial por claridade numa matiz só (ocre)",
    "nao-exposta": { texto: r("carteira.11"), fundo: r("carteira.3"), grafico: r("carteira.7") },
    minima: { texto: r("ocre.11"), fundo: r("ocre.1"), grafico: r("ocre.6") },
    g1: { texto: r("ocre.11"), fundo: r("ocre.3"), grafico: r("ocre.7") },
    g2: { texto: r("ocre.11"), fundo: r("ocre.3"), grafico: r("ocre.8") },
    g3: { texto: r("ocre.12"), fundo: r("ocre.5"), grafico: r("ocre.9") },
    g4: { texto: r("ocre.12"), fundo: r("ocre.5"), grafico: r("ocre.12") },
  },
  grafico: {
    eixo: r("carteira.11"),
    grade: r("carteira.6"),
    mediana: r("carimbo.8"),
    bolha: { $description: "Borda das bolhas sobre o papel", ...r("papel.1") },
  },
};

t.fonte = {
  $type: "fontFamily",
  display: { $value: ["Bricolage Grotesque", "Arial Narrow", "sans-serif"] },
  texto: { $value: ["Atkinson Hyperlegible Next", "Segoe UI", "sans-serif"] },
  mono: { $value: ["Courier Prime", "Courier New", "monospace"] },
};

const tipo = (familia, size, weight, lh, ls = 0) => ({
  $value: { fontFamily: t.fonte[familia].$value, fontSize: { value: size, unit: "px" }, fontWeight: weight, lineHeight: lh, letterSpacing: { value: ls, unit: "px" } },
});
t.tipo = {
  $type: "typography",
  manchete: tipo("display", 48, 800, 1.02, -1),
  "titulo-1": tipo("display", 30, 700, 1.1, -0.4),
  "titulo-2": tipo("display", 21, 700, 1.2, -0.2),
  corpo: tipo("texto", 16, 400, 1.5),
  rotulo: tipo("texto", 14, 700, 1.3),
  metadado: tipo("texto", 13, 400, 1.4),
  codigo: tipo("mono", 14, 400, 1.3),
};

t.espaco = { $type: "dimension", 1: px(4), 2: px(8), 3: px(12), 4: px(16), 5: px(20), 6: px(24), 8: px(32), 10: px(40), 12: px(48), 16: px(64) };
t.raio = { $type: "dimension", pequeno: px(2), medio: px(4), cartao: px(6), pilula: px(999) };
t.alvo = { $type: "dimension", minimo: px(44) };
t.foco = { $type: "dimension", largura: px(2), folga: px(2) };
const sombra = (cor, y, blur, spread = 0) => ({ $value: { color: cor, offsetX: { value: 0, unit: "px" }, offsetY: { value: y, unit: "px" }, blur: { value: blur, unit: "px" }, spread: { value: spread, unit: "px" } } });
t.sombra = { $type: "shadow", folha: sombra("#20292514", 1, 2), dica: sombra("#2029252e", 8, 24, -6) };
t.duracao = { $type: "duration", rapida: { $value: { value: 120, unit: "ms" } }, padrao: { $value: { value: 200, unit: "ms" } }, enfase: { $value: { value: 320, unit: "ms" } } };
t.curva = { $type: "cubicBezier", saida: { $value: [0.2, 0, 0, 1] }, "entra-e-sai": { $value: [0.4, 0, 0.2, 1] } };
t.quebra = { $type: "dimension", celular: px(0), tablet: px(640), computador: px(1024), largo: px(1280) };

const fundos = ["base", "superficie", "sutil", "hover", "selecionado"];
const pares = [];
for (const f of fundos) pares.push(["cor.texto.primario", `cor.fundo.${f}`], ["cor.texto.secundario", `cor.fundo.${f}`], ["cor.texto.link", `cor.fundo.${f}`], ["cor.acao.foco", `cor.fundo.${f}`, 3]);
pares.push(
  ["cor.texto.primario", "cor.fundo.pressionado"],
  ["cor.texto.marca", "cor.fundo.base"], ["cor.texto.marca", "cor.fundo.superficie"], ["cor.texto.marca", "cor.fundo.hover"], ["cor.texto.marca", "cor.fundo.selecionado"],
  ["cor.texto.na-acao", "cor.acao.primaria"], ["cor.texto.na-acao", "cor.acao.primaria-hover"], ["cor.texto.na-acao", "cor.acao.primaria-pressionada"], ["cor.texto.na-acao", "cor.acao.destrutiva"],
  ["cor.texto.desabilitado", "cor.fundo.sutil", 3], ["cor.borda.forte", "cor.fundo.superficie", 3], ["cor.borda.forte", "cor.fundo.base", 3],
  ["cor.carimbo.tinta", "cor.fundo.base"], ["cor.carimbo.tinta", "cor.fundo.superficie"], ["cor.carimbo.borda", "cor.fundo.base", 3],
  ["cor.grafico.eixo", "cor.fundo.superficie"], ["cor.grafico.mediana", "cor.fundo.superficie", 3],
);
for (const e of ["cresceu", "encolheu", "estavel", "sem-dado"]) pares.push([`cor.variacao.${e}.texto`, `cor.variacao.${e}.fundo`], [`cor.variacao.${e}.texto`, "cor.fundo.superficie"], [`cor.variacao.${e}.borda`, `cor.variacao.${e}.fundo`, 1.3]);
for (const e of ["cresceu", "encolheu"]) pares.push([`cor.variacao.${e}.grafico`, "cor.fundo.superficie", 3]);
// ícone dentro da bolha (proposta Marcas, v1.1)
for (const e of ["cresceu", "encolheu"]) pares.push(["cor.texto.na-acao", `cor.variacao.${e}.grafico`, 3]);
for (const e of ["nao-exposta", "minima", "g1", "g2", "g3", "g4"]) pares.push([`cor.exposicao.${e}.texto`, `cor.exposicao.${e}.fundo`]);
for (const e of ["g2", "g3", "g4"]) pares.push([`cor.exposicao.${e}.grafico`, "cor.fundo.superficie", 3]);

// ---------- tema escuro: a carteira à noite. Só a camada de função muda. ----------
const c = "carteira-escuro", k = "capa-escuro", v = "carimbo-escuro", o = "ocre-escuro";
const escuro = {
  $description: "Mapa das Profissões no escuro: a carteira à noite. Só a camada de função muda.",
  cor: {
    $type: "color",
    fundo: { base: r(`${c}.1`), superficie: r(`${c}.2`), sutil: r(`${c}.3`), hover: r(`${c}.4`), pressionado: r(`${c}.5`), selecionado: r(`${k}.4`) },
    texto: { primario: r(`${c}.12`), secundario: r(`${c}.11`), desabilitado: r(`${c}.9`), "na-acao": r("papel.1"), link: r(`${k}.11`), marca: r(`${k}.11`) },
    borda: { padrao: r(`${c}.6`), interativa: r(`${c}.7`), forte: r(`${c}.8`) },
    acao: { primaria: r(`${k}.9`), "primaria-hover": r(`${k}.10`), "primaria-pressionada": r("capa.9"), foco: r(`${k}.11`), destrutiva: r(`${v}.10`) },
    carimbo: { tinta: r(`${v}.11`), borda: r(`${v}.9`) },
    variacao: {
      cresceu: { texto: r(`${k}.11`), fundo: r(`${k}.3`), borda: r(`${k}.7`), grafico: r(`${k}.9`) },
      encolheu: { texto: r(`${v}.11`), fundo: r(`${v}.3`), borda: r(`${v}.7`), grafico: r(`${v}.9`) },
      estavel: { texto: r(`${c}.11`), fundo: r(`${c}.3`), borda: r(`${c}.7`), grafico: r(`${c}.9`) },
      "sem-dado": { texto: r(`${c}.11`), fundo: r(`${c}.2`), borda: r(`${c}.7`), grafico: r(`${c}.7`) },
    },
    // no escuro a escala se inverte: mais exposta = mais clara (mais contraste com o fundo)
    exposicao: {
      "nao-exposta": { texto: r(`${c}.11`), fundo: r(`${c}.3`), grafico: r(`${c}.7`) },
      minima: { texto: r(`${o}.11`), fundo: r(`${o}.2`), grafico: r(`${o}.6`) },
      g1: { texto: r(`${o}.11`), fundo: r(`${o}.3`), grafico: r(`${o}.7`) },
      g2: { texto: r(`${o}.11`), fundo: r(`${o}.3`), grafico: r(`${o}.9`) },
      g3: { texto: r(`${o}.12`), fundo: r(`${o}.5`), grafico: r(`${o}.11`) },
      g4: { texto: r(`${o}.12`), fundo: r(`${o}.5`), grafico: r(`${o}.12`) },
    },
    grafico: { eixo: r(`${c}.11`), grade: r(`${c}.5`), mediana: r(`${v}.9`), bolha: r(`${c}.2`) },
  },
  sombra: { $type: "shadow", folha: sombra("#00000040", 1, 2), dica: sombra("#00000099", 8, 24, -6) },
};
writeFileSync(new URL("./tokens.escuro.json", import.meta.url), JSON.stringify(escuro, null, 2) + "\n");

t.$extensions = { prancha: { nome: "Mapa das Profissões", contraste: pares } };
writeFileSync(caminho, JSON.stringify(t, null, 2) + "\n");
console.log(`tokens.json: ${pares.length} pares de contraste declarados`);
