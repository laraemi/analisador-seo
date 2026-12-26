import { JSDOM } from "jsdom";
import { analisar } from "../js/analisador.js";

export const analisarHtml = (html) => analisar(html, (texto) => new JSDOM(texto).window.document);

/** Monta uma página sem nenhum problema; cada teste troca só a parte que interessa. */
export function pagina({
  lang = ' lang="pt-BR"',
  titulo = "<title>Aulas de violão para iniciantes em Recife</title>",
  descricao = '<meta name="description" content="Aulas de violão para quem nunca tocou, com turmas pequenas, material incluído e uma aula de teste.">',
  viewport = '<meta name="viewport" content="width=device-width, initial-scale=1">',
  extra = "",
  corpo = '<h1>Aulas de violão</h1><img src="a.jpg" alt="Aluna afinando um violão" width="4" height="3">',
} = {}) {
  return `<!DOCTYPE html>\n<html${lang}>\n<head>\n${titulo}\n${descricao}\n${viewport}\n${extra}\n</head>\n<body>\n${corpo}\n</body>\n</html>`;
}

export const correcao = (analise, id) => analise.correcoes.find((c) => c.id === id);
export const passou = (analise, id) => analise.acertos.some((c) => c.id === id);
