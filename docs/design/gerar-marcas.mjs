// Gera o board Marcas.dc.html (opções de ícone no lugar das bolhas) com as posições reais das 244 profissões.
import fs from "node:fs";
const [dadosPath, saida] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(dadosPath, "utf8"));

// Ícones de traço, grade 24 (conteúdo interno do <svg>)
const I = {
  // grandes grupos da COD (1º dígito)
  g1: '<path d="M10 3h4l-1 3 2 10-3 4-3-4 2-10z"/>', // dirigentes: gravata
  g2: '<path d="M4 19a2 2 0 012-2h14V3H6a2 2 0 00-2 2zM4 19a2 2 0 002 2h14v-4"/>', // ciências e intelectuais: livro
  g3: '<path d="M9 3h6v3H9zM7 4H5v17h14V4h-2M9 13l2 2 4-4"/>', // técnicos: prancheta
  g4: '<path d="M3 7h6l2 2h10v10H3z"/>', // apoio administrativo: pasta
  g5: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 016 0"/>', // serviços e comércio: sacola
  g6: '<path d="M12 21V11M12 11C12 7 9 5 5 5c0 4 3 6 7 6M12 14c0-3 3-5 7-5 0 3-3 5-7 5"/>', // agropecuária: broto
  g7: '<path d="M14 3l7 7-3 3-7-7zM12.5 8.5L3 18l3 3 9.5-9.5"/>', // ofícios: martelo
  g8: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3.5 10h6.5M14 10h6.5M12 14v7"/>', // operadores e motoristas: volante
  g9: '<path d="M12 3v10M6 13h12l1 8H5zM9 17v4M15 17v4"/>', // elementares: vassoura
  g0: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>', // militares e policiais: escudo
  // próprios, para as profissões destacadas
  codigo: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  terminal: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10l3 2-3 2M12 15h5"/>',
  estetoscopio: '<path d="M6 3v6a4 4 0 008 0V3M10 13v2a5 5 0 0010 0v-2"/><circle cx="20" cy="11" r="2"/>',
  quadro: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20l4-4 4 4M7 9h6M7 12h4"/>',
  volante: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M3.5 10h6.5M14 10h6.5M12 14v7"/>',
  moto: '<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.5 17h5l3-6h-4l-2-3H8M16.5 11L15 6h3"/>',
  tijolos: '<rect x="3" y="6" width="18" height="12"/><path d="M3 12h18M9 6v6M15 12v6"/>',
  broto: '<path d="M12 21V11M12 11C12 7 9 5 5 5c0 4 3 6 7 6M12 14c0-3 3-5 7-5 0 3-3 5-7 5"/>',
  balde: '<path d="M5 9h14l-2 11H7zM6 9a6 5 0 0112 0"/>',
  sacola: '<path d="M5 8h14l-1 12H6zM9 8a3 3 0 016 0"/>',
  agenda: '<rect x="5" y="4" width="14" height="17" rx="1"/><path d="M9 2v4M15 2v4M5 9h14M9 13h6M9 17h4"/>',
  fone: '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/><path d="M19 20a3 3 0 01-3 2h-3"/>',
  calculadora: '<rect x="6" y="3" width="12" height="18" rx="1"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>',
  balanca: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z"/>',
  cruz: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
  pasta: '<path d="M3 7h6l2 2h10v10H3z"/>',
  sino: '<path d="M4 18h16M6 18a6 6 0 0112 0M12 10V8M10 7h4"/>',
  dente: '<path d="M7 3C4 3 3 6 4 9s1 6 2 9 3 3 3 0l1-4h4l1 4c0 3 2 3 3 0s1-6 2-9-0-6-3-6c-2 0-3 1-5 1S9 3 7 3z"/>',
  raio: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  microfone: '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  grafico: '<path d="M4 4v16h16M8 15l4-5 3 3 5-6"/>',
  banco: '<path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
};
const GRUPO = { 0: "g0", 1: "g1", 2: "g2", 3: "g3", 4: "g4", 5: "g5", 6: "g6", 7: "g7", 8: "g8", 9: "g9" };
const NOME_GRUPO = { g1: "Dirigentes e gerentes", g2: "Profissionais das ciências e intelectuais", g3: "Técnicos de nível médio", g4: "Apoio administrativo", g5: "Serviços e comércio", g6: "Agropecuária", g7: "Construção e ofícios", g8: "Operadores e motoristas", g9: "Ocupações elementares", g0: "Policiais e bombeiros militares" };
const PROPRIO = {
  "2512": ["codigo", "Desenvolvedor de software"], "2514": ["terminal", "Programador"], "2211": ["estetoscopio", "Médico clínico"],
  "2341": ["quadro", "Professor (fundamental)"], "8322": ["volante", "Motorista (app/táxi)"], "8321": ["moto", "Motoboy"],
  "7112": ["tijolos", "Pedreiro"], "6111": ["broto", "Agricultor"], "9111": ["balde", "Serviço doméstico"], "5223": ["sacola", "Vendedor de loja"],
  "4120": ["agenda", "Secretária(o)"], "4222": ["fone", "Call center"], "2411": ["calculadora", "Contador"], "2611": ["balanca", "Advogado"],
  "2221": ["cruz", "Enfermeiro"], "4110": ["pasta", "Escriturário"], "4226": ["sino", "Recepcionista"], "2261": ["dente", "Dentista"],
  "7411": ["raio", "Eletricista"], "2642": ["microfone", "Jornalista"], "2413": ["grafico", "Analista financeiro"], "1346": ["banco", "Gerente de banco"],
  "2511": ["monitor", "Analista de sistemas"],
};
const DESTAQUE = ["2512", "2514", "2211", "8322", "7112", "6111", "9111", "5223", "4120", "4222", "2411", "2611", "4110"];

