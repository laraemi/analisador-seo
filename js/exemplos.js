// Páginas inventadas, para experimentar o analisador sem precisar de um site.

export const EXEMPLO_COM_PROBLEMAS = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Home</title>
  <meta name="description" content="Padaria do bairro.">
</head>
<body>
  <h1>Padaria Pão da Vila</h1>
  <img src="fachada.jpg">
  <p>Pães de fermentação natural, assados todos os dias
     a partir das seis da manhã.</p>

  <h3>Nossos pães</h3>
  <img src="pao1.jpg" alt="pao1.jpg" width="400" height="300">
  <img src="pao2.jpg" width="400" height="300">
  <p>Italiano, integral, de milho e de azeitona. Encomendas
     até as 18h do dia anterior.</p>

  <h1>Fale com a gente</h1>
  <h2></h2>
  <p>Rua das Flores, 100. Aberto de terça a domingo.</p>
</body>
</html>
`;

export const EXEMPLO_CORRIGIDO = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pães de fermentação natural | Padaria Pão da Vila</title>
  <meta name="description" content="Pães de fermentação natural assados todos os dias a partir das 6h. Veja os sabores, encomende até as 18h e retire no dia seguinte.">
  <link rel="canonical" href="https://paodavila.example/paes">
</head>
<body>
  <h1>Pães de fermentação natural</h1>
  <img src="fachada.jpg" alt="Fachada da padaria com mesas na calçada" width="800" height="450">
  <p>Assamos todos os dias a partir das seis da manhã.</p>

  <h2>Nossos pães</h2>
  <img src="pao1.jpg" alt="Pão italiano cortado ao meio" width="400" height="300">
  <img src="pao2.jpg" alt="Pão de milho saindo do forno" width="400" height="300">
  <p>Italiano, integral, de milho e de azeitona. Encomendas
     até as 18h do dia anterior.</p>

  <h2>Fale com a gente</h2>
  <p>Rua das Flores, 100. Aberto de terça a domingo.</p>
</body>
</html>
`;
