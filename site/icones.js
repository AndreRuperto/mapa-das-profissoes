// Ícones das marcas do gráfico (board Marcas da prancha, v1.1). Gerado de docs/design/gerar-marcas.mjs.
// Traço, grade 24. GRUPO: 1º dígito da COD → ícone do grande grupo. PROPRIO: ícone e nome curto das profissões destacadas.
export const I = {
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
export const GRUPO = { 0: "g0", 1: "g1", 2: "g2", 3: "g3", 4: "g4", 5: "g5", 6: "g6", 7: "g7", 8: "g8", 9: "g9" };
export const NOME_GRUPO = { g1: "Dirigentes e gerentes", g2: "Profissionais das ciências e intelectuais", g3: "Técnicos de nível médio", g4: "Apoio administrativo", g5: "Serviços e comércio", g6: "Agropecuária", g7: "Construção e ofícios", g8: "Operadores e motoristas", g9: "Ocupações elementares", g0: "Policiais e bombeiros militares" };
export const PROPRIO = {
  "2512": ["codigo", "Desenvolvedor de software"], "2514": ["terminal", "Programador"], "2211": ["estetoscopio", "Médico clínico"],
  "2341": ["quadro", "Professor (fundamental)"], "8322": ["volante", "Motorista (app/táxi)"], "8321": ["moto", "Motoboy"],
  "7112": ["tijolos", "Pedreiro"], "6111": ["broto", "Agricultor"], "9111": ["balde", "Serviço doméstico"], "5223": ["sacola", "Vendedor de loja"],
  "4120": ["agenda", "Secretária(o)"], "4222": ["fone", "Call center"], "2411": ["calculadora", "Contador"], "2611": ["balanca", "Advogado"],
  "2221": ["cruz", "Enfermeiro"], "4110": ["pasta", "Escriturário"], "4226": ["sino", "Recepcionista"], "2261": ["dente", "Dentista"],
  "7411": ["raio", "Eletricista"], "2642": ["microfone", "Jornalista"], "2413": ["grafico", "Analista financeiro"], "1346": ["banco", "Gerente de banco"],
  "2511": ["monitor", "Analista de sistemas"],
};