const corFundo = { cresceu: "var(--cor-variacao-cresceu-grafico)", encolheu: "var(--cor-variacao-encolheu-grafico)", estavel: "var(--cor-fundo-superficie)" };
const corIcone = { cresceu: "var(--cor-texto-na-acao)", encolheu: "var(--cor-texto-na-acao)", estavel: "var(--cor-variacao-estavel-texto)" };
const corSolta = { cresceu: "var(--cor-variacao-cresceu-grafico)", encolheu: "var(--cor-variacao-encolheu-grafico)", estavel: "var(--cor-variacao-estavel-texto)" };
const maxT = Math.max(...P.map((p) => p.trab));
const icone = (nome, cx, cy, s, cor, peso = 2) =>
  `<g transform="translate(${(cx - s / 2).toFixed(1)} ${(cy - s / 2).toFixed(1)}) scale(${(s / 24).toFixed(3)})" fill="none" stroke="${cor}" stroke-width="${peso}" stroke-linecap="round" stroke-linejoin="round" style="stroke: ${cor};">${I[nome]}</g>`;

function grafico({ W, H, modo, zoom }) {
  const m = { e: 52, d: 10, t: 10, b: 34 };
  const [x0, x1] = zoom ? [0.07, 0.42] : [0.05, 0.7];
  const [y0, y1] = zoom ? [Math.log(1100), Math.log(5500)] : [Math.log(500), Math.log(20000)];
  const X = (v) => m.e + ((v - x0) / (x1 - x0)) * (W - m.e - m.d);
  const Y = (v) => H - m.b - ((Math.log(v) - y0) / (y1 - y0)) * (H - m.t - m.b);
  const rMax = (W / 55) * (zoom ? 1.4 : 1);
  const raio = (p) => 2.5 + Math.sqrt(p.trab / maxT) * rMax;
  const tY = zoom ? [1200, 1500, 2000, 3000, 4000, 5000] : [600, 1000, 2000, 5000, 15000];
  const tX = zoom ? [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4] : [0.1, 0.3, 0.5, 0.7];
  const f = (v) => (v >= 1000 ? `R$ ${String(v / 1000).replace(".", ",")} mil` : `R$ ${v}`);
  let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="display: block;">`;
  s += `<defs><clipPath id="c-${modo}${zoom ? "z" : ""}"><rect x="${m.e}" y="${m.t}" width="${W - m.e - m.d}" height="${H - m.t - m.b}"/></clipPath></defs>`;
  for (const v of tY) s += `<path d="M${m.e} ${Y(v).toFixed(1)}H${W - m.d}" style="stroke: var(--cor-grafico-grade);"/><text x="${m.e - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" style="font: 11px var(--fonte-texto); fill: var(--cor-texto-secundario);">${f(v)}</text>`;
  for (const v of tX) s += `<path d="M${X(v).toFixed(1)} ${m.t}V${H - m.b}" style="stroke: var(--cor-grafico-grade);"/><text x="${X(v).toFixed(1)}" y="${H - m.b + 15}" text-anchor="middle" style="font: 11px var(--fonte-texto); fill: var(--cor-texto-secundario);">${String(v).replace(".", ",")}</text>`;
  s += `<path d="M${m.e} ${Y(2200).toFixed(1)}H${W - m.d}" style="stroke: var(--cor-grafico-mediana); stroke-width: 1.5; stroke-dasharray: 5 4;"/>`;
  s += `<path d="M${m.e} ${H - m.b}H${W - m.d}M${m.e} ${m.t}V${H - m.b}" style="stroke: var(--cor-grafico-eixo); stroke-width: 1.5;"/>`;
  s += `<g clip-path="url(#c-${modo}${zoom ? "z" : ""})">`;
  const ordem = [...P].sort((a, b) => b.trab - a.trab);
  const rotulos = [];
  for (const p of ordem) {
    const cx = X(p.expo), cy = Y(p.renda), r = raio(p);
    if (cx < m.e - 30 || cx > W + 30 || cy < -30 || cy > H + 30) continue;
    const grupo = GRUPO[p.cod[0]];
    const proprio = PROPRIO[p.cod]?.[0];
    const destacado = DESTAQUE.includes(p.cod);
    if (modo === "solto") {
      const s2 = Math.max(9, r * 1.9);
      s += icone(grupo, cx, cy, s2, corSolta[p.estado], 2.2);
      continue;
    }
    const estavel = p.estado === "estavel";
    s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" style="fill: ${corFundo[p.estado]}; stroke: ${estavel ? "var(--cor-variacao-estavel-grafico)" : "var(--cor-grafico-bolha)"}; stroke-width: ${estavel ? 1.5 : 1};"/>`;
    const nomeIcone = modo === "grupo" ? (zoom && proprio ? proprio : grupo) : destacado ? proprio : null;
    if (nomeIcone && r >= 6.5) s += icone(nomeIcone, cx, cy, r * 1.25, corIcone[p.estado], r < 10 ? 2.6 : 2.2);
    if ((modo === "destaque" && destacado) || (zoom && proprio)) rotulos.push([p, cx, cy, r]);
  }
  const caixas = [];
  const cruza = (c) => c.x < m.e || c.x + c.w > W - m.d || c.y < m.t || c.y + c.h > H - m.b || caixas.some((o) => c.x < o.x + o.w && c.x + c.w > o.x && c.y < o.y + o.h && c.y + c.h > o.y);
  rotulos.sort((a, b) => b[0].trab - a[0].trab);
  for (const [p, cx, cy, r] of rotulos) {
    const nome = PROPRIO[p.cod]?.[1] ?? p.nome;
    const w = nome.length * 6.3, h = 13;
    const op = [{ x: cx + r + 3, y: cy - h / 2, a: "start" }, { x: cx - r - 3 - w, y: cy - h / 2, a: "end" }, { x: cx - w / 2, y: cy - r - h - 1, a: "middle" }, { x: cx - w / 2, y: cy + r + 1, a: "middle" }];
    const ok = op.find((o) => !cruza({ x: o.x, y: o.y, w, h }));
    if (!ok) continue;
    caixas.push({ x: ok.x, y: ok.y, w, h });
    const tx = ok.a === "start" ? ok.x : ok.a === "end" ? ok.x + w : ok.x + w / 2;
    s += `<text x="${tx.toFixed(1)}" y="${(ok.y + 10).toFixed(1)}" text-anchor="${ok.a}" style="font: 700 11px var(--fonte-texto); fill: var(--cor-texto-primario); paint-order: stroke; stroke: var(--cor-fundo-superficie); stroke-width: 3px; stroke-linejoin: round;">${nome}</text>`;
  }
  s += "</g></svg>";
  return s;
}

