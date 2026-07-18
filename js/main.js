import { Grid } from "./core/grid.js";
import { bresenham } from "./algorithms/bresenham.js";
import { midpointCircle, midpointEllipse } from "./algorithms/shapes.js";
import { quadraticBezier, cubicBezier } from "./algorithms/curves.js";
import { rasterizePolyline } from "./algorithms/polyline.js";
import {
  translatePoints,
  rotatePoints,
  scalePoints,
  roundPoints,
} from "./transformations/transformations.js";

const canvas = document.querySelector("#gridCanvas");
const clearButton = document.querySelector("#clearButton");
const executeButton = document.querySelector("#executeButton");
const algorithmSelect = document.querySelector("#algorithm");
const parametersContainer = document.querySelector("#parameters");
const statusElement = document.querySelector("#status");

if (
  !canvas ||
  !clearButton ||
  !executeButton ||
  !algorithmSelect ||
  !parametersContainer ||
  !statusElement
) {
  throw new Error("A interface não foi carregada corretamente.");
}

const grid = new Grid(canvas);

const COLORS = {
  result: "#dc2626",
  original: "#64748b",
  reference: "#16a34a",
  control: "#2563eb",
};

const pendingAlgorithms = new Set([
  "fill",
  "line-clipping",
  "polygon-clipping",
  "orthographic",
  "oblique",
  "perspective",
]);

function numberField({
  id,
  label,
  value,
  min = -10,
  max = 10,
  step = 1,
}) {
  return `
    <div class="parameter-group">
      <label for="${id}">${label}</label>
      <input
        id="${id}"
        type="number"
        value="${value}"
        min="${min}"
        max="${max}"
        step="${step}"
      />
    </div>
  `;
}

function verticesField(defaultValue) {
  return `
    <div class="parameter-group full-width">
      <label for="vertices">Vértices</label>
      <textarea id="vertices" spellcheck="false">${defaultValue}</textarea>
      <p class="parameter-help">
        Use o formato x,y; x,y; x,y. Exemplo: -4,-3; 2,-3; 3,2; -2,4.
      </p>
    </div>
  `;
}

function showStatus(message, type = "") {
  statusElement.textContent = message;
  statusElement.className = `status${type ? ` ${type}` : ""}`;
}

function readNumber(id, label) {
  const input = document.querySelector(`#${id}`);

  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`O campo ${label} não foi encontrado.`);
  }

  const value = Number(input.value);

  if (!Number.isFinite(value)) {
    throw new Error(`Informe um valor numérico válido para ${label}.`);
  }

  const minimum = input.min === "" ? null : Number(input.min);
  const maximum = input.max === "" ? null : Number(input.max);

  if (minimum !== null && value < minimum) {
    throw new Error(`${label} deve ser maior ou igual a ${minimum}.`);
  }

  if (maximum !== null && value > maximum) {
    throw new Error(`${label} deve ser menor ou igual a ${maximum}.`);
  }

  return value;
}

function readInteger(id, label) {
  const value = readNumber(id, label);

  if (!Number.isInteger(value)) {
    throw new Error(`${label} deve ser um número inteiro.`);
  }

  return value;
}

function readPoint(xId, yId, label) {
  return {
    x: readInteger(xId, `${label} — X`),
    y: readInteger(yId, `${label} — Y`),
  };
}

function parseVertices(minimumLength) {
  const input = document.querySelector("#vertices");

  if (!(input instanceof HTMLTextAreaElement)) {
    throw new Error("O campo de vértices não foi encontrado.");
  }

  const tokens = input.value
    .split(";")
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length < minimumLength) {
    throw new Error(
      `Informe pelo menos ${minimumLength} vértices separados por ponto e vírgula.`,
    );
  }

  return tokens.map((token, index) => {
    const coordinates = token.split(",").map((value) => value.trim());

    if (coordinates.length !== 2) {
      throw new Error(`O vértice ${index + 1} deve estar no formato x,y.`);
    }

    const x = Number(coordinates[0]);
    const y = Number(coordinates[1]);

    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      throw new Error(`O vértice ${index + 1} deve possuir coordenadas inteiras.`);
    }

    if (
      x < grid.minimum ||
      x > grid.maximum ||
      y < grid.minimum ||
      y > grid.maximum
    ) {
      throw new Error(
        `O vértice ${index + 1} deve estar entre ${grid.minimum} e ${grid.maximum}.`,
      );
    }

    return { x, y };
  });
}

