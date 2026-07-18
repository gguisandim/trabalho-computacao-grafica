import { Grid } from "./core/grid.js";

const canvas = document.querySelector("#gridCanvas");
const clearButton = document.querySelector("#clearButton");
const executeButton = document.querySelector("#executeButton");
const algorithmSelect = document.querySelector("#algorithm");
const parametersContainer = document.querySelector("#parameters");

if (
  !canvas ||
  !clearButton ||
  !executeButton ||
  !algorithmSelect ||
  !parametersContainer
) {
  throw new Error("A interface não foi carregada corretamente.");
}

const grid = new Grid(canvas);

grid.draw();

function renderParameters() {
  const selectedAlgorithm = algorithmSelect.value;

  if (selectedAlgorithm === "bresenham") {
    parametersContainer.innerHTML = `
      <div class="parameter-group">
        <label for="x1">X inicial</label>
        <input id="x1" type="number" min="-10" max="10" value="-5">
      </div>

      <div class="parameter-group">
        <label for="y1">Y inicial</label>
        <input id="y1" type="number" min="-10" max="10" value="-4">
      </div>

      <div class="parameter-group">
        <label for="x2">X final</label>
        <input id="x2" type="number" min="-10" max="10" value="6">
      </div>

      <div class="parameter-group">
        <label for="y2">Y final</label>
        <input id="y2" type="number" min="-10" max="10" value="5">
      </div>
    `;

    return;
  }

  parametersContainer.innerHTML =
    "<p>Parâmetros deste algoritmo ainda serão implementados.</p>";
}

algorithmSelect.addEventListener("change", renderParameters);

clearButton.addEventListener("click", () => {
  grid.clear();
});

executeButton.addEventListener("click", () => {
  console.log("Algoritmo selecionado:", algorithmSelect.value);
});

renderParameters();