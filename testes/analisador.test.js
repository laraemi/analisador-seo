import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NOTA_MAXIMA_COM_NOINDEX } from "../js/analisador.js";
import { EXEMPLO_COM_PROBLEMAS, EXEMPLO_CORRIGIDO } from "../js/exemplos.js";
import { REGRAS } from "../js/regras.js";
import { analisarHtml, correcao, pagina } from "./apoio.js";

describe("nota", () => {
  test("os pesos das regras somam 100", () => {
    assert.equal(REGRAS.reduce((soma, r) => soma + r.peso, 0), 100);
  });

  test("página sem problemas tira 100", () => {
    const analise = analisarHtml(pagina());
    assert.deepEqual(analise.correcoes, []);
    assert.equal(analise.nota, 100);
  });

  test("nunca mostra 100 quando ainda há o que corrigir", () => {
    const imagens = '<img src="a.jpg" alt="Violão" width="1" height="1">'.repeat(300);
    const analise = analisarHtml(pagina({ corpo: `<h1>A</h1>${imagens}<img src="b.jpg" alt="Sol">` }));
    assert.equal(analise.correcoes.length, 1);
    assert.equal(analise.nota, 99);
  });

  test("noindex limita a nota e aparece em primeiro lugar", () => {
    const extra = '<meta name="robots" content="NOINDEX, follow">';
    const analise = analisarHtml(pagina({ extra, titulo: "" }));
    assert.equal(analise.nota, NOTA_MAXIMA_COM_NOINDEX);
    assert.equal(analise.correcoes[0].id, "indexacao");
  });

  test("robots com index, follow não bloqueia a página", () => {
    const extra = '<meta name="robots" content="index, follow">';
    assert.equal(analisarHtml(pagina({ extra })).nota, 100);
  });

  test("as correções vêm da que mais tira pontos para a que menos tira", () => {
    const perdas = analisarHtml(EXEMPLO_COM_PROBLEMAS).correcoes.map((c) => c.pontosPerdidos);
    assert.deepEqual(perdas, [...perdas].sort((a, b) => b - a));
  });
});

describe("exemplos da tela", () => {
  test("o corrigido tira 100 e o com problemas fica abaixo de 50", () => {
    assert.equal(analisarHtml(EXEMPLO_CORRIGIDO).nota, 100);
    assert.ok(analisarHtml(EXEMPLO_COM_PROBLEMAS).nota < 50);
  });
});

describe("linhas", () => {
  test("mostra a linha de cada problema", () => {
    const analise = analisarHtml(EXEMPLO_COM_PROBLEMAS);
    const linhas = EXEMPLO_COM_PROBLEMAS.split("\n");
    assert.match(linhas[correcao(analise, "titulo").linhas[0] - 1], /<title>/);
    assert.match(linhas[correcao(analise, "ordem-cabecalhos").linhas[0] - 1], /<h3>/);
    assert.equal(correcao(analise, "alt").linhas.length, 2);
  });

  test("ignora tags dentro de comentários e scripts", () => {
    const corpo = `<!-- <img src="x">\n -->\n<script>const a = '<img src="y">';</script>\n<h1>A</h1>\n<img src="z">`;
    const html = pagina({ corpo });
    const analise = analisarHtml(html);
    const [linha] = correcao(analise, "alt").linhas;
    assert.match(html.split("\n")[linha - 1], /src="z"/);
  });

  test("não mostra linha quando não tem certeza de qual é", () => {
    const corpo = `<h1 data-modelo="<img src='x'>">A</h1>\n<img src="z">`;
    assert.deepEqual(correcao(analisarHtml(pagina({ corpo })), "alt").linhas, []);
  });
});

describe("entradas estranhas", () => {
  test("recusa texto sem tags", () => {
    assert.throws(() => analisarHtml("só um texto"), /nenhuma tag HTML/);
    assert.throws(() => analisarHtml(""), /nenhuma tag HTML/);
  });

  test("avisa quando é só um pedaço da página", () => {
    assert.match(analisarHtml("<p>Oi</p>").avisos[0], /pedaço da página/);
  });

  test("avisa quando o conteúdo depende de JavaScript", () => {
    const corpo = '<div id="app"></div><script src="app.js"></script>';
    assert.match(analisarHtml(pagina({ corpo })).avisos[0], /JavaScript/);
  });

  test("aguenta HTML quebrado", () => {
    const analise = analisarHtml("<html><head><title>Oi<body><h1>Sem fechar<img src=a");
    assert.ok(analise.nota >= 0 && analise.nota <= 100);
  });
});
