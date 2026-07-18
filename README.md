# Trabalho de Computação Gráfica

Aplicação local desenvolvida em HTML, CSS e JavaScript para a Avaliação III de Computação Gráfica.

## Identificação

- Guilherme da Silva Sandim — 202311140021

## Funcionalidades implementadas — Aluno 1

- Rasterização de reta com Bresenham, incluindo todos os octantes;
- círculo pelo algoritmo do ponto médio;
- elipse pelo algoritmo do ponto médio;
- curva de Bézier de grau 2;
- curva de Bézier de grau 3;
- rasterização das curvas de Bézier com Bresenham;
- polilinha com quatro ou mais vértices;
- translação de polígonos;
- rotação com ângulo e ponto de pivô;
- escala com fatores independentes em X e Y e ponto fixo.

Os resultados são apresentados em uma grade cartesiana com coordenadas inteiras de -10 até 10.

## Estrutura

```text
trabalho-computacao-grafica/
├── index.html
├── css/
│   └── style.css
└── js/
    ├── main.js
    ├── core/
    │   └── grid.js
    ├── algorithms/
    │   ├── bresenham.js
    │   ├── shapes.js
    │   ├── curves.js
    │   └── polyline.js
    └── transformations/
        └── transformations.js
```

## Como executar

1. Clone ou baixe o repositório.
2. Abra a pasta no Visual Studio Code.
3. Instale a extensão **Live Server**.
4. Abra o arquivo `index.html`.
5. Clique em **Go Live** ou em **Open with Live Server**.

Não é necessário instalar Node.js, Vite ou dependências externas.

## Como informar os vértices

Nos algoritmos de polilinha e transformação, use o formato:

```text
-4,-3; 2,-3; 3,2; -2,4
```

Cada par representa `x,y`, e os vértices são separados por ponto e vírgula.
