// Cada regra recebe a página já lida e devolve um resultado:
//   aproveitamento: de 0 (nada certo) a 1 (tudo certo), ou null se não se aplica
//   mensagem: o que foi encontrado
//   correcao: o que fazer (só quando há algo a corrigir)
//   linhas: onde está o problema no HTML colado

export const LIMITES = {
  titulo: { min: 30, max: 60 },
  descricao: { min: 70, max: 160 },
  alt: { max: 125 },
};

const TITULOS_GENERICOS = [
  "document", "documento", "untitled", "sem título", "home", "home page",
  "início", "página inicial", "index", "react app", "vite app",
];

const NAO_SE_APLICA = { aproveitamento: null };

const certo = (mensagem) => ({ aproveitamento: 1, mensagem, linhas: [] });

const problema = (aproveitamento, mensagem, correcao, linhas = []) => ({
  aproveitamento,
  mensagem,
  correcao,
  linhas: [...new Set(linhas.filter(Boolean))],
});

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function avaliarTamanho(texto, { min, max }, nome, dicaCurto, dicaLongo, linhas) {
  const tamanho = [...texto].length;
  if (tamanho < min) {
    return problema(0.6, `${nome} tem só ${plural(tamanho, "caractere", "caracteres")}.`,
      `${dicaCurto} Procure ficar entre ${min} e ${max} caracteres.`, linhas);
  }
  if (tamanho > max) {
    return problema(0.6, `${nome} tem ${tamanho} caracteres e pode aparecer cortado na busca.`,
      `${dicaLongo} Procure ficar entre ${min} e ${max} caracteres.`, linhas);
  }
  return certo(`${nome} tem ${tamanho} caracteres, um bom tamanho.`);
}

function regraTitulo({ titulos }) {
  const primeiro = titulos[0];
  if (!primeiro?.texto) {
    return problema(0, "A página não tem título.",
      "Coloque dentro do <head> uma tag <title> que diga o assunto da página.",
      [primeiro?.linha]);
  }
  if (TITULOS_GENERICOS.includes(primeiro.texto.toLowerCase())) {
    return problema(0.25, `O título "${primeiro.texto}" não diz do que a página trata.`,
      "Troque por um título com o assunto da página e o nome do site.", [primeiro.linha]);
  }
  return avaliarTamanho(primeiro.texto, LIMITES.titulo, "O título",
    "Conte mais sobre o assunto da página.", "Deixe o mais importante no começo e corte o resto.",
    [primeiro.linha]);
}

function regraTituloUnico({ titulos }) {
  if (titulos.length === 0) return NAO_SE_APLICA;
  if (titulos.length === 1) return certo("Há uma única tag <title>.");
  return problema(0, `Há ${titulos.length} tags <title> na página.`,
    "Deixe só uma. O navegador usa a primeira e ignora as outras.",
    titulos.slice(1).map((t) => t.linha));
}

function regraDescricao({ descricoes }) {
  const primeira = descricoes[0];
  if (!primeira?.texto) {
    return problema(0, "A página não tem descrição.",
      'Coloque no <head> uma tag <meta name="description" content="..."> com um resumo da página.',
      [primeira?.linha]);
  }
  return avaliarTamanho(primeira.texto, LIMITES.descricao, "O texto da descrição",
    "Explique o que a pessoa vai encontrar.", "Resuma: diga o principal na primeira frase.",
    [primeira.linha]);
}

function regraDescricaoUnica({ descricoes }) {
  if (descricoes.length === 0) return NAO_SE_APLICA;
  if (descricoes.length === 1) return certo("Há uma única descrição.");
  return problema(0, `Há ${descricoes.length} descrições na página.`,
    "Deixe só uma, para você decidir qual texto o buscador lê.",
    descricoes.slice(1).map((d) => d.linha));
}

function regraH1({ cabecalhos }) {
  const h1s = cabecalhos.filter((c) => c.nivel === 1);
  if (h1s.length === 0) {
    return problema(0, "A página não tem um título principal (<h1>).",
      "Coloque o assunto da página em um <h1>, no começo do conteúdo.");
  }
  if (h1s.length > 1) {
    return problema(0.5, `A página tem ${h1s.length} títulos principais (<h1>).`,
      "Deixe um <h1> para o assunto da página e use <h2> nas seções.",
      h1s.slice(1).map((c) => c.linha));
  }
  return certo("A página tem um único <h1>.");
}

function regraOrdemDosCabecalhos({ cabecalhos }) {
  if (cabecalhos.length === 0) return NAO_SE_APLICA;
  const saltos = cabecalhos
    .map((atual, i) => ({ atual, anterior: cabecalhos[i - 1] }))
    .filter(({ atual, anterior }) => anterior && atual.nivel > anterior.nivel + 1);
  if (saltos.length === 0) return certo("Os cabeçalhos seguem a ordem, sem pular níveis.");

  const { atual, anterior } = saltos[0];
  return problema(saltos.length === 1 ? 0.5 : 0,
    `Os cabeçalhos pulam de nível: depois de um <h${anterior.nivel}> vem um <h${atual.nivel}>.`,
    `Use <h${anterior.nivel + 1}> nesse ponto. Se a ideia era só mudar o tamanho da letra, faça isso no CSS.`,
    saltos.map((s) => s.atual.linha));
}