const opcao = (letra, titulo, frase, svg, pros, contras, veredito, corVer) => `
      <article class="folha" style="display: flex; flex-direction: column; gap: 12px;">
        <div style="display: flex; align-items: baseline; gap: 10px;"><span class="codigo">${letra}</span><h3 class="h3">${titulo}</h3></div>
        <p class="p" style="font-size: 15px;">${frase}</p>
        <div style="border: 1px solid var(--cor-borda-padrao); border-radius: var(--raio-medio); background: var(--cor-fundo-superficie); padding: 8px 4px 4px;">${svg}</div>
        <ul class="lista">${pros.map((t) => `<li><span class="marca-sim" aria-hidden="true">+</span>${t}</li>`).join("")}${contras.map((t) => `<li><span class="marca-nao" aria-hidden="true">−</span>${t}</li>`).join("")}</ul>
        <span class="chip ${corVer}" style="align-self: flex-start;">${veredito}</span>
      </article>`;

const tile = (nome, rotulo, sub) => `
        <div class="tile"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color: var(--cor-texto-marca);">${I[nome]}</svg><span style="font-size: 13px; font-weight: 700; line-height: 1.25;">${rotulo}</span>${sub ? `<span class="meta" style="font-size: 12px;">${sub}</span>` : ""}</div>`;

