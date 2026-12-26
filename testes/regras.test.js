import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { analisarHtml, correcao, pagina, passou } from "./apoio.js";

const comTitulo = (texto) => analisarHtml(pagina({ titulo: `<title>${texto}</title>` }));
const comDescricao = (texto) =>
  analisarHtml(pagina({ descricao: `<meta name="description" content="${texto}">` }));
const comCorpo = (corpo) => analisarHtml(pagina({ corpo }));

describe("título", () => {
  test("ausente ou em branco é erro", () => {
    assert.equal(correcao(analisarHtml(pagina({ titulo: "" })), "titulo").situacao, "erro");
    assert.equal(correcao(comTitulo("   "), "titulo").situacao, "erro");
  });

  test("respeita os limites de 30 e 60 caracteres", () => {
    assert.equal(correcao(comTitulo("a".repeat(29)), "titulo").situacao, "atencao");
    assert.ok(passou(comTitulo("a".repeat(30)), "titulo"));
    assert.ok(passou(comTitulo("a".repeat(60)), "titulo"));
    assert.equal(correcao(comTitulo("a".repeat(61)), "titulo").situacao, "atencao");
  });

  test("genérico, como o Document do editor de código, perde mais pontos que um curto", () => {
    const generico = correcao(comTitulo("Document"), "titulo");
    const curto = correcao(comTitulo("Aulas de violão"), "titulo");
    assert.match(generico.mensagem, /não diz do que a página trata/);
    assert.ok(generico.pontosPerdidos > curto.pontosPerdidos);
  });

  test("repetido é apontado, mas o <title> de um SVG não conta", () => {
    const repetido = analisarHtml(pagina({ extra: "<title>Outro</title>" }));
    assert.ok(correcao(repetido, "titulo-unico"));
    assert.ok(passou(comCorpo("<h1>Oi</h1><svg><title>Ícone</title></svg>"), "titulo-unico"));
  });
});

describe("descrição", () => {
  test("ausente ou vazia é erro", () => {
    assert.equal(correcao(analisarHtml(pagina({ descricao: "" })), "descricao").situacao, "erro");
    assert.equal(correcao(comDescricao(""), "descricao").situacao, "erro");
  });

  test("respeita os limites de 70 e 160 caracteres", () => {
    assert.ok(correcao(comDescricao("a".repeat(69)), "descricao"));
    assert.ok(passou(comDescricao("a".repeat(70)), "descricao"));
    assert.ok(passou(comDescricao("a".repeat(160)), "descricao"));
    assert.ok(correcao(comDescricao("a".repeat(161)), "descricao"));
  });

  test("aceita o nome da meta em maiúsculas", () => {
    const html = pagina({ descricao: `<META NAME="Description" CONTENT="${"a".repeat(100)}">` });
    assert.ok(passou(analisarHtml(html), "descricao"));
  });

  test("repetida é apontada", () => {
    const extra = '<meta name="description" content="outra">';
    assert.ok(correcao(analisarHtml(pagina({ extra })), "descricao-unica"));
  });
});

describe("cabeçalhos", () => {
  test("sem h1 é erro; com dois é atenção", () => {
    assert.equal(correcao(comCorpo("<h2>Oi</h2>"), "h1").situacao, "erro");
    assert.equal(correcao(comCorpo("<h1>Oi</h1><h1>Tchau</h1>"), "h1").situacao, "atencao");
  });

  test("aponta quando pula nível, mas voltar vários níveis é permitido", () => {
    const pulou = correcao(comCorpo("<h1>A</h1><h3>B</h3>"), "ordem-cabecalhos");
    assert.match(pulou.mensagem, /<h1> vem um <h3>/);
    assert.ok(passou(comCorpo("<h1>A</h1><h2>B</h2><h3>C</h3><h2>D</h2>"), "ordem-cabecalhos"));
  });

  test("vazio é apontado, mas um h1 só com o logotipo vale o alt da imagem", () => {
    assert.ok(correcao(comCorpo("<h1>A</h1><h2> </h2>"), "cabecalhos-vazios"));
    assert.ok(passou(comCorpo('<h1><img src="l.svg" alt="Ateliê Sol"></h1>'), "cabecalhos-vazios"));
  });
});

describe("imagens", () => {
  test("cobra alt só de quem não tem o atributo; vazio é enfeite", () => {
    const analise = comCorpo('<h1>A</h1><img src="a.jpg"><img src="b.jpg" alt="">');
    assert.match(correcao(analise, "alt").mensagem, /^1 de 2 imagens/);
    assert.ok(passou(comCorpo('<h1>A</h1><img src="b.jpg" alt="">'), "alt"));
    assert.ok(passou(comCorpo('<h1>A</h1><img src="b.jpg" role="presentation">'), "alt"));
  });

  test("não aceita nome de arquivo, palavra genérica ou texto longo demais", () => {
    for (const alt of ["IMG_2031.jpg", "imagem 1", "Foto", "a".repeat(126)]) {
      assert.ok(correcao(comCorpo(`<h1>A</h1><img src="a.jpg" alt="${alt}">`), "qualidade-alt"), alt);
    }
    assert.ok(passou(comCorpo('<h1>A</h1><img src="a.jpg" alt="Foto da turma no palco">'), "qualidade-alt"));
  });

  test("pede largura e altura", () => {
    assert.ok(correcao(comCorpo('<h1>A</h1><img src="a.jpg" alt="Sol" width="3">'), "dimensoes"));
  });

  test("página sem imagens não perde pontos por isso", () => {
    const analise = comCorpo("<h1>Só texto</h1>");
    assert.equal(analise.nota, 100);
    assert.equal(analise.boletim.find((g) => g.grupo === "Imagens").nota, null);
  });
});

describe("página", () => {
  test("idioma ausente", () => {
    assert.ok(correcao(analisarHtml(pagina({ lang: "" })), "idioma"));
  });

  test("viewport ausente é erro; sem device-width é atenção", () => {
    assert.equal(correcao(analisarHtml(pagina({ viewport: "" })), "celular").situacao, "erro");
    const fixa = '<meta name="viewport" content="width=1024">';
    assert.equal(correcao(analisarHtml(pagina({ viewport: fixa })), "celular").situacao, "atencao");
  });
});