function renderRasterResult(points, description, markers = []) {
  grid.clear();
  const visiblePoints = grid.drawPixels(points, COLORS.result);

  for (const marker of markers) {
    grid.drawMarker(marker.point, marker.color ?? COLORS.reference, marker.label);
  }

  const clippedPoints = points.length - visiblePoints;
  const clippingMessage =
    clippedPoints > 0
      ? ` ${clippedPoints} ponto(s) ficaram fora da área visível da grade.`
      : "";

  showStatus(
    `${description} ${visiblePoints} ponto(s) rasterizado(s) na grade.${clippingMessage}`,
    "success",
  );
}

function formatTransformedVertices(points) {
  return points
    .map(
      (point, index) =>
        `P${index + 1}'=(${point.x.toFixed(2)}, ${point.y.toFixed(2)})`,
    )
    .join("; ");
}

function drawTransformation(original, transformed, referencePoint, name) {
  const roundedOriginal = roundPoints(original);
  const roundedTransformed = roundPoints(transformed);
  const originalPixels = rasterizePolyline(roundedOriginal, true);
  const transformedPixels = rasterizePolyline(roundedTransformed, true);

  grid.clear();
  grid.drawPixels(originalPixels, COLORS.original, 0.48);
  const visibleResult = grid.drawPixels(transformedPixels, COLORS.result, 0.9);

  roundedOriginal.forEach((point, index) => {
    grid.drawMarker(point, COLORS.original, `P${index + 1}`);
  });

  roundedTransformed.forEach((point, index) => {
    grid.drawMarker(point, COLORS.control, `P${index + 1}'`);
  });

  if (referencePoint) {
    grid.drawMarker(referencePoint, COLORS.reference, "Ref.");
  }

  const outsideVertices = roundedTransformed.filter(
    (point) => !grid.isValidCoordinate(point.x, point.y),
  ).length;

  const outsideMessage =
    outsideVertices > 0
      ? ` ${outsideVertices} vértice(s) transformado(s) ficaram fora da grade.`
      : "";

  showStatus(
    `${name} concluída. ${visibleResult} ponto(s) do resultado visíveis. ${formatTransformedVertices(transformed)}${outsideMessage}`,
    "success",
  );
}