const amostra = (estado, r, nome) => {
  const d = r * 2 + 8;
  const estavel = estado === "estavel";
  return `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true"><circle cx="${d / 2}" cy="${d / 2}" r="${r}" style="fill: ${corFundo[estado]}; stroke: ${estavel ? "var(--cor-variacao-estavel-grafico)" : "var(--cor-grafico-bolha)"}; stroke-width: ${estavel ? 1.5 : 1};"/>${r >= 6.5 ? icone(nome, d / 2, d / 2, r * 1.25, corIcone[estado], r < 10 ? 2.6 : 2.2) : ""}</svg>`;
};

const W = 360, H = 320;
const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Marcas do gráfico · Mapa das Profissões</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="tokens.css">
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;700&amp;family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&amp;family=Courier+Prime&amp;display=swap">
<style>
body{margin:0}
.raiz *{box-sizing:border-box;min-width:0}
.p{font-family:var(--fonte-texto);font-size:16px;line-height:1.5;margin:0;color:var(--cor-texto-primario)}
.meta{font-family:var(--fonte-texto);font-size:13px;line-height:1.4;margin:0;color:var(--cor-texto-secundario)}
.codigo{font-family:var(--fonte-mono);font-size:14px;color:var(--cor-texto-secundario)}
.h2{margin:0;font-family:var(--fonte-display);font-size:30px;font-weight:700;line-height:1.15;color:var(--cor-texto-marca)}
.h3{margin:0;font-family:var(--fonte-display);font-size:21px;font-weight:700;line-height:1.2;color:var(--cor-texto-primario)}
.folha{background:var(--cor-fundo-superficie);border:1px solid var(--cor-borda-padrao);border-radius:var(--raio-cartao);box-shadow:var(--sombra-folha);padding:20px}
.chip{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:var(--raio-pilula);font-family:var(--fonte-texto);font-size:14px;font-weight:700;border:1px solid}
.c-sim{background:var(--cor-variacao-cresceu-fundo);color:var(--cor-variacao-cresceu-texto);border-color:var(--cor-variacao-cresceu-borda)}
.c-talvez{background:var(--cor-variacao-estavel-fundo);color:var(--cor-variacao-estavel-texto);border-color:var(--cor-variacao-estavel-borda)}
.c-nao{background:var(--cor-variacao-encolheu-fundo);color:var(--cor-variacao-encolheu-texto);border-color:var(--cor-variacao-encolheu-borda)}
.lista{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;font-family:var(--fonte-texto);font-size:14px;line-height:1.4;color:var(--cor-texto-primario)}
.lista li{display:flex;gap:8px}
.marca-sim,.marca-nao{flex:none;width:18px;font-weight:700;text-align:center}
.marca-sim{color:var(--cor-variacao-cresceu-texto)}
.marca-nao{color:var(--cor-variacao-encolheu-texto)}
.tile{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px;border:1px solid var(--cor-borda-padrao);border-radius:var(--raio-medio);background:var(--cor-fundo-superficie);font-family:var(--fonte-texto);color:var(--cor-texto-primario)}
th,td{font-family:var(--fonte-texto);font-size:14px;text-align:left;padding:8px 10px;border-bottom:1px solid var(--cor-borda-padrao);vertical-align:middle;color:var(--cor-texto-primario)}
th{color:var(--cor-texto-secundario);font-size:13px}
</style>
</helmet>
<div class="raiz" style="box-sizing: border-box; width: 1440px; background: var(--cor-fundo-base); padding: 64px; display: flex; flex-direction: column; gap: 48px; font-family: var(--fonte-texto); color: var(--cor-texto-primario);">

  <header style="display: flex; flex-direction: column; gap: 12px; max-width: 980px;">
    <span class="codigo">MARCAS DO GRÁFICO · v1.1 · 02/12/2026</span>
    <h1 style="margin: 0; font-family: var(--fonte-display); font-size: 48px; font-weight: 800; line-height: 1.02; letter-spacing: -1px; color: var(--cor-texto-marca);">Ícones no lugar das bolhas</h1>
    <p class="p">Profissão não tem logo. Os símbolos que existem são de conselhos (CRM, OAB, CREA): têm dono, só cobrem as profissões regulamentadas e deixariam de fora a faxina, o motoboy e o agricultor. Por isso a proposta é de <strong>pictogramas próprios</strong>, de traço, no mesmo desenho dos ícones da interface.</p>
    <p class="p">O que não muda: <strong>área = trabalhadores</strong>, <strong>cor = cresceu, encolheu ou estável</strong>, posição = exposição × renda. O ícone só acrescenta “que tipo de trabalho é”. Os três gráficos abaixo usam as posições reais das 244 profissões.</p>
  </header>

  <section style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px;" aria-label="Três opções">
