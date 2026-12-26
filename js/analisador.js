import { criarLocalizador } from "./localizador.js";
import { REGRAS } from "./regras.js";

// Uma página com noindex não aparece na busca, por melhor que esteja o resto.
export const NOTA_MAXIMA_COM_NOINDEX = 40;

const MINIMO_DE_PALAVRAS = 30;
const HTML = "http://www.w3.org/1999/xhtml";

const limpar = (texto) => (texto ?? "").replace(/\s+/g, " ").trim();

/** Tira do documento só o que as regras precisam saber. */
function lerPagina(doc, html) {
  const linhasDaTag = criarLocalizador(html);

  const buscar = (seletor, padrao = seletor) => {
    // O SVG também tem uma tag <title>, que não é o título da página.
    const elementos = [...doc.querySelectorAll(seletor)].filter((e) => e.namespaceURI === HTML);
    const linhas = linhasDaTag(padrao, elementos.length);
    return elementos.map((elemento, i) => ({ elemento, linha: linhas[i] }));
  };

  const metas = buscar("meta").map(({ elemento, linha }) => ({
    nome: limpar(elemento.getAttribute("name")).toLowerCase(),
    texto: limpar(elemento.getAttribute("content")),
    linha,
  }));

  return {
    titulos: buscar("title").map(({ elemento, linha }) => ({
      texto: limpar(elemento.textContent), linha,
    })),
    descricoes: metas.filter((m) => m.nome === "description"),
    viewport: metas.find((m) => m.nome === "viewport"),
    bloqueio: metas.find((m) =>
      ["robots", "googlebot"].includes(m.nome) && /\b(noindex|none)\b/i.test(m.texto)),
    idioma: limpar(doc.documentElement.getAttribute("lang")),
    cabecalhos: buscar("h1, h2, h3, h4, h5, h6", "h[1-6]").map(({ elemento, linha }) => ({
      nivel: Number(elemento.localName[1]),
      texto: textoDoCabecalho(elemento),
      linha,
    })),
    imagens: buscar("img").map(({ elemento, linha }) => ({
      alt: elemento.hasAttribute("alt") ? limpar(elemento.getAttribute("alt")) : null,
      decorativa: elemento.getAttribute("aria-hidden") === "true" ||
        ["presentation", "none"].includes(elemento.getAttribute("role")),
      temDimensoes: elemento.hasAttribute("width") && elemento.hasAttribute("height"),
      linha,
    })),
    endereco: limpar(doc.querySelector('link[rel~="canonical" i]')?.getAttribute("href")),
  };
}

// Um <h1> que só tem o logotipo não está vazio: vale o texto alternativo da imagem.
function textoDoCabecalho(elemento) {
  const alts = [...elemento.querySelectorAll("img[alt]")].map((i) => i.getAttribute("alt"));
  return limpar([elemento.textContent, elemento.getAttribute("aria-label"), ...alts].join(" "));
}

function contarPalavras(doc) {
  const corpo = doc.body?.cloneNode(true);
  corpo?.querySelectorAll("script, style, noscript, template").forEach((e) => e.remove());
  return limpar(corpo?.textContent).split(" ").filter(Boolean).length;
}

function criarAvisos(doc, html) {
  const avisos = [];
  if (!/<(html|head|body)[\s>]/i.test(html)) {
    avisos.push("Isto parece só um pedaço da página. Cole o HTML inteiro para a nota fazer sentido.");
  }
  if (doc.querySelector("script") && contarPalavras(doc) < MINIMO_DE_PALAVRAS) {
    avisos.push("Quase não há texto no HTML. Se o conteúdo é montado por JavaScript, copie o HTML pela ferramenta Inspecionar do navegador.");
  }
  return avisos;
}

function situacao(aproveitamento) {
  if (aproveitamento === 1) return "certo";
  return aproveitamento === 0 ? "erro" : "atencao";
}

function montarBoletim(resultados) {
  return [...new Set(REGRAS.map((r) => r.grupo))].map((grupo) => {
    const doGrupo = resultados.filter((r) => r.grupo === grupo);
    const total = doGrupo.reduce((soma, r) => soma + r.peso, 0);
    const pontos = doGrupo.reduce((soma, r) => soma + r.peso * r.aproveitamento, 0);
    return { grupo, nota: total === 0 ? null : Math.floor((pontos / total) * 100) };
  });
}

/**
 * Analisa o HTML de uma página.
 * @param {string} html texto colado pela pessoa
 * @param {(html: string) => Document} lerHtml transforma texto em documento. No
 *   navegador é o DOMParser; nos testes, o jsdom.
 */
export function analisar(html, lerHtml) {
  if (!/<[a-z][^>]*>/i.test(html)) {
    throw new Error("Não encontrei nenhuma tag HTML no texto colado.");
  }

  const doc = lerHtml(html);
  const pagina = lerPagina(doc, html);

  // Regras que não se aplicam (ex.: alt em página sem imagens) saem da conta.
  const resultados = REGRAS
    .map(({ avaliar, ...regra }) => ({ ...regra, ...avaliar(pagina) }))
    .filter((r) => r.aproveitamento !== null)
    .map((r) => ({ ...r, situacao: situacao(r.aproveitamento) }));

  const total = resultados.reduce((soma, r) => soma + r.peso, 0);
  const pontos = resultados.reduce((soma, r) => soma + r.peso * r.aproveitamento, 0);
  // Arredonda para baixo: 100 só quando está tudo certo.
  const nota = Math.floor((pontos / total) * 100);
  const bloqueada = Boolean(pagina.bloqueio);

  const perdidos = (r) => (r.peso * (1 - r.aproveitamento) * 100) / total;

  return {
    nota: bloqueada ? Math.min(nota, NOTA_MAXIMA_COM_NOINDEX) : nota,
    bloqueada,
    avisos: criarAvisos(doc, html),
    boletim: montarBoletim(resultados),
    // Do que mais tira pontos para o que menos tira; o noindex vem sempre primeiro.
    correcoes: resultados
      .filter((r) => r.situacao !== "certo")
      .map((r) => ({ ...r, pontosPerdidos: perdidos(r) }))
      .sort((a, b) =>
        (b.id === "indexacao") - (a.id === "indexacao") || b.pontosPerdidos - a.pontosPerdidos),
    acertos: resultados.filter((r) => r.situacao === "certo"),
    previa: {
      titulo: pagina.titulos[0]?.texto ?? "",
      descricao: pagina.descricoes[0]?.texto ?? "",
      endereco: pagina.endereco,
    },
  };
}
