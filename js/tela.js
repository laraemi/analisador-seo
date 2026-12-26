import { analisar, NOTA_MAXIMA_COM_NOINDEX } from "./analisador.js";
import { EXEMPLO_COM_PROBLEMAS, EXEMPLO_CORRIGIDO } from "./exemplos.js";
import { LIMITES } from "./regras.js";

const EXEMPLOS = { problemas: EXEMPLO_COM_PROBLEMAS, corrigido: EXEMPLO_CORRIGIDO };
const MAXIMO_DE_LINHAS_POR_ITEM = 5;

const porId = (id) => document.getElementById(id);
const campo = porId("html");
const numeros = porId("numeros");

let ultimaAnalise = null;

// O DOMParser só lê o HTML: não executa scripts nem carrega imagens da página colada.
const lerHtml = (texto) => new DOMParser().parseFromString(texto, "text/html");

/** Cria um elemento. O texto entra por textContent, então HTML colado nunca vira tag aqui. */
function criar(tag, { classe, texto } = {}, ...filhos) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  elemento.append(...filhos);
  return elemento;
}

/* ---------- Editor ---------- */

function desenharNumeros(linhasMarcadas = []) {
  const total = campo.value.split("\n").length;
  const marcadas = new Set(linhasMarcadas);
  const partes = [];
  for (let linha = 1; linha <= total; linha++) {
    partes.push(marcadas.has(linha) ? criar("mark", { texto: linha }) : String(linha), "\n");
  }
  numeros.replaceChildren(...partes);
  acompanharRolagem();
}

function acompanharRolagem() {
  numeros.style.transform = `translateY(${-campo.scrollTop}px)`;
}

function irParaLinha(numero) {
  const linhas = campo.value.split("\n");
  const inicio = linhas.slice(0, numero - 1).join("\n").length + (numero > 1 ? 1 : 0);
  const alturaDaLinha = parseFloat(getComputedStyle(campo).lineHeight);

  campo.focus({ preventScroll: true });
  campo.setSelectionRange(inicio, inicio + linhas[numero - 1].length);
  campo.scrollTo(0, (numero - 1) * alturaDaLinha - campo.clientHeight / 2);
  campo.scrollIntoView({ block: "nearest" });
}

/* ---------- Resultado ---------- */

function comentar({ nota, bloqueada, correcoes }) {
  if (bloqueada) {
    return `A página pede para não aparecer na busca, então a nota não passa de ${NOTA_MAXIMA_COM_NOINDEX}.`;
  }
  if (correcoes.length === 0) return "Tudo certo nos itens verificados.";
  const quantos = correcoes.length === 1 ? "Falta 1 correção" : `Faltam ${correcoes.length} correções`;
  if (nota >= 80) return `Está quase lá. ${quantos}.`;
  if (nota >= 50) return `Dá para melhorar bastante. ${quantos}.`;
  return `Precisa de atenção. ${quantos}. Comece pela primeira da lista.`;
}

function criarBotoesDeLinha(linhas) {
  const botoes = linhas.slice(0, MAXIMO_DE_LINHAS_POR_ITEM).map((linha) => {
    const botao = criar("button", { classe: "link", texto: `linha ${linha}` });
    botao.type = "button";
    botao.addEventListener("click", () => irParaLinha(linha));
    return botao;
  });
  const restantes = linhas.length - botoes.length;
  return restantes > 0 ? [...botoes, criar("span", { texto: `e mais ${restantes}` })] : botoes;
}

function criarCorrecao(item, bloqueada) {
  const erro = item.situacao === "erro";
  const detalhes = criar("div", { classe: "detalhes" }, ...criarBotoesDeLinha(item.linhas));
  if (!bloqueada) {
    // "menos de 1" evita mostrar "−0" em perdas pequenas.
    const pontos = Math.round(item.pontosPerdidos);
    detalhes.prepend(criar("span", {
      texto: pontos < 1 ? "tira menos de 1 ponto" : `tira ${pontos} ${pontos === 1 ? "ponto" : "pontos"}`,
    }));
  }

  return criar("li", {},
    criar("span", { classe: `marca ${item.situacao}-marca` },
      criar("span", { texto: erro ? "✗" : "!" }),
      criar("span", { classe: "so-leitor", texto: erro ? "Erro:" : "Atenção:" })),
    criar("div", {},
      criar("h4", { texto: item.mensagem }),
      criar("p", { texto: item.correcao }),
      detalhes));
}

function cortar(texto, maximo) {
  const letras = [...texto];
  return letras.length > maximo ? `${letras.slice(0, maximo).join("").trimEnd()}…` : texto;
}