function renderParameters() {
  const selectedAlgorithm = algorithmSelect.value;

  if (pendingAlgorithms.has(selectedAlgorithm)) {
    parametersContainer.innerHTML = `
      <p class="pending-message">
        Este algoritmo pertence à parte do Aluno 2 e ainda não foi implementado.
      </p>
    `;
    executeButton.disabled = true;
    showStatus("Selecione um algoritmo da seção implementada pelo Aluno 1.");
    return;
  }

  executeButton.disabled = false;

  switch (selectedAlgorithm) {
    case "bresenham":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Informe os extremos da reta.</p>
        <div class="parameters-grid">
          ${numberField({ id: "x0", label: "Ponto inicial — X", value: -7 })}
          ${numberField({ id: "y0", label: "Ponto inicial — Y", value: -5 })}
          ${numberField({ id: "x1", label: "Ponto final — X", value: 8 })}
          ${numberField({ id: "y1", label: "Ponto final — Y", value: 6 })}
        </div>
      `;
      break;

    case "circle":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Algoritmo do ponto médio para círculo.</p>
        <div class="parameters-grid">
          ${numberField({ id: "centerX", label: "Centro — X", value: 0 })}
          ${numberField({ id: "centerY", label: "Centro — Y", value: 0 })}
          ${numberField({ id: "radius", label: "Raio", value: 6, min: 1, max: 10 })}
        </div>
      `;
      break;

    case "ellipse":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Algoritmo do ponto médio para elipse.</p>
        <div class="parameters-grid">
          ${numberField({ id: "centerX", label: "Centro — X", value: 0 })}
          ${numberField({ id: "centerY", label: "Centro — Y", value: 0 })}
          ${numberField({ id: "radiusX", label: "Raio em X", value: 7, min: 1, max: 10 })}
          ${numberField({ id: "radiusY", label: "Raio em Y", value: 4, min: 1, max: 10 })}
        </div>
      `;
      break;

    case "bezier2":
      parametersContainer.innerHTML = `
        <p class="parameter-help">P0 e P2 são os extremos; P1 é o ponto de controle.</p>
        <div class="parameters-grid">
          ${numberField({ id: "p0x", label: "P0 — X", value: -8 })}
          ${numberField({ id: "p0y", label: "P0 — Y", value: -5 })}
          ${numberField({ id: "p1x", label: "P1 controle — X", value: 0 })}
          ${numberField({ id: "p1y", label: "P1 controle — Y", value: 9 })}
          ${numberField({ id: "p2x", label: "P2 — X", value: 8 })}
          ${numberField({ id: "p2y", label: "P2 — Y", value: -4 })}
          ${numberField({ id: "steps", label: "Amostras", value: 100, min: 10, max: 500 })}
        </div>
      `;
      break;

    case "bezier3":
      parametersContainer.innerHTML = `
        <p class="parameter-help">P0 e P3 são os extremos; P1 e P2 são controles.</p>
        <div class="parameters-grid">
          ${numberField({ id: "p0x", label: "P0 — X", value: -9 })}
          ${numberField({ id: "p0y", label: "P0 — Y", value: -6 })}
          ${numberField({ id: "p1x", label: "P1 controle — X", value: -5 })}
          ${numberField({ id: "p1y", label: "P1 controle — Y", value: 9 })}
          ${numberField({ id: "p2x", label: "P2 controle — X", value: 5 })}
          ${numberField({ id: "p2y", label: "P2 controle — Y", value: -9 })}
          ${numberField({ id: "p3x", label: "P3 — X", value: 9 })}
          ${numberField({ id: "p3y", label: "P3 — Y", value: 6 })}
          ${numberField({ id: "steps", label: "Amostras", value: 150, min: 10, max: 500 })}
        </div>
      `;
      break;

    case "polyline":
      parametersContainer.innerHTML = `
        <p class="parameter-help">A polilinha deve possuir mais de três pontos.</p>
        ${verticesField("-8,-5; -5,5; 0,8; 6,4; 8,-6")}
        <div class="checkbox-group">
          <input id="closed" type="checkbox" />
          <label for="closed">Fechar a polilinha ligando o último ponto ao primeiro</label>
        </div>
      `;
      break;

    case "translation":
      parametersContainer.innerHTML = `
        <p class="parameter-help">O polígono original aparece em cinza e o resultado em vermelho.</p>
        ${verticesField("-7,-5; -2,-5; -2,-1; -7,-1")}
        <div class="parameters-grid">
          ${numberField({ id: "deltaX", label: "Deslocamento em X", value: 5, min: -20, max: 20 })}
          ${numberField({ id: "deltaY", label: "Deslocamento em Y", value: 5, min: -20, max: 20 })}
        </div>
      `;
      break;

    case "rotation":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Ângulos positivos giram no sentido anti-horário.</p>
        ${verticesField("-5,-3; 1,-3; 1,2; -5,2")}
        <div class="parameters-grid">
          ${numberField({ id: "angle", label: "Ângulo em graus", value: 45, min: -360, max: 360, step: 1 })}
          ${numberField({ id: "pivotX", label: "Pivô — X", value: 0 })}
          ${numberField({ id: "pivotY", label: "Pivô — Y", value: 0 })}
        </div>
      `;
      break;

    case "scale":
      parametersContainer.innerHTML = `
        <p class="parameter-help">O ponto fixo permanece imóvel durante a escala.</p>
        ${verticesField("-3,-2; 2,-2; 2,2; -3,2")}
        <div class="parameters-grid">
          ${numberField({ id: "factorX", label: "Fator em X", value: 1.5, min: -5, max: 5, step: 0.1 })}
          ${numberField({ id: "factorY", label: "Fator em Y", value: 2, min: -5, max: 5, step: 0.1 })}
          ${numberField({ id: "fixedX", label: "Ponto fixo — X", value: 0 })}
          ${numberField({ id: "fixedY", label: "Ponto fixo — Y", value: 0 })}
        </div>
      `;
      break;

    default:
      parametersContainer.innerHTML = "";
  }

  showStatus("Parâmetros carregados. Clique em Executar para visualizar.");
}

