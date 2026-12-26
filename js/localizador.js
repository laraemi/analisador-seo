// O navegador transforma o HTML em árvore, mas não diz em que linha cada tag estava.
// Este arquivo descobre a linha procurando as tags no texto original.

// Partes em que um "<img" é só texto (ou não faz parte da página): são trocadas por
// espaços, mantendo as quebras de linha para não bagunçar a contagem.
const TRECHOS_IGNORADOS =
  /<!--[\s\S]*?-->|(<(script|style|template|textarea|title|svg)\b[^>]*>)([\s\S]*?)(?=<\/\2\s*>)/gi;

const apagar = (texto) => texto.replace(/[^\n]/g, " ");

function esconderTrechosIgnorados(html) {
  return html.replace(TRECHOS_IGNORADOS, (tudo, abertura, _tag, conteudo) =>
    abertura ? abertura + apagar(conteudo) : apagar(tudo),
  );
}

/**
 * Prepara a busca de linhas de um HTML.
 * A função devolvida recebe o padrão da tag (ex.: "img" ou "h[1-6]") e quantas
 * tags o navegador encontrou. Se as contagens forem diferentes, devolve uma lista
 * vazia: é melhor não mostrar a linha do que mostrar a linha errada.
 */
export function criarLocalizador(html) {
  const texto = esconderTrechosIgnorados(html);

  return function linhasDaTag(padrao, quantidadeEsperada) {
    const linhas = [];
    let linha = 1;
    let posicao = 0;

    for (const achado of texto.matchAll(new RegExp(`<${padrao}(?=[\\s/>])`, "gi"))) {
      for (; posicao < achado.index; posicao++) {
        if (texto[posicao] === "\n") linha++;
      }
      linhas.push(linha);
    }

    return linhas.length === quantidadeEsperada ? linhas : [];
  };
}