function preencherPrevia({ titulo, descricao, endereco }) {
  const preencher = (id, texto, seFaltar) => {
    porId(id).textContent = texto || seFaltar;
    porId(id).classList.toggle("faltando", !texto);
  };
  preencher("previa-titulo", cortar(titulo, LIMITES.titulo.max), "Página sem título");
  preencher("previa-descricao", cortar(descricao, LIMITES.descricao.max),
    "Sem descrição: o buscador vai escolher um trecho da página.");
  porId("previa-endereco").textContent = endereco || "endereço da sua página";
}

function mostrar(analise) {
  porId("vazio").hidden = true;
  porId("correcao").hidden = false;
  porId("desatualizado").hidden = true;
  porId("copiado").textContent = "";

  porId("nota").textContent = analise.nota;
  porId("comentario").textContent = comentar(analise);
  porId("avisos").replaceChildren(
    ...analise.avisos.map((texto) => criar("p", { classe: "aviso", texto })));

  porId("boletim").replaceChildren(...analise.boletim.map(({ grupo, nota }) =>
    criar("div", {},
      criar("dt", { texto: grupo }),
      criar("dd", { texto: nota ?? "não há", classe: nota !== null && nota < 50 ? "baixa" : "" }))));

  porId("correcoes").replaceChildren(...(analise.correcoes.length
    ? analise.correcoes.map((item) => criarCorrecao(item, analise.bloqueada))
    : [criar("li", { classe: "sem-problemas", texto: "✓ Nada a corrigir." })]));

  preencherPrevia(analise.previa);

  porId("titulo-acertos").textContent = `O que já está certo (${analise.acertos.length})`;
  porId("acertos").replaceChildren(
    ...analise.acertos.map((item) => criar("li", { texto: item.mensagem })));

  desenharNumeros(analise.correcoes.flatMap((c) => c.linhas));

  // Reinicia o risco do círculo a cada correção.
  const nota = document.querySelector(".nota");
  nota.classList.remove("riscar");
  void nota.offsetWidth;
  nota.classList.add("riscar");
}

function corrigir() {
  porId("erro").textContent = "";
  try {
    ultimaAnalise = analisar(campo.value, lerHtml);
  } catch (erro) {
    porId("erro").textContent = campo.value.trim() ? erro.message : "Cole o HTML da página antes de corrigir.";
    campo.focus();
    return;
  }
  mostrar(ultimaAnalise);
  const titulo = porId("titulo-resultado");
  titulo.focus({ preventScroll: true });
  if (titulo.getBoundingClientRect().top > window.innerHeight * 0.6 || titulo.getBoundingClientRect().top < 0) {
    porId("resultado").scrollIntoView();
  }
}

function carregar(html) {
  campo.value = html;
  campo.scrollTo(0, 0);
  corrigir();
}

function escreverRelatorio({ nota, correcoes }) {
  const itens = correcoes.map((c, i) => {
    const onde = c.linhas.length ? ` (${c.linhas.length === 1 ? "linha" : "linhas"} ${c.linhas.join(", ")})` : "";
    return `${i + 1}. ${c.mensagem}${onde}\n   ${c.correcao}`;
  });
  return [`Nota de SEO: ${nota} de 100`, "", ...(itens.length ? itens : ["Nada a corrigir."])].join("\n");
}

/* ---------- Eventos ---------- */

porId("formulario").addEventListener("submit", (evento) => {
  evento.preventDefault();
  corrigir();
});

campo.addEventListener("scroll", acompanharRolagem);
campo.addEventListener("input", () => {
  desenharNumeros();
  porId("erro").textContent = "";
  porId("desatualizado").hidden = !ultimaAnalise;
});
campo.addEventListener("keydown", (evento) => {
  if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey)) corrigir();
});

document.querySelectorAll("[data-exemplo]").forEach((botao) =>
  botao.addEventListener("click", () => carregar(EXEMPLOS[botao.dataset.exemplo])));

porId("abrir").addEventListener("click", () => porId("arquivo").click());
porId("arquivo").addEventListener("change", async ({ target }) => {
  const [arquivo] = target.files;
  if (arquivo) carregar(await arquivo.text());
  target.value = ""; // permite abrir o mesmo arquivo de novo
});

porId("copiar").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(escreverRelatorio(ultimaAnalise));
    porId("copiado").textContent = "Copiada.";
  } catch {
    porId("copiado").textContent = "O navegador não deixou copiar.";
  }
});

desenharNumeros();