function executeSelectedAlgorithm() {
  const selectedAlgorithm = algorithmSelect.value;

  switch (selectedAlgorithm) {
    case "bresenham": {
      const start = readPoint("x0", "y0", "Ponto inicial");
      const end = readPoint("x1", "y1", "Ponto final");
      const points = bresenham(start.x, start.y, end.x, end.y);

      renderRasterResult(points, "Reta de Bresenham concluída.", [
        { point: start, label: "A" },
        { point: end, label: "B", color: COLORS.control },
      ]);
      break;
    }

    case "circle": {
      const center = readPoint("centerX", "centerY", "Centro");
      const radius = readInteger("radius", "Raio");
      const points = midpointCircle(center.x, center.y, radius);

      renderRasterResult(points, "Círculo rasterizado.", [
        { point: center, label: "C" },
      ]);
      break;
    }

    case "ellipse": {
      const center = readPoint("centerX", "centerY", "Centro");
      const radiusX = readInteger("radiusX", "Raio em X");
      const radiusY = readInteger("radiusY", "Raio em Y");
      const points = midpointEllipse(center.x, center.y, radiusX, radiusY);

      renderRasterResult(points, "Elipse rasterizada.", [
        { point: center, label: "C" },
      ]);
      break;
    }

    case "bezier2": {
      const p0 = readPoint("p0x", "p0y", "P0");
      const p1 = readPoint("p1x", "p1y", "P1");
      const p2 = readPoint("p2x", "p2y", "P2");
      const steps = readInteger("steps", "Amostras");
      const controlPixels = rasterizePolyline([p0, p1, p2], false);
      const curvePoints = quadraticBezier(p0, p1, p2, steps);

      grid.clear();
      grid.drawPixels(controlPixels, COLORS.original, 0.32);
      const visiblePoints = grid.drawPixels(curvePoints, COLORS.result);
      grid.drawMarker(p0, COLORS.reference, "P0");
      grid.drawMarker(p1, COLORS.control, "P1");
      grid.drawMarker(p2, COLORS.reference, "P2");
      showStatus(
        `Bézier de grau 2 concluída e rasterizada com Bresenham. ${visiblePoints} ponto(s) visíveis.`,
        "success",
      );
      break;
    }

    case "bezier3": {
      const p0 = readPoint("p0x", "p0y", "P0");
      const p1 = readPoint("p1x", "p1y", "P1");
      const p2 = readPoint("p2x", "p2y", "P2");
      const p3 = readPoint("p3x", "p3y", "P3");
      const steps = readInteger("steps", "Amostras");
      const controlPixels = rasterizePolyline([p0, p1, p2, p3], false);
      const curvePoints = cubicBezier(p0, p1, p2, p3, steps);

      grid.clear();
      grid.drawPixels(controlPixels, COLORS.original, 0.32);
      const visiblePoints = grid.drawPixels(curvePoints, COLORS.result);
      grid.drawMarker(p0, COLORS.reference, "P0");
      grid.drawMarker(p1, COLORS.control, "P1");
      grid.drawMarker(p2, COLORS.control, "P2");
      grid.drawMarker(p3, COLORS.reference, "P3");
      showStatus(
        `Bézier de grau 3 concluída e rasterizada com Bresenham. ${visiblePoints} ponto(s) visíveis.`,
        "success",
      );
      break;
    }

    case "polyline": {
      const vertices = parseVertices(4);
      const closedInput = document.querySelector("#closed");
      const closed =
        closedInput instanceof HTMLInputElement && closedInput.checked;
      const points = rasterizePolyline(vertices, closed);
      const markers = vertices.map((point, index) => ({
        point,
        label: `V${index + 1}`,
        color: COLORS.control,
      }));

      renderRasterResult(
        points,
        closed ? "Polilinha fechada concluída." : "Polilinha concluída.",
        markers,
      );
      break;
    }

    case "translation": {
      const vertices = parseVertices(3);
      const deltaX = readNumber("deltaX", "Deslocamento em X");
      const deltaY = readNumber("deltaY", "Deslocamento em Y");
      const transformed = translatePoints(vertices, deltaX, deltaY);

      drawTransformation(vertices, transformed, null, "Translação");
      break;
    }

    case "rotation": {
      const vertices = parseVertices(3);
      const angle = readNumber("angle", "Ângulo");
      const pivot = readPoint("pivotX", "pivotY", "Pivô");
      const transformed = rotatePoints(vertices, angle, pivot);

      drawTransformation(vertices, transformed, pivot, "Rotação");
      break;
    }

    case "scale": {
      const vertices = parseVertices(3);
      const factorX = readNumber("factorX", "Fator em X");
      const factorY = readNumber("factorY", "Fator em Y");
      const fixedPoint = readPoint("fixedX", "fixedY", "Ponto fixo");
      const transformed = scalePoints(
        vertices,
        factorX,
        factorY,
        fixedPoint,
      );

      drawTransformation(vertices, transformed, fixedPoint, "Escala");
      break;
    }

    default:
      throw new Error("Este algoritmo ainda não foi implementado.");
  }
}

algorithmSelect.addEventListener("change", renderParameters);

clearButton.addEventListener("click", () => {
  grid.clear();
  showStatus("Grade limpa. Os parâmetros foram mantidos.");
});

executeButton.addEventListener("click", () => {
  try {
    executeSelectedAlgorithm();
  } catch (error) {
    console.error(error);
    showStatus(error.message ?? "Não foi possível executar o algoritmo.", "error");
  }
});

grid.draw();
renderParameters();
