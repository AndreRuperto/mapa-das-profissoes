import { I as ICONES, GRUPO, PROPRIO } from "./icones.js";
// Mapa das Profissões — site estático. Rotas: #/ (mapa), #/lista, #/p/<COD>, #/metodo.
const $ = (sel, el = document) => el.querySelector(sel);
const main = $("#conteudo");

// ---------- formato ----------
const nf = (casas = 0) => new Intl.NumberFormat("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const nota = (v) => (v == null ? "—" : nf(2).format(v));
const pct = (v, casas = 0) => `${nf(casas).format(v * 100)}%`;
const varpct = (v) => { const n = Math.round(v * 100); return `${n > 0 ? "+" : n < 0 ? "−" : ""}${nf(0).format(Math.abs(n))}%`; };
const reais = (v) => `R$ ${nf(0).format(v)}`;
function pessoas(n) {
  if (n >= 1e6) return `${nf(1).format(n / 1e6)} ${n >= 2e6 ? "milhões" : "milhão"}`;
  if (n >= 1e3) return `${nf(0).format(n / 1e3)} mil`;
  return nf(0).format(n);
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ---------- vocabulário ----------
const ESTADO = {
  cresceu: { palavra: "Cresceu", icone: '<path d="M12 19V5M5 12l7-7 7 7"/>' },
  encolheu: { palavra: "Encolheu", icone: '<path d="M12 5v14M5 12l7 7 7-7"/>' },
  estavel: { palavra: "Estável", icone: '<path d="M5 12h14"/>' },
};
const GRAD = {
  "nao-exposta": ["Não exposta", 0], minima: ["Exposição mínima", 1], g1: ["Exposta · gradiente 1", 2],
  g2: ["Exposta · gradiente 2", 3], g3: ["Exposta · gradiente 3", 4], g4: ["Exposta · gradiente 4", 5], subgrupo: ["Nota do subgrupo", 0],
};
const icone = (paths, tam = 16) => `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
function chipEstado(p, comNumero = true) {
  const e = ESTADO[p.estado];
  return `<span class="chip e-${p.estado}">${icone(e.icone, 14)}${e.palavra}${comNumero ? ` <span class="num">${varpct(p.var)}</span>` : ""}</span>`;
}
// Menos de 100 entrevistas em 2026: fica no mapa porque passava do mínimo em 2022 (senão a queda sumiria).
const chipPequena = (p) => (p.pequena ? `<span class="chip" style="background:var(--cor-variacao-sem-dado-fundo);color:var(--cor-variacao-sem-dado-texto);border-color:var(--cor-variacao-sem-dado-borda)">Amostra pequena</span>` : "");
const margem = (f) => `${varpct(f.variacao_ic95_min)} a ${varpct(f.variacao_ic95_max)}`;
function chipGrad(p) {
  const [palavra, n] = GRAD[p.gradiente];
  const barras = [0, 1, 2, 3, 4].map((i) => `<rect x="${2 + i * 4.4}" y="${17 - i * 3}" width="3" height="${5 + i * 3}" rx="0.5" ${i < n ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1"'}/>`).join("");
  return `<span class="chip x-${p.gradiente}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">${barras}</svg>${palavra}</span>`;
}

// ---------- tema ----------
// Sem escolha salva, segue o sistema; escolher o mesmo do sistema apaga a escolha e volta a segui-lo.
const sistemaEscuro = matchMedia("(prefers-color-scheme: dark)");
const temaAtual = () => document.documentElement.dataset.tema ?? (sistemaEscuro.matches ? "escuro" : "claro");
function pintarBotaoTema() {
  const b = $("#tema"), outro = temaAtual() === "escuro" ? "claro" : "escuro";
  b.innerHTML = icone(outro === "claro" ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>' : '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', 20);
  b.title = `Usar tema ${outro}`;
  b.setAttribute("aria-label", b.title);
}
$("#tema").addEventListener("click", () => {
  const novo = temaAtual() === "escuro" ? "claro" : "escuro";
  const igualAoSistema = novo === (sistemaEscuro.matches ? "escuro" : "claro");
  if (igualAoSistema) delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = novo;
  try { if (igualAoSistema) localStorage.removeItem("mapa:tema"); else localStorage.setItem("mapa:tema", novo); } catch { /* sem armazenamento: vale só nesta visita */ }
  pintarBotaoTema();
});
sistemaEscuro.addEventListener("change", pintarBotaoTema);
pintarBotaoTema();

// ---------- dados ----------
let P = [], POUCOS = [], R = null, PORCOD = new Map();
const estado = { zoom: null, filtro: "todas", eixoY: "renda", sel: "2512", busca: "", filtroLista: "todas", ordem: "trab" };

async function carregar() {
  const [p, poucos, r] = await Promise.all(["dados/profissoes.json", "dados/poucos.json", "dados/resumo.json"].map((u) => fetch(u).then((x) => x.json())));
  P = p; POUCOS = poucos; R = r;
  PORCOD = new Map(P.map((x) => [x.cod, x]));
}

// ---------- rotas ----------
function rota() {
  const h = location.hash.replace(/^#/, "") || "/";
  const m = h.match(/^\/p\/(\w+)/);
  let nome = "mapa";
  if (m) { nome = "ficha"; telaFicha(m[1]); }
  else if (h.startsWith("/lista")) { nome = "lista"; telaLista(); }
  else if (h.startsWith("/metodo")) { nome = "metodo"; telaMetodo(); }
  else telaMapa();
  document.querySelectorAll(".nav a").forEach((a) => (a.dataset.rota === nome ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  window.scrollTo(0, 0);
  if (rota.primeira) main.focus({ preventScroll: true });
  rota.primeira = true;
}
// O link de pular só leva o foco ao conteúdo: sem isso, o hash vira #conteudo e a rota cai no mapa.
$(".pular").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });

// ---------- tela: mapa ----------
const ROTULADAS = ["9111", "2512", "4120", "2211", "8322", "5223", "4110", "2411", "2514", "4222", "7112", "6111", "2611"];

function telaMapa() {
  document.title = "Mapa das Profissões · Quem a IA alcança no Brasil";
  const conta = { todas: P.length, cresceu: 0, encolheu: 0, estavel: 0 };
  P.forEach((p) => conta[p.estado]++);
  const fx = R.por_faixa;
  const muitoAlta = fx[3], baixa = fx[0];
  main.innerHTML = `
    <div class="abertura">
      <h1 class="manchete">Quem a IA alcança no Brasil</h1>
      <p class="p">Cada bolha é uma profissão: ${P.length} delas, com ${pct(R.cobertura_publicadas)} das ${pessoas(R.ocupados_atual)} de pessoas ocupadas. Mais à direita, mais tarefas que a IA generativa consegue fazer; mais acima, mais renda. A cor diz se a profissão ganhou ou perdeu gente desde 2022, antes do ChatGPT.</p>
    </div>
    <div class="carimbo">
      <p class="rotulo">O achado</p>
      <p class="p num">Somadas, as profissões mais expostas não encolheram até agora. Com exposição muito alta, <strong>${varpct(muitoAlta.variacao)}</strong> de trabalhadores desde 2022 (margem de ${margem(muitoAlta)}); com exposição baixa, <strong>${varpct(baixa.variacao)}</strong> (${margem(baixa)}). Entre as muito expostas há de tudo: programadores cresceram ${varpct(PORCOD.get("2514").var)}, e caixas de banco encolheram ${pct(Math.abs(PORCOD.get("4211").var))}.</p>
    </div>
    <div class="filtros" role="radiogroup" aria-label="Mostrar profissões" id="filtros">
      ${[["todas", "Todas"], ["cresceu", "Cresceram"], ["encolheu", "Encolheram"], ["estavel", "Estáveis"]].map(([v, t]) => `<button type="button" role="radio" class="filtro" data-v="${v}" aria-checked="${estado.filtro === v}">${t} · <span class="num">${conta[v]}</span></button>`).join("")}
    </div>
    <div class="mapa-grade">
      <figure class="grafico folha">
        <figcaption class="meta" style="display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:space-between;align-items:center">
          <span>Tamanho da bolha = número de trabalhadores. Passe o mouse ou toque para ver; clique para escolher. Arraste no gráfico para ampliar uma região.</span>
          <span class="filtros" role="radiogroup" aria-label="Eixo vertical" id="eixos">
            ${[["renda", "Renda"], ["var", "Variação desde 2022"]].map(([v, t]) => `<button type="button" role="radio" class="filtro" data-v="${v}" aria-checked="${estado.eixoY === v}" style="min-height:36px">${t}</button>`).join("")}
          </span>
          <span class="filtros" id="zoom-botoes">
            <button type="button" class="filtro" id="ampliar" aria-pressed="${!!estado.zoom}" style="min-height:36px">${icone('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6M11 8v6"/>', 16)}Ampliar a parte cheia</button>
            <button type="button" class="filtro" id="ver-tudo" style="min-height:36px"${estado.zoom ? "" : " hidden"}>Ver tudo</button>
          </span>
        </figcaption>
        <div class="grafico-area" id="area"><div class="dica" id="dica" hidden></div></div>
        <div class="legenda">
          <span><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="var(--cor-variacao-cresceu-grafico)"/></svg>Cresceu</span>
          <span><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="6" fill="var(--cor-variacao-encolheu-grafico)"/></svg>Encolheu</span>
          <span><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="var(--cor-fundo-superficie)" stroke="var(--cor-variacao-estavel-grafico)" stroke-width="2"/></svg>Estável (o intervalo de 95% cruza o zero)</span>
          <span class="meta">Ícone dentro da bolha: tipo de trabalho (grande grupo da COD ou a própria profissão); ao ampliar, aparece em todas.</span>
          <a href="#/lista" style="margin-left:auto">Prefere tabela? Ver a lista</a>
        </div>
      </figure>
      <section class="folha painel" aria-live="polite" id="painel"></section>
    </div>
    <section class="secao" aria-labelledby="faixas-t">
      <h2 class="t1" id="faixas-t">Por faixa de exposição</h2>
      <p class="p">Trabalhadores no 2º trimestre de 2026 e variação desde o 3º de 2022, somando as profissões de cada faixa da nota média da OIT.</p>
      <div class="faixas">${fx.map((f) => `
        <div class="folha faixa">
          <p class="meta">Exposição ${esc(f.faixa)}</p>
          <p class="grande num">${varpct(f.variacao)}</p>
          <p class="meta num">margem de erro (95%): ${margem(f)}</p>
          <p class="meta num">${pessoas(f.trabalhadores)} de pessoas · ${f.ocupacoes} profissões · renda mediana típica ${reais(f.renda_mediana_media)}</p>
        </div>`).join("")}
      </div>
      <p class="meta">A exposição anda junto com a renda (Spearman ${nf(2).format(R.correlacao_exposicao_renda_spearman)}) e só um pouco com o crescimento (${nf(2).format(R.correlacao_exposicao_variacao_spearman)}): até aqui, a queda não se concentra nas profissões mais expostas. Isso não prova que a IA criou ou tirou vagas; veja os <a href="#/metodo">limites do estudo</a>.</p>
    </section>`;

  main.querySelectorAll("#filtros .filtro").forEach((b) => b.addEventListener("click", () => { estado.filtro = b.dataset.v; telaMapa(); }));
  main.querySelectorAll("#eixos .filtro").forEach((b) => b.addEventListener("click", () => { estado.eixoY = b.dataset.v; estado.zoom = null; telaMapa(); }));
  $("#ampliar").addEventListener("click", () => {
    estado.zoom = estado.eixoY === "renda" ? { x0: 0.07, x1: 0.42, y0: Math.log(1100), y1: Math.log(5500) } : { x0: 0.07, x1: 0.42, y0: -0.35, y1: 0.45 };
    desenharGrafico();
  });
  $("#ver-tudo").addEventListener("click", () => { estado.zoom = null; desenharGrafico(); });
  desenharGrafico();
  painel();
}

function desenharGrafico() {
  const area = $("#area");
  const W = Math.max(300, area.clientWidth);
  const estreito = W < 560;
  const H = Math.round(estreito ? Math.max(560, W * 1.6) : Math.min(820, Math.max(460, W * 0.68)));
  const m = { e: estreito ? 50 : 64, d: 14, t: 14, b: 44 };
  const renda = estado.eixoY === "renda";
  const z = estado.zoom;
  const x0 = z ? z.x0 : 0.05, x1 = z ? z.x1 : 0.70;
  const [yLo, yHi] = z ? [z.y0, z.y1] : renda ? [Math.log(500), Math.log(20000)] : [-0.9, 1.3];
  const X = (v) => m.e + ((v - x0) / (x1 - x0)) * (W - m.e - m.d);
  const Xinv = (px) => x0 + ((px - m.e) / (W - m.e - m.d)) * (x1 - x0);
  const T = (v) => (renda ? Math.log(v) : v);
  const Y = (v) => {
    const t = z ? T(v) : renda ? Math.log(v) : Math.max(yLo, Math.min(yHi, v));
    return H - m.b - ((t - yLo) / (yHi - yLo)) * (H - m.t - m.b);
  };
  const Tinv = (py) => yLo + ((H - m.b - py) / (H - m.t - m.b)) * (yHi - yLo);
  const dentro = (v, lo, hi) => v >= lo - 1e-9 && v <= hi + 1e-9;
  const candY = renda ? [500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000, 15000, 20000] : [-0.75, -0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1.0, 1.25];
  let ticksY = candY.filter((v) => dentro(T(v), yLo, yHi));
  while (ticksY.length > (estreito ? 9 : 10)) ticksY = ticksY.filter((_, i) => i % 2 === 0);
  const rotY = (v) => (renda ? (v >= 1000 ? `R$ ${nf(v % 1000 ? 1 : 0).format(v / 1000)} mil` : `R$ ${v}`) : varpct(v));
  const passoX = x1 - x0 > 0.4 ? 0.1 : 0.05;
  const ticksX = [];
  for (let v = Math.ceil(x0 / passoX - 1e-9) * passoX; v <= x1 + 1e-9; v += passoX) ticksX.push(Math.round(v * 100) / 100);
  const maxT = Math.max(...P.map((p) => p.trab));
  const rMax = (estreito ? 13 : Math.min(20, W / 55)) * (z ? 1.25 : 1);
  const raio = (p) => 2.5 + Math.sqrt(p.trab / maxT) * rMax;
  const ref = renda ? R.renda_mediana_brasil : 0;
  const ordem = [...P].sort((a, b) => b.trab - a.trab); // grandes atrás

  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Gráfico de bolhas: exposição à IA no eixo horizontal, ${renda ? "renda mediana" : "variação de trabalhadores desde 2022"} no vertical. A lista completa está na página Todas as profissões.">`;
  ticksY.forEach((v) => { s += `<path class="grade" d="M${m.e} ${Y(v)}H${W - m.d}"/><text class="rot-eixo" x="${m.e - 6}" y="${Y(v) + 4}" text-anchor="end">${rotY(v)}</text>`; });
  ticksX.forEach((v) => { s += `<path class="grade" d="M${X(v)} ${m.t}V${H - m.b}"/><text class="rot-eixo" x="${X(v)}" y="${H - m.b + 16}" text-anchor="middle">${nf(passoX < 0.1 ? 2 : 1).format(v)}</text>`; });
  s += `<defs><clipPath id="recorte"><rect x="${m.e}" y="${m.t}" width="${W - m.e - m.d}" height="${H - m.t - m.b}"/></clipPath></defs><g clip-path="url(#recorte)">`;
  s += `<path class="mediana" d="M${m.e} ${Y(ref)}H${W - m.d}"/>`;
  const visiveis = [];
  for (const p of ordem) {
    const yv = renda ? p.renda : p.var;
    if (z && !(dentro(p.expo, x0, x1) && dentro(T(yv), yLo, yHi))) continue;
    visiveis.push(p);
    const apagada = estado.filtro !== "todas" && p.estado !== estado.filtro;
    const cx = X(p.expo), cy = Y(yv), r = raio(p);
    s += `<circle class="bolha ${p.estado}${apagada ? " apagada" : ""}${p.cod === estado.sel ? " realce" : ""}" data-cod="${p.cod}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>`;
    // marcas (board Marcas, v1.1): visão inteira só as destacadas com ícone próprio (B); ampliado, todas com o do grupo ou o próprio (A)
    const nomeIcone = z ? (PROPRIO[p.cod]?.[0] ?? GRUPO[p.cod[0]]) : ROTULADAS.includes(p.cod) ? PROPRIO[p.cod]?.[0] : null;
    if (nomeIcone && r >= 6.5) {
      const tam = r * 1.25;
      s += `<g class="icone-bolha ${p.estado}${apagada ? " apagada" : ""}" transform="translate(${(cx - tam / 2).toFixed(1)} ${(cy - tam / 2).toFixed(1)}) scale(${(tam / 24).toFixed(3)})" stroke-width="${r < 10 ? 2.6 : 2.2}">${ICONES[nomeIcone]}</g>`;
    }
  }
  s += `</g><rect id="selecao" class="selecao" x="0" y="0" width="0" height="0" visibility="hidden"/>`;
  s += `<path class="eixo" d="M${m.e} ${H - m.b}H${W - m.d}M${m.e} ${m.t}V${H - m.b}"/>`;
  s += `<text class="titulo-eixo" x="${(m.e + W - m.d) / 2}" y="${H - 6}" text-anchor="middle">${estreito ? "Exposição à IA (OIT, 0 a 1) →" : "Exposição à IA generativa → (nota média das tarefas, OIT, 0 a 1)"}</text>`;
  // rótulos sem sobreposição: tenta direita, esquerda, acima e abaixo; pula se não couber (o escolhido sempre entra)
  // ampliado: rotula também as maiores bolhas visíveis
  const extras = z ? [...visiveis].sort((a, b) => b.trab - a.trab).slice(0, estreito ? 10 : 24).map((p) => p.cod) : [];
  const rotular = [...new Set([estado.sel, ...(estreito && !z ? ROTULADAS.slice(0, 7) : ROTULADAS), ...extras])];
  const caixas = [];
  const medY = Y(ref);
  caixas.push({ x: W - m.d - 190, y: medY - 20, w: 190, h: 16 });
  const cruza = (c) => c.x < m.e || c.x + c.w > W - m.d || c.y < 0 || c.y + c.h > H - m.b || caixas.some((o) => c.x < o.x + o.w && c.x + c.w > o.x && c.y < o.y + o.h && c.y + c.h > o.y);
  for (const cod of rotular) {
    const p = PORCOD.get(cod);
    if (!p || (estado.filtro !== "todas" && p.estado !== estado.filtro)) continue;
    if (!dentro(p.expo, x0, x1) || !dentro(T(renda ? p.renda : p.var), yLo, yHi)) continue;
    const cx = X(p.expo), cy = Y(renda ? p.renda : p.var), r = raio(p);
    const w = p.nome.length * 6.8, h = 14;
    const opcoes = [
      { x: cx + r + 4, y: cy - h / 2, a: "start" }, { x: cx - r - 4 - w, y: cy - h / 2, a: "end" },
      { x: cx - w / 2, y: cy - r - h - 2, a: "middle" }, { x: cx - w / 2, y: cy + r + 2, a: "middle" },
    ];
    let ok = opcoes.find((o) => !cruza({ x: o.x, y: o.y, w, h }));
    if (!ok && cod === estado.sel) ok = opcoes[cx < W * 0.7 ? 0 : 1];
    if (!ok) continue;
    caixas.push({ x: ok.x, y: ok.y, w, h });
    const tx = ok.a === "start" ? ok.x : ok.a === "end" ? ok.x + w : ok.x + w / 2;
    s += `<text class="rot-bolha" x="${tx.toFixed(1)}" y="${(ok.y + 11).toFixed(1)}" text-anchor="${ok.a}">${esc(p.nome)}</text>`;
  }
  if (dentro(T(ref), yLo, yHi)) s += `<text class="rot-mediana" x="${W - m.d - 4}" y="${Y(ref) - 6}" text-anchor="end">${renda ? `mediana do Brasil, ${reais(ref)}` : "sem variação"}</text>`;
  s += "</svg>";
  const dica = $("#dica");
  const vt = $("#ver-tudo"), amp = $("#ampliar");
  if (vt) vt.hidden = !z;
  if (amp) amp.setAttribute("aria-pressed", String(!!z));
  area.innerHTML = s;
  area.appendChild(dica);

  const svg = $("svg", area);
  const mostrar = (ev) => {
    const c = ev.target.closest(".bolha");
    if (!c) { dica.hidden = true; return; }
    const p = PORCOD.get(c.dataset.cod);
    dica.innerHTML = `<strong>${esc(p.nome)}</strong>Exposição ${nota(p.expo)} · ${reais(p.renda)} · ${pessoas(p.trab)} pessoas<br>${ESTADO[p.estado].palavra} ${varpct(p.var)} desde 2022${p.pequena ? " · amostra pequena" : ""}`;
    dica.hidden = false;
    const caixa = area.getBoundingClientRect();
    const px = (ev.clientX ?? caixa.left + Number(c.getAttribute("cx"))) - caixa.left;
    const py = (ev.clientY ?? caixa.top + Number(c.getAttribute("cy"))) - caixa.top;
    const larg = dica.offsetWidth, alt = dica.offsetHeight;
    dica.style.left = `${Math.min(Math.max(4, px + 12), caixa.width - larg - 4)}px`;
    // acima do cursor; se ali estiver fora da tela (gráfico rolado) ou fora da área, vai para baixo do cursor
    const topoNaTela = caixa.top + py - alt - 12;
    const cabeAcima = topoNaTela >= 4 && py - alt - 12 >= 4;
    dica.style.top = `${cabeAcima ? py - alt - 12 : Math.min(py + 20, caixa.height - alt - 4)}px`;
  };
  svg.addEventListener("pointermove", mostrar);
  svg.addEventListener("pointerleave", () => { dica.hidden = true; });
  // arrastar com o mouse para ampliar
  const sel = $("#selecao", svg);
  let inicio = null, arrastou = false;
  const ponto = (ev) => { const b = svg.getBoundingClientRect(); return [(ev.clientX - b.left) * (W / b.width), (ev.clientY - b.top) * (H / b.height)]; };
  svg.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "mouse" || ev.button !== 0) return;
    inicio = ponto(ev); arrastou = false;
  });
  svg.addEventListener("pointermove", (ev) => {
    if (!inicio) return;
    const [px, py] = ponto(ev);
    if (Math.abs(px - inicio[0]) + Math.abs(py - inicio[1]) < 8) return;
    // captura só ao começar a arrastar (o pointerup chega mesmo fora do gráfico); antes, o clique na bolha não muda de alvo
    if (!arrastou) svg.setPointerCapture(ev.pointerId);
    arrastou = true; dica.hidden = true;
    sel.setAttribute("visibility", "visible");
    sel.setAttribute("x", Math.min(px, inicio[0])); sel.setAttribute("y", Math.min(py, inicio[1]));
    sel.setAttribute("width", Math.abs(px - inicio[0])); sel.setAttribute("height", Math.abs(py - inicio[1]));
  });
  const soltar = (ev) => {
    if (!inicio) return;
    const [px, py] = ponto(ev);
    const [ax, ay] = inicio;
    inicio = null;
    if (!arrastou || Math.abs(px - ax) < 20 || Math.abs(py - ay) < 20) { sel.setAttribute("visibility", "hidden"); return; }
    estado.zoom = { x0: Xinv(Math.min(px, ax)), x1: Xinv(Math.max(px, ax)), y0: Tinv(Math.max(py, ay)), y1: Tinv(Math.min(py, ay)) };
    desenharGrafico();
  };
  svg.addEventListener("pointerup", soltar);
  const cancelar = () => { inicio = null; sel.setAttribute("visibility", "hidden"); };
  svg.addEventListener("pointercancel", cancelar);
  svg.addEventListener("lostpointercapture", cancelar);
  svg.addEventListener("click", (ev) => {
    if (arrastou) { arrastou = false; return; }
    const c = ev.target.closest(".bolha");
    if (!c) return;
    estado.sel = c.dataset.cod;
    desenharGrafico();
    painel();
  });
}

function painel() {
  const p = PORCOD.get(estado.sel);
  const el = $("#painel");
  const vezes = p.renda / R.renda_mediana_brasil;
  el.innerHTML = `
    <div class="painel-topo"><h2 class="t2">${esc(p.nome)}</h2><span class="codigo">${p.cod}</span></div>
    <p class="p num">Exposição à IA: <strong>${nota(p.expo)}</strong> de 1.</p>
    <p class="meta num" style="color:var(--cor-texto-primario);font-size:15px">${reais(p.renda)} por mês (${nf(1).format(vezes)}× a mediana do Brasil) · ${pessoas(p.trab)} pessoas</p>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${chipEstado(p)}${chipGrad(p)}${chipPequena(p)}</div>
    <a class="btn btn-primario" href="#/p/${p.cod}" style="margin-top:4px">Ver a ficha de ${esc(p.nome)}</a>
    <label class="meta" for="escolha" style="margin-top:8px">Ou escolha outra profissão</label>
    <select id="escolha" class="campo-select" style="min-height:44px;font:inherit;padding:0 8px;border:1px solid var(--cor-borda-interativa);border-radius:var(--raio-medio);background:var(--cor-fundo-superficie);color:var(--cor-texto-primario)">
      ${[...P].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")).map((x) => `<option value="${x.cod}"${x.cod === p.cod ? " selected" : ""}>${esc(x.nome)}</option>`).join("")}
    </select>`;
  $("#escolha", el).addEventListener("change", (ev) => { estado.sel = ev.target.value; desenharGrafico(); painel(); $("#escolha").focus(); });
}

// ---------- tela: lista ----------
const ORDENS = {
  trab: ["Mais trabalhadores", (a, b) => b.trab - a.trab],
  expo_d: ["Mais expostas", (a, b) => b.expo - a.expo],
  expo_a: ["Menos expostas", (a, b) => a.expo - b.expo],
  var_d: ["Mais cresceram", (a, b) => b.var - a.var],
  var_a: ["Mais encolheram", (a, b) => a.var - b.var],
  renda: ["Maior renda", (a, b) => b.renda - a.renda],
  nome: ["A–Z", (a, b) => a.nome.localeCompare(b.nome, "pt-BR")],
};

function telaLista() {
  document.title = "Todas as profissões · Mapa das Profissões";
  main.innerHTML = `
    <div class="abertura">
      <h1 class="t1" style="font-size:clamp(28px,5vw,40px)">Todas as ${P.length} profissões</h1>
      <p class="p">Procure pelo nome, pelo código da ocupação (COD, do IBGE) ou pelo título em inglês da OIT. Entram as que tiveram pelo menos 100 entrevistas na PNAD em 2022 ou em 2026; quem caiu abaixo disso leva o aviso “amostra pequena”. As demais aparecem na busca, no fim, sem números.</p>
    </div>
    <div class="busca-barra">
      <div class="campo"><label for="q">Buscar profissão</label><input id="q" type="search" autocomplete="off" placeholder="Ex.: professor, 2512, nurse" value="${esc(estado.busca)}"></div>
      <div class="campo curto"><label for="fe">Desde 2022</label><select id="fe">${[["todas", "Todas"], ["cresceu", "Cresceram"], ["encolheu", "Encolheram"], ["estavel", "Estáveis"]].map(([v, t]) => `<option value="${v}"${estado.filtroLista === v ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div class="campo curto"><label for="ord">Ordenar</label><select id="ord">${Object.entries(ORDENS).map(([k, [t]]) => `<option value="${k}"${estado.ordem === k ? " selected" : ""}>${t}</option>`).join("")}</select></div>
    </div>
    <p class="meta" id="contagem" aria-live="polite"></p>
    <div class="folha tabela-rolagem" style="padding:0 var(--espaco-2)"><table>
      <thead><tr><th scope="col">Profissão</th><th scope="col" class="n">Exposição</th><th scope="col" class="n">Trabalhadores</th><th scope="col" class="n">Renda mediana</th><th scope="col">Desde 2022</th></tr></thead>
      <tbody id="linhas"></tbody>
    </table><div id="vazio"></div></div>`;
  const atualizar = () => {
    const q = semAcento(estado.busca.trim());
    const bate = (p) => !q || semAcento(`${p.nome} ${p.nome_cod} ${p.titulo_oit ?? ""} ${p.cod}`).includes(q);
    const lista = P.filter((p) => bate(p) && (estado.filtroLista === "todas" || p.estado === estado.filtroLista)).sort(ORDENS[estado.ordem][1]);
    const poucos = estado.filtroLista === "todas" && q ? POUCOS.filter((p) => semAcento(`${p.nome} ${p.cod}`).includes(q)) : [];
    $("#linhas").innerHTML = lista.map((p) => `<tr>
        <td><a href="#/p/${p.cod}">${esc(p.nome)}</a><br><span class="codigo" style="font-size:13px">${p.cod}</span></td>
        <td class="n">${nota(p.expo)}</td><td class="n">${pessoas(p.trab)}</td><td class="n">${reais(p.renda)}</td>
        <td>${chipEstado(p)}${p.pequena ? ` ${chipPequena(p)}` : ""}</td></tr>`).join("") +
      poucos.map((p) => `<tr><td>${esc(p.nome)}<br><span class="codigo" style="font-size:13px">${p.cod}</span></td><td colspan="4"><span class="chip" style="background:var(--cor-variacao-sem-dado-fundo);color:var(--cor-variacao-sem-dado-texto);border-color:var(--cor-variacao-sem-dado-borda)">${icone('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>', 14)}Sem dado</span> <span class="meta">${p.motivo === "oit" ? "sem nota de exposição na OIT" : `só ${p.amostra} entrevistas em 2026 e menos de 100 em 2022`}</span></td></tr>`).join("");
    $("#contagem").textContent = `${lista.length} ${lista.length === 1 ? "profissão" : "profissões"}${poucos.length ? ` e ${poucos.length} sem amostra suficiente` : ""}.`;
    $("#vazio").innerHTML = lista.length + poucos.length ? "" : `<div class="vazio"><p class="t2">Nenhuma profissão com “${esc(estado.busca)}”.</p><p class="meta">Tente outro nome, o código de 4 dígitos ou um título em inglês. As 431 ocupações do IBGE estão no arquivo de dados.</p></div>`;
  };
  $("#q").addEventListener("input", (e) => { estado.busca = e.target.value; atualizar(); });
  $("#fe").addEventListener("change", (e) => { estado.filtroLista = e.target.value; atualizar(); });
  $("#ord").addEventListener("change", (e) => { estado.ordem = e.target.value; atualizar(); });
  atualizar();
}

// ---------- tela: ficha ----------
function telaFicha(cod) {
  const p = PORCOD.get(cod);
  if (!p) {
    const pouco = POUCOS.find((x) => x.cod === cod);
    document.title = `${pouco ? pouco.nome : "Código não encontrado"} · Mapa das Profissões`;
    main.innerHTML = `<a class="voltar" href="#/lista">${icone('<path d="M15 18l-6-6 6-6"/>', 20)}Todas as profissões</a>
      <div class="vazio folha"><p class="t2">${pouco ? esc(pouco.nome) : `Código ${esc(cod)} não encontrado`}</p>
      <p class="meta">${!pouco ? "Confira o código na lista." : pouco.motivo === "oit" ? "Esta ocupação não tem nota de exposição na OIT (é o caso das forças armadas), por isso fica fora do mapa." : `A PNAD tem só ${pouco.amostra} entrevistas desta ocupação em 2026, e menos de 100 também em 2022; com tão pouca gente, a estimativa é instável e não publicamos.`}</p></div>`;
    return;
  }
  document.title = `${p.nome} · Mapa das Profissões`;
  estado.sel = p.cod;
  const e = ESTADO[p.estado];
  const vezes = p.renda / R.renda_mediana_brasil;
  const frase = p.estado === "cresceu" ? `a profissão cresceu <strong>${varpct(p.var)}</strong> desde 2022` : p.estado === "encolheu" ? `a profissão encolheu <strong>${varpct(p.var)}</strong> desde 2022` : `a profissão ficou estável desde 2022 (${varpct(p.var)}, dentro da margem de erro)`;
  const nivel = p.expo >= 0.5 ? "muito alta" : p.expo >= 0.4 ? "alta" : p.expo >= 0.25 ? "média" : "baixa";
  // intervalo de confiança
  const lo = Math.min(-0.3, p.var_min * 1.1), hi = Math.max(0.3, p.var_max * 1.1);
  const pos = (v) => `${(((v - lo) / (hi - lo)) * 100).toFixed(1)}%`;
  // Intervalo estreito (ex.: −90% a −76%): os rótulos abrem para fora, senão ficam um em cima do outro no celular.
  const fora = (p.var_max - p.var_min) / (hi - lo) < 0.16 ? [";transform:translateX(-85%)", ";transform:translateX(-15%)"] : ["", ""];
  const fundoIc = `var(--cor-variacao-${p.estado}-fundo)`, bordaIc = `var(--cor-variacao-${p.estado}-borda)`, pontoIc = p.estado === "estavel" ? "var(--cor-variacao-estavel-grafico)" : `var(--cor-variacao-${p.estado}-grafico)`;
  const tarefas = p.tarefas;
  const maxT = tarefas.length ? tarefas[0].nota : 0;
  const ligacao = { direto: "", ajuste: `Na PNAD, esta ocupação usa um código próprio (${p.cod}); ligamos ao ISCO ${p.isco} (${esc(p.titulo_oit)}).`, subgrupo: `O código ${p.cod} não tem nota própria na OIT; usamos a média do subgrupo ${p.isco}.` }[p.ligacao];

  main.innerHTML = `
    <a class="voltar" href="#/">${icone('<path d="M15 18l-6-6 6-6"/>', 20)}Voltar ao mapa</a>
    <div class="ficha-cabeca">
      <span class="codigo">COD ${p.cod} · ISCO-08 ${p.isco}</span>
      <h1 class="manchete" style="font-size:clamp(30px,5vw,44px);max-width:24ch">${esc(p.nome)}</h1>
      <p class="meta" style="font-size:14px">No IBGE: “${esc(p.nome_cod)}”${p.titulo_oit ? ` · Na OIT: “${esc(p.titulo_oit)}”` : ""}</p>
      <div class="chips">${chipGrad(p)}${chipEstado(p)}${chipPequena(p)}</div>
      ${p.pequena ? `<p class="p" style="max-width:70ch"><strong>Amostra pequena:</strong> a PNAD entrevistou ${nf(0).format(p.amostra)} pessoas desta profissão em 2026, contra ${nf(0).format(p.amostra_2022)} em 2022. Ela fica no mapa para a mudança não sumir, mas renda, informalidade e escolaridade são pouco precisas.</p>` : ""}
      ${p.obs ? `<p class="p" style="max-width:70ch"><strong>Atenção:</strong> ${esc(p.obs)}</p>` : ""}
    </div>
    <div class="carimbo"><p class="p num">A exposição à IA generativa é <strong>${nota(p.expo)}</strong> de 1 (${nivel}), e ${frase}.</p></div>
    <div class="numeros">
      <div class="folha"><p class="meta">Renda mediana</p><p class="grande">${reais(p.renda)}</p><p class="meta num">por mês · ${nf(1).format(vezes)}× a do Brasil</p></div>
      <div class="folha"><p class="meta">Trabalhadores</p><p class="grande">${pessoas(p.trab)}</p><p class="meta num">±${pessoas(1.96 * p.trab_ep)} (IC 95%)</p></div>
      <div class="folha"><p class="meta">Informais</p><p class="grande">${pct(p.informal)}</p><p class="meta num">Brasil: ${pct(R.pct_informal_brasil, 1)}</p></div>
      <div class="folha"><p class="meta">Com ensino superior</p><p class="grande">${pct(p.superior)}</p><p class="meta num">${pct(p.mulheres)} são mulheres · ${nf(0).format(p.horas)} h por semana</p></div>
    </div>
    <div class="ficha-grade">
      <section class="folha secao" aria-labelledby="var-t">
        <h2 id="var-t" class="t2">Trabalhadores desde 2022</h2>
        <p class="p num">De <strong>${pessoas(p.trab_2022)}</strong> no 3º trimestre de 2022 para <strong>${pessoas(p.trab)}</strong> no 2º de 2026.</p>
        <div class="ic" role="img" aria-label="Intervalo de 95%: de ${varpct(p.var_min)} a ${varpct(p.var_max)}; estimativa ${varpct(p.var)}">
          <div class="ic-linha"></div>
          <div class="ic-zero" style="left:${pos(0)}"></div>
          <div class="ic-faixa" style="left:${pos(p.var_min)};width:calc(${pos(p.var_max)} - ${pos(p.var_min)});background:${fundoIc};border-color:${bordaIc}"></div>
          <div class="ic-ponto" style="left:${pos(p.var)};background:${pontoIc}"></div>
        </div>
        <div class="ic-rotulos meta num" aria-hidden="true">
          <span style="left:${pos(p.var_min)}${fora[0]}">${varpct(p.var_min)}</span>
          <span style="left:${pos(p.var_max)}${fora[1]}">${varpct(p.var_max)}</span>
          ${p.var_min > 0.08 || p.var_max < -0.08 ? `<span style="left:${pos(0)}">0%</span>` : ""}
        </div>
        <p class="p">${chipEstado(p)}</p>
        <p class="meta">Faixa: intervalo de 95% pelo desenho amostral da PNAD (estrato e conglomerado). ${nf(0).format(p.amostra)} entrevistas em 2026 e ${nf(0).format(p.amostra_2022)} em 2022. ${p.estado === "estavel" ? "Como a faixa cruza o zero, não dá para dizer se cresceu ou encolheu." : `Mesmo no limite ${p.estado === "cresceu" ? "de baixo, cresceu" : "de cima, encolheu"}.`}</p>
      </section>
      <section class="folha secao" aria-labelledby="seg-t">
        <h2 id="seg-t" class="t2">Duas medidas de exposição</h2>
        <p class="p num"><strong>OIT (potencial técnico):</strong> ${nota(p.expo)}, média das notas das tarefas${p.expo_dp != null ? `; desvio entre as tarefas ${nota(p.expo_dp)}` : ""}.</p>
        <p class="p num"><strong>Anthropic (uso real do Claude):</strong> ${p.anthropic == null ? "sem equivalente na tabela do BLS." : `${nota(p.anthropic)}, parte das tarefas em que as pessoas já usam o Claude, medida nos EUA.`}</p>
        <p class="meta">São medidas diferentes, ligadas pela tabela de equivalência do BLS (ISCO-08 → SOC). Entre as ${P.length} profissões, concordam bastante (Spearman ${nf(2).format(R.correlacao_oit_anthropic_spearman)}). Nenhuma das duas é previsão de demissão.</p>
        ${ligacao ? `<p class="meta">${ligacao}</p>` : ""}
      </section>
    </div>
    <section class="folha secao" aria-labelledby="tar-t">
      <h2 id="tar-t" class="t2">O que a IA consegue fazer, tarefa por tarefa</h2>
      ${tarefas.length ? `<p class="meta">Nota de cada tarefa, de 0 a 1 (OIT, 2025), da mais exposta à menos. Texto original da ISCO-08, em inglês.</p>
      ${tarefas.map((t) => `<div class="tarefa"><div class="tarefa-linha"><span lang="en">${esc(t.texto)}</span><strong class="num">${nota(t.nota)}</strong></div><div class="barra"><div style="width:${Math.round(t.nota * 100)}%"></div></div></div>`).join("")}
      <p class="meta num">${tarefas.length} tarefas. ${maxT < 0.75 ? `Nenhuma passa de ${nota(maxT)}: a IA ajuda, mas não faz sozinha nenhuma tarefa inteira.` : "Há tarefas que a IA já consegue fazer quase por completo."}</p>`
      : `<p class="meta">Sem tarefas próprias: a nota vem da média do subgrupo.</p>`}
    </section>
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      <a class="btn btn-primario" href="#/lista">Comparar com outra profissão</a>
      <a class="btn btn-secundario" href="#/metodo">Como os números foram feitos</a>
    </div>`;
}

// ---------- tela: método ----------
function telaMetodo() {
  document.title = "Método · Mapa das Profissões";
  const lig = R.ligacoes, tot = Object.values(lig).reduce((a, b) => a + b, 0);
  main.innerHTML = `<article class="texto-longo">
    <h1 class="t1" style="font-size:clamp(28px,5vw,40px)">De onde vêm os números</h1>
    <p class="p">Este estudo cruza três fontes públicas para responder a uma pergunta: as profissões em que a IA generativa consegue fazer mais tarefas estão perdendo gente no Brasil? O código e os dados estão no repositório; cada número deste site sai de um script.</p>

    <h2>As fontes</h2>
    <ul>
      <li><strong>Empregos, renda e perfil:</strong> microdados da PNAD Contínua (IBGE), ${R.trimestre_atual} (${nf(0).format(R.amostra_atual)} pessoas ocupadas entrevistadas) e ${R.trimestre_antes}, o último trimestre inteiro antes do lançamento do ChatGPT (30/11/2022). Ocupação pelo código COD de 4 dígitos (V4010), próximo da ISCO-08. Renda: rendimento habitual do trabalho principal (VD4016).</li>
      <li><strong>Exposição à IA (potencial técnico):</strong> índice da OIT no Working Paper 140 (Gmyrek e outros, 2025). Cada tarefa da ISCO-08 recebe uma nota de 0 a 1; a nota da profissão é a média das tarefas. A OIT também agrupa as profissões em gradientes de exposição (de “não exposta” ao gradiente 4).</li>
      <li><strong>Exposição observada (segunda opinião):</strong> Anthropic Economic Index (job_exposure), a parte das tarefas de cada ocupação dos EUA (SOC) em que as pessoas já usam o Claude. Ligada à ISCO-08 pelas tabelas de equivalência do BLS (ISCO-08 → SOC 2010 → SOC 2018), com média quando um código tem vários pares.</li>
    </ul>

    <h2>Como foi feito</h2>
    <ol>
      <li>Pessoas ocupadas (VD4002 = 1), ponderadas pelo peso amostral do trimestre (V1028). Os totais batem com o SIDRA: ${pessoas(R.ocupados_atual)} de ocupados em 2026 e ${pessoas(R.ocupados_antes)} em 2022; informalidade de ${pct(R.pct_informal_brasil, 1)} em 2026 (conferido por teste automático).</li>
      <li>Ligação COD → ISCO-08: direta para ${pct(lig.direto / tot, 1)} dos ocupados; policiais e bombeiros militares (códigos próprios do IBGE) ligados aos civis equivalentes; códigos sem nota usam a média do subgrupo de 3 dígitos; forças armadas ficam fora.</li>
      <li>Informalidade no conceito do IBGE: empregados sem carteira (setor privado e doméstico), trabalhadores familiares auxiliares e conta própria ou empregadores sem CNPJ.</li>
      <li>Erro amostral pelo desenho da PNAD: variância por linearização, com estrato e UPA. A variação entre 2022 e 2026 tem intervalo de 95% pelo método delta no logaritmo da razão. “Cresceu” ou “encolheu” só quando o intervalo inteiro fica de um lado do zero; senão, “estável”.</li>
      <li>Só publicamos profissões com pelo menos ${R.n_minimo} entrevistas em 2022 ou em 2026: ${R.ocupacoes_publicadas} das ${R.ocupacoes_cod}, que somam ${pct(R.cobertura_publicadas)} dos ocupados. Olhar só 2026 esconderia as que encolheram; ${R.ocupacoes_amostra_pequena} delas têm hoje menos de ${R.n_minimo} entrevistas e levam o aviso “amostra pequena”.</li>
    </ol>

    <h2>O que os dados dizem</h2>
    <ul>
      <li>A exposição média do trabalhador brasileiro é ${nota(R.exposicao_media_ponderada)}. Mais da metade (${pessoas(R.trabalhadores_por_gradiente["Not Exposed"])} de pessoas) está em profissões “não expostas” pela régua da OIT.</li>
      <li>Profissões de exposição muito alta (nota ≥ 0,50) somaram ${varpct(R.por_faixa[3].variacao)} de trabalhadores desde 2022 (${margem(R.por_faixa[3])}); as de exposição baixa, ${varpct(R.por_faixa[0].variacao)} (${margem(R.por_faixa[0])}).</li>
      <li>A exposição cresce com a renda (Spearman ${nf(2).format(R.correlacao_exposicao_renda_spearman)}) e com a escolaridade: é um fenômeno de trabalho de escritório e de nível superior.</li>
      <li>As duas medidas de exposição concordam bastante (Spearman ${nf(2).format(R.correlacao_oit_anthropic_spearman)}).</li>
    </ul>

    <h2>Limites</h2>
    <ul>
      <li><strong>Exposição não é demissão.</strong> A nota mede o que a IA conseguiria fazer, não o que as empresas já automatizaram. Exposição pode virar ganho de produtividade, mudança de tarefas ou perda de vagas.</li>
      <li><strong>Correlação, não causa.</strong> Entre 2022 e 2026 o Brasil saiu da pandemia e o emprego subiu muito. Profissões de escritório podem ter crescido por outros motivos. Este estudo não isola o efeito da IA.</li>
      <li><strong>Dois trimestres, não uma série.</strong> Comparamos um retrato com outro. Profissões pequenas têm intervalos largos; por isso a maioria aparece como “estável”.</li>
      <li><strong>O Censo 2022 está no trimestre de comparação.</strong> A coleta começou em 1º de agosto de 2022. Entrevistadores de pesquisa (${varpct(PORCOD.get("4227").var)}) e técnicos de estatística (${varpct(PORCOD.get("3314").var)}) provavelmente caíram, em parte, porque ela acabou.</li>
      <li><strong>Tarefas pensadas fora do Brasil.</strong> A ISCO-08 descreve tarefas de forma internacional; a mesma profissão pode ter outra rotina aqui. O índice da Anthropic mede uso nos EUA.</li>
      <li><strong>Equivalências imperfeitas.</strong> COD → ISCO e ISCO → SOC não são um para um. Na OIT, a média publicada dos encanadores (7126) difere da média das suas tarefas; usamos a publicada.</li>
    </ul>

    <h2>Trabalho relacionado</h2>
    <p class="p">Um estudo próximo, com foco em informalidade, cruzou a mesma PNAD com o índice da OIT: <a href="https://github.com/coach-sarmelo/exposicao-ia-trabalho-informal-brasil">exposicao-ia-trabalho-informal-brasil</a>. Este mapa acrescenta a comparação com 2022, o erro amostral e a segunda medida de exposição.</p>

    <h2>Licença e atribuição</h2>
    <p class="p">Índice da OIT: Gmyrek, P. et al. (2025), <em>Generative AI and Jobs: A Refined Global Index of Occupational Exposure</em>, ILO Working Paper 140, licença CC BY 4.0. Esta é uma adaptação; a OIT não é responsável pelo conteúdo nem pela precisão dela, e opiniões aqui não são endossadas pela OIT. PNAD Contínua: IBGE, dados públicos. Anthropic Economic Index: dados públicos da Anthropic.</p>
  </article>`;
}

// ---------- início ----------
let redim;
window.addEventListener("resize", () => {
  clearTimeout(redim);
  redim = setTimeout(() => { if ($("#area")) desenharGrafico(); }, 150);
});
window.addEventListener("hashchange", rota);
carregar().then(rota).catch((err) => {
  main.innerHTML = `<div class="vazio folha"><p class="t2">Não deu para carregar os dados.</p><p class="meta">${esc(err.message)}. Abra o site por um servidor (ex.: <code>python -m http.server</code> na pasta site/).</p></div>`;
});
