# Analisador de SEO

Você cola o HTML de uma página e recebe uma nota de 0 a 100, com o que corrigir no título, na descrição, nos cabeçalhos e nas imagens. Cada problema mostra a linha do código, quantos pontos tira e como resolver.

![Tela no computador: o HTML à esquerda, com as linhas com problema marcadas, e a nota 43 à direita](capturas/computador.png)

<img src="capturas/celular.png" width="300" alt="Tela no celular com a nota, o boletim por assunto e as primeiras correções">

## O que ele verifica

| Assunto | Verificações | Peso |
| --- | --- | --- |
| Título | existe, não é genérico, tem de 30 a 60 caracteres, é único | 23 |
| Descrição | existe, tem de 70 a 160 caracteres, é única | 17 |
| Cabeçalhos | um só `<h1>`, sem pular níveis, nenhum vazio | 22 |
| Imagens | texto alternativo que descreve a imagem, largura e altura | 20 |
| Página | idioma, ajuste ao celular, sem `noindex` | 18 |

- Uma verificação que não se aplica sai da conta. Página sem imagens não perde pontos por isso.
- Página com `noindex` pede para não aparecer na busca, então a nota não passa de 40.
- `alt=""` é aceito, porque é a forma correta de marcar uma imagem de enfeite.

As faixas de tamanho e os pesos são escolhas deste projeto, baseadas em recomendações comuns. Os buscadores não publicam limites oficiais, e uma nota alta não garante posição.

## Tecnologias

- HTML, CSS e JavaScript puro, sem framework
- `DOMParser`, do próprio navegador, para ler o HTML colado sem executar scripts
- Testes com o `node:test` e o jsdom, a única dependência (só de desenvolvimento)

## Como rodar

Precisa do [Node.js](https://nodejs.org) 22.13 ou mais novo.

```
npm start
```

Depois abra http://localhost:3000. Há dois exemplos prontos na tela para experimentar.

## Como testar

```
npm install
npm test
```

São 31 testes, que cobrem as regras, os limites de tamanho, o cálculo da nota, a localização das linhas e entradas estranhas, como HTML quebrado.

## Como está organizado

| Arquivo | Função |
| --- | --- |
| `js/regras.js` | as 13 verificações, cada uma com seu peso |
| `js/analisador.js` | lê a página, aplica as regras e calcula a nota |
| `js/localizador.js` | descobre em que linha está cada problema |
| `js/tela.js` | editor, resultado e botões |
| `servidor.js` | servidor simples para abrir o projeto no computador |

## Limites conhecidos

- Analisa só o HTML colado. Não mede velocidade, links de outros sites nem conteúdo montado depois por JavaScript.
- Quando não dá para ter certeza da linha de um problema, ela não aparece.

## Próximos passos

- Verificar as tags de compartilhamento em redes sociais (Open Graph)
- Comparar a nota de antes e depois das correções
- Baixar a correção em PDF

## Créditos

Fontes [Atkinson Hyperlegible](fontes/LICENCA-atkinson-hyperlegible.txt) e [Kalam](fontes/LICENCA-kalam.txt), com licença SIL Open Font License 1.1.