function regraCabecalhosVazios({ cabecalhos }) {
  if (cabecalhos.length === 0) return NAO_SE_APLICA;
  const vazios = cabecalhos.filter((c) => !c.texto);
  if (vazios.length === 0) return certo("Todos os cabeçalhos têm texto.");
  return problema(0, `${plural(vazios.length, "cabeçalho está vazio", "cabeçalhos estão vazios")}.`,
    "Escreva um texto ou apague a tag.", vazios.map((c) => c.linha));
}

function regraAlt({ imagens }) {
  if (imagens.length === 0) return NAO_SE_APLICA;
  const semAlt = imagens.filter((i) => i.alt === null && !i.decorativa);
  if (semAlt.length === 0) return certo('Todas as imagens têm o atributo "alt".');
  return problema(1 - semAlt.length / imagens.length,
    `${semAlt.length} de ${plural(imagens.length, "imagem", "imagens")} sem texto alternativo.`,
    'Descreva a imagem no atributo alt. Se ela for só enfeite, use alt="" (vazio).',
    semAlt.map((i) => i.linha));
}

const NOME_DE_ARQUIVO = /^\S+\.(jpe?g|png|gif|webp|svg|avif)$/i;
const ALT_GENERICO = /^(imagem|image|foto|img|banner|figura)\s*\d*$/i;

function regraQualidadeDoAlt({ imagens }) {
  const comTexto = imagens.filter((i) => i.alt);
  if (comTexto.length === 0) return NAO_SE_APLICA;
  const ruins = comTexto.filter((i) =>
    NOME_DE_ARQUIVO.test(i.alt) || ALT_GENERICO.test(i.alt) || [...i.alt].length > LIMITES.alt.max);
  if (ruins.length === 0) return certo("Os textos alternativos descrevem as imagens.");
  const exemplo = [...ruins[0].alt].slice(0, 40).join("");
  return problema(1 - ruins.length / comTexto.length,
    `${plural(ruins.length, "texto alternativo não ajuda", "textos alternativos não ajudam")} (ex.: "${exemplo}").`,
    `Diga o que aparece na imagem, em uma frase de até ${LIMITES.alt.max} caracteres.`,
    ruins.map((i) => i.linha));
}

function regraDimensoes({ imagens }) {
  if (imagens.length === 0) return NAO_SE_APLICA;
  const semTamanho = imagens.filter((i) => !i.temDimensoes);
  if (semTamanho.length === 0) return certo("As imagens informam largura e altura.");
  return problema(1 - semTamanho.length / imagens.length,
    `${semTamanho.length} de ${plural(imagens.length, "imagem", "imagens")} sem largura e altura.`,
    "Informe width e height na tag. Assim o conteúdo não pula enquanto a imagem carrega.",
    semTamanho.map((i) => i.linha));
}

function regraIdioma({ idioma }) {
  if (idioma) return certo(`O idioma da página está definido (${idioma}).`);
  return problema(0, "A página não informa o idioma.",
    'Use <html lang="pt-BR"> se o texto estiver em português do Brasil.');
}

function regraCelular({ viewport }) {
  if (!viewport) {
    return problema(0, "A página não está preparada para o celular.",
      'Coloque no <head>: <meta name="viewport" content="width=device-width, initial-scale=1">.');
  }
  if (!/width\s*=\s*device-width/i.test(viewport.texto)) {
    return problema(0.5, "A tag viewport não usa a largura do aparelho.",
      "Inclua width=device-width no content da tag viewport.", [viewport.linha]);
  }
  return certo("A página se ajusta à largura do aparelho.");
}

function regraIndexacao({ bloqueio }) {
  if (!bloqueio) return certo("Nada no HTML impede a página de aparecer na busca.");
  return problema(0, "A página pede para não aparecer na busca (noindex).",
    "Se ela deve ser encontrada, tire o noindex da tag meta robots.", [bloqueio.linha]);
}

export const REGRAS = [
  { id: "titulo", grupo: "Título", peso: 20, avaliar: regraTitulo },
  { id: "titulo-unico", grupo: "Título", peso: 3, avaliar: regraTituloUnico },
  { id: "descricao", grupo: "Descrição", peso: 15, avaliar: regraDescricao },
  { id: "descricao-unica", grupo: "Descrição", peso: 2, avaliar: regraDescricaoUnica },
  { id: "h1", grupo: "Cabeçalhos", peso: 12, avaliar: regraH1 },
  { id: "ordem-cabecalhos", grupo: "Cabeçalhos", peso: 7, avaliar: regraOrdemDosCabecalhos },
  { id: "cabecalhos-vazios", grupo: "Cabeçalhos", peso: 3, avaliar: regraCabecalhosVazios },
  { id: "alt", grupo: "Imagens", peso: 12, avaliar: regraAlt },
  { id: "qualidade-alt", grupo: "Imagens", peso: 4, avaliar: regraQualidadeDoAlt },
  { id: "dimensoes", grupo: "Imagens", peso: 4, avaliar: regraDimensoes },
  { id: "idioma", grupo: "Página", peso: 4, avaliar: regraIdioma },
  { id: "celular", grupo: "Página", peso: 6, avaliar: regraCelular },
  { id: "indexacao", grupo: "Página", peso: 8, avaliar: regraIndexacao },
];