${opcao("A", "Selo do grupo", "Toda bolha leva o ícone do seu grande grupo da COD (10 ícones), quando ela tem espaço.", grafico({ W, H, modo: "grupo" }),
  ["Mostra onde cada tipo de trabalho fica: escritório à direita, campo e obra à esquerda", "Só 10 ícones para aprender, com legenda curta"],
  ["Na visão inteira, muitas bolhas ficam pequenas demais e o ícone some"], "Boa para a visão ampliada", "c-talvez")}
${opcao("B", "Selo só nas destacadas", "Bolhas lisas; só as 13 profissões rotuladas ganham ícone próprio, junto do nome.", grafico({ W, H, modo: "destaque" }),
  ["O olho acha as profissões conhecidas sem ler todos os nomes", "Não pesa: 231 bolhas continuam limpas"],
  ["O ícone não diz nada das outras 231"], "Recomendada para a visão inteira", "c-sim")}
${opcao("C", "Pictograma solto", "O ícone do grupo substitui o círculo, no tamanho e na cor da bolha.", grafico({ W, H, modo: "solto" }),
  ["O mais ilustrativo, parece infográfico"],
  ["Cada ícone tem área diferente: o tamanho deixa de medir trabalhadores", "“Estável” (contorno vazio) vira ícone cinza e se confunde com a grade", "Ícones sobrepostos viram ruído onde está mais cheio"], "Não recomendada", "c-nao")}
  </section>

  <section class="folha" style="display: flex; flex-direction: column; gap: 16px;" aria-labelledby="zoom-t">
    <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 24px;">
      <h2 id="zoom-t" class="h2">Proposta: B na visão inteira, A quando amplia</h2>
      <span class="meta">Zoom “Ampliar a parte cheia”: exposição 0,07–0,42 · renda R$ 1,1 mil–5,5 mil</span>
    </div>
    <p class="p" style="max-width: 900px;">Ampliado, as bolhas crescem e todas cabem um ícone: o do grupo, ou o próprio quando a profissão tem um. Assim o miolo cheio deixa de ser uma massa de círculos e vira “aqui é serviço e comércio, ali é obra”.</p>
    <div style="border: 1px solid var(--cor-borda-padrao); border-radius: var(--raio-medio); padding: 8px 4px 4px;">${grafico({ W: 1240, H: 560, modo: "grupo", zoom: true })}</div>
    <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: center;" class="meta">
      <span style="display: inline-flex; align-items: center; gap: 6px;">${amostra("cresceu", 9, "g5")} Cresceu</span>
      <span style="display: inline-flex; align-items: center; gap: 6px;">${amostra("encolheu", 9, "g9")} Encolheu</span>
      <span style="display: inline-flex; align-items: center; gap: 6px;">${amostra("estavel", 9, "g7")} Estável</span>
      <span>Ícone = grande grupo da COD, ou o da profissão quando ela tem um próprio.</span>
    </div>
  </section>

  <section style="display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 24px; align-items: start;">
    <div class="folha" style="display: flex; flex-direction: column; gap: 16px;">
      <h2 class="h2" style="font-size: 24px;">Os 10 grupos</h2>
      <p class="meta">1º dígito do código COD (IBGE). As forças armadas ficam fora do mapa; o 0 aqui são policiais e bombeiros militares.</p>
      <div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px;">
${["g1", "g2", "g3", "g4", "g5", "g6", "g7", "g8", "g9", "g0"].map((g) => tile(g, NOME_GRUPO[g], `COD ${g.slice(1)}`)).join("")}
      </div>
      <h2 class="h2" style="font-size: 24px; margin-top: 8px;">Ícones próprios (23)</h2>
      <p class="meta">Só para profissões grandes ou conhecidas, que aparecem rotuladas. O resto usa o ícone do grupo.</p>
      <div style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px;">
${Object.entries(PROPRIO).map(([cod, [n, rot]]) => tile(n, rot, cod)).join("")}
      </div>
    </div>
    <div class="folha" style="display: flex; flex-direction: column; gap: 16px;">
      <h2 class="h2" style="font-size: 24px;">Regras do selo</h2>
      <table style="border-collapse: collapse; width: 100%;">
        <thead><tr><th scope="col">Raio da bolha</th><th scope="col">Cresceu</th><th scope="col">Encolheu</th><th scope="col">Estável</th><th scope="col">Regra</th></tr></thead>
        <tbody>
          <tr><td class="codigo">&lt; 6,5 px</td><td>${amostra("cresceu", 5, "codigo")}</td><td>${amostra("encolheu", 5, "codigo")}</td><td>${amostra("estavel", 5, "codigo")}</td><td>Sem ícone: não daria para ler.</td></tr>
          <tr><td class="codigo">6,5–10 px</td><td>${amostra("cresceu", 8, "codigo")}</td><td>${amostra("encolheu", 8, "agenda")}</td><td>${amostra("estavel", 8, "fone")}</td><td>Ícone a 125% do raio, traço mais grosso (2,6).</td></tr>
          <tr><td class="codigo">10–18 px</td><td>${amostra("cresceu", 14, "codigo")}</td><td>${amostra("encolheu", 14, "agenda")}</td><td>${amostra("estavel", 14, "fone")}</td><td>Traço 2,2.</td></tr>
          <tr><td class="codigo">&gt; 18 px</td><td>${amostra("cresceu", 22, "balde")}</td><td>${amostra("encolheu", 22, "balde")}</td><td>${amostra("estavel", 22, "pasta")}</td><td>Igual; o ícone nunca passa de 60% do diâmetro.</td></tr>
        </tbody>
      </table>
      <p class="meta">Contraste medido: ícone claro (papel 1) sobre cresceu (capa 9) 9,05:1; sobre encolheu (carimbo 9) 4,6:1; ícone de estável (carteira 11) sobre a folha ≥ 4,5:1. Mínimo para ícone: 3:1.</p>
      <h3 class="h3" style="font-size: 18px; margin-top: 4px;">Faça</h3>
      <ul class="lista">
        <li><span class="marca-sim" aria-hidden="true">+</span>Manter a área do círculo como medida; o ícone mora dentro dele.</li>
        <li><span class="marca-sim" aria-hidden="true">+</span>Ícone sempre com o nome ao lado ou na dica; ícone sozinho não identifica profissão.</li>
        <li><span class="marca-sim" aria-hidden="true">+</span>Legenda dos 10 grupos acessível pela lista e pela dica, não só pela forma.</li>
      </ul>
      <h3 class="h3" style="font-size: 18px; margin-top: 4px;">Não faça</h3>
      <ul class="lista">
        <li><span class="marca-nao" aria-hidden="true">−</span>Logos de conselhos, sindicatos ou empresas (têm dono e excluem as profissões não regulamentadas).</li>
        <li><span class="marca-nao" aria-hidden="true">−</span>Emoji ou foto: muda de aparelho para aparelho e não escala até 6 px.</li>
        <li><span class="marca-nao" aria-hidden="true">−</span>Ícone que mude de tamanho pela forma (opção C): o leitor compara áreas.</li>
      </ul>
    </div>
  </section>
</div>
</x-dc>
</body>
</html>
`;
fs.writeFileSync(saida, html);
console.log("ok", html.length);
