import { Grid } from "./core/grid.js";
import { bresenham } from "./algorithms/bresenham.js";
import { midpointCircle, midpointEllipse } from "./algorithms/shapes.js";
import { quadraticBezier, cubicBezier } from "./algorithms/curves.js";
import { rasterizePolyline } from "./algorithms/polyline.js";
import {
  isPointInsidePolygon,
  recursiveFloodFill,
  scanlineFill,
} from "./algorithms/fill.js";
import {
  cohenSutherlandClip,
  sutherlandHodgmanClip,
} from "./algorithms/clipping.js";
import {
  createCubeVertices,
  rotateVertices3D,
  orthographicProjection,
  obliqueProjection,
  perspectiveProjection,
  rasterizeProjectedEdges,
} from "./algorithms/projections.js";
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
  fill: "#f97316",
};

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

function verticesField(defaultValue, help = "Use o formato x,y; x,y; x,y.") {
  return `
    <div class="parameter-group full-width">
      <label for="vertices">Vértices</label>
      <textarea id="vertices" spellcheck="false">${defaultValue}</textarea>
      <p class="parameter-help">${help}</p>
    </div>
  `;
}

function windowFields(defaults = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 }) {
  return `
    <p class="parameter-help full-width">Janela retangular de recorte.</p>
    <div class="parameters-grid">
      ${numberField({ id: "windowXMin", label: "Janela — X mínimo", value: defaults.xMin })}
      ${numberField({ id: "windowXMax", label: "Janela — X máximo", value: defaults.xMax })}
      ${numberField({ id: "windowYMin", label: "Janela — Y mínimo", value: defaults.yMin })}
      ${numberField({ id: "windowYMax", label: "Janela — Y máximo", value: defaults.yMax })}
    </div>
  `;
}

function projectionBaseFields({ size = 7, angleX = 20, angleY = -30, angleZ = 0 } = {}) {
  return `
    <div class="parameters-grid">
      ${numberField({ id: "cubeSize", label: "Tamanho do cubo", value: size, min: 2, max: 12, step: 1 })}
      ${numberField({ id: "rotationX", label: "Rotação 3D — X", value: angleX, min: -180, max: 180 })}
      ${numberField({ id: "rotationY", label: "Rotação 3D — Y", value: angleY, min: -180, max: 180 })}
      ${numberField({ id: "rotationZ", label: "Rotação 3D — Z", value: angleZ, min: -180, max: 180 })}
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

    if (!grid.isValidCoordinate(x, y)) {
      throw new Error(
        `O vértice ${index + 1} deve estar entre ${grid.minimum} e ${grid.maximum}.`,
      );
    }

    return { x, y };
  });
}

function readWindow() {
  const window = {
    xMin: readInteger("windowXMin", "Janela — X mínimo"),
    xMax: readInteger("windowXMax", "Janela — X máximo"),
    yMin: readInteger("windowYMin", "Janela — Y mínimo"),
    yMax: readInteger("windowYMax", "Janela — Y máximo"),
  };

  if (window.xMin >= window.xMax || window.yMin >= window.yMax) {
    throw new Error("Os limites mínimos da janela devem ser menores que os máximos.");
  }

  return window;
}

function windowVertices(window) {
  return [
    { x: window.xMin, y: window.yMin },
    { x: window.xMax, y: window.yMin },
    { x: window.xMax, y: window.yMax },
    { x: window.xMin, y: window.yMax },
  ];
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

function drawFilledPolygon(vertices, filledPoints, description, seed = null) {
  const boundary = rasterizePolyline(vertices, true);

  grid.clear();
  const visibleFill = grid.drawPixels(filledPoints, COLORS.fill, 0.72);
  grid.drawPixels(boundary, COLORS.original, 0.95);

  vertices.forEach((point, index) => {
    grid.drawMarker(point, COLORS.control, `V${index + 1}`);
  });

  if (seed) grid.drawMarker(seed, COLORS.reference, "S");

  showStatus(
    `${description} ${visibleFill} pixel(s) internos preenchidos e contorno rasterizado com Bresenham.`,
    "success",
  );
}

function drawProjection(projectedVertices, name) {
  const rounded = roundPoints(projectedVertices);
  const pixels = rasterizeProjectedEdges(projectedVertices);

  grid.clear();
  const visible = grid.drawPixels(pixels, COLORS.result, 0.9);

  rounded.forEach((point, index) => {
    grid.drawMarker(point, index < 4 ? COLORS.reference : COLORS.control, `V${index + 1}`);
  });

  showStatus(
    `${name} concluída. As 12 arestas do cubo foram rasterizadas com Bresenham; ${visible} ponto(s) ficaram visíveis na grade.`,
    "success",
  );
}

function readAndRotateCube() {
  const size = readNumber("cubeSize", "Tamanho do cubo");
  const rotationX = readNumber("rotationX", "Rotação 3D — X");
  const rotationY = readNumber("rotationY", "Rotação 3D — Y");
  const rotationZ = readNumber("rotationZ", "Rotação 3D — Z");
  const cube = createCubeVertices(size);
  return rotateVertices3D(cube, rotationX, rotationY, rotationZ);
}

function renderParameters() {
  const selectedAlgorithm = algorithmSelect.value;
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
          ${numberField({ id: "angle", label: "Ângulo em graus", value: 45, min: -360, max: 360 })}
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

    case "flood-fill":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Preenchimento recursivo 4-conexo. A semente deve estar no interior do polígono.</p>
        ${verticesField("-7,-6; 6,-6; 6,5; 1,5; 1,1; -7,1")}
        <div class="parameters-grid">
          ${numberField({ id: "seedX", label: "Semente — X", value: -4 })}
          ${numberField({ id: "seedY", label: "Semente — Y", value: -2 })}
        </div>
      `;
      break;

    case "scanline-fill":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Preenchimento por varredura horizontal, inclusive para polígonos côncavos.</p>
        ${verticesField("-7,-6; 5,-6; 5,-1; 0,-1; 0,6; -7,6")}
      `;
      break;

    case "line-clipping":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Recorte de linha pelo algoritmo de Cohen-Sutherland.</p>
        <div class="parameters-grid">
          ${numberField({ id: "x0", label: "Ponto inicial — X", value: -8, min: -20, max: 20 })}
          ${numberField({ id: "y0", label: "Ponto inicial — Y", value: -7, min: -20, max: 20 })}
          ${numberField({ id: "x1", label: "Ponto final — X", value: 9, min: -20, max: 20 })}
          ${numberField({ id: "y1", label: "Ponto final — Y", value: 8, min: -20, max: 20 })}
        </div>
        ${windowFields({ xMin: -4, xMax: 4, yMin: -3, yMax: 5 })}
      `;
      break;

    case "polygon-clipping":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Recorte de polígono por Sutherland-Hodgman.</p>
        ${verticesField("-8,-5; 1,-8; 8,-2; 6,7; -3,8; -9,2")}
        ${windowFields({ xMin: -4, xMax: 5, yMin: -4, yMax: 5 })}
      `;
      break;

    case "orthographic":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Projeção ortogonal: após a rotação 3D, a coordenada Z é descartada.</p>
        ${projectionBaseFields({ size: 8, angleX: 25, angleY: -35, angleZ: 0 })}
      `;
      break;

    case "oblique":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Projeção oblíqua. Fator 0,5 corresponde à projeção cabinet; fator 1, à cavaleira.</p>
        ${projectionBaseFields({ size: 7, angleX: 0, angleY: 0, angleZ: 0 })}
        <div class="parameters-grid">
          ${numberField({ id: "obliqueAngle", label: "Ângulo da profundidade", value: 45, min: -180, max: 180 })}
          ${numberField({ id: "depthFactor", label: "Fator de profundidade", value: 0.5, min: 0.1, max: 2, step: 0.1 })}
        </div>
      `;
      break;

    case "perspective":
      parametersContainer.innerHTML = `
        <p class="parameter-help">Projeção em perspectiva com centro de projeção sobre o eixo Z.</p>
        ${projectionBaseFields({ size: 7, angleX: 15, angleY: -20, angleZ: 0 })}
        <div class="parameters-grid">
          ${numberField({ id: "viewerDistance", label: "Distância do observador", value: 14, min: 5, max: 50, step: 1 })}
        </div>
      `;
      break;

    default:
      parametersContainer.innerHTML = "";
      executeButton.disabled = true;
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
      const closed = closedInput instanceof HTMLInputElement && closedInput.checked;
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
      drawTransformation(vertices, translatePoints(vertices, deltaX, deltaY), null, "Translação");
      break;
    }

    case "rotation": {
      const vertices = parseVertices(3);
      const angle = readNumber("angle", "Ângulo");
      const pivot = readPoint("pivotX", "pivotY", "Pivô");
      drawTransformation(vertices, rotatePoints(vertices, angle, pivot), pivot, "Rotação");
      break;
    }

    case "scale": {
      const vertices = parseVertices(3);
      const factorX = readNumber("factorX", "Fator em X");
      const factorY = readNumber("factorY", "Fator em Y");
      const fixedPoint = readPoint("fixedX", "fixedY", "Ponto fixo");
      const transformed = scalePoints(vertices, factorX, factorY, fixedPoint);
      drawTransformation(vertices, transformed, fixedPoint, "Escala");
      break;
    }

    case "flood-fill": {
      const vertices = parseVertices(3);
      const seed = readPoint("seedX", "seedY", "Semente");
      const boundary = rasterizePolyline(vertices, true);

      if (!isPointInsidePolygon(seed, vertices)) {
        throw new Error("A semente deve estar dentro do polígono.");
      }

      const filled = recursiveFloodFill(
        boundary,
        seed,
        grid.minimum,
        grid.maximum,
        (point) => isPointInsidePolygon(point, vertices),
      );
      drawFilledPolygon(vertices, filled, "Preenchimento recursivo concluído.", seed);
      break;
    }

    case "scanline-fill": {
      const vertices = parseVertices(3);
      const boundary = rasterizePolyline(vertices, true);
      const filled = scanlineFill(vertices, boundary);
      drawFilledPolygon(vertices, filled, "Preenchimento por varredura concluído.");
      break;
    }

    case "line-clipping": {
      const start = readPoint("x0", "y0", "Ponto inicial");
      const end = readPoint("x1", "y1", "Ponto final");
      const window = readWindow();
      const originalPixels = bresenham(start.x, start.y, end.x, end.y);
      const windowPixels = rasterizePolyline(windowVertices(window), true);
      const result = cohenSutherlandClip(start, end, window);

      grid.clear();
      grid.drawPixels(originalPixels, COLORS.original, 0.42);
      grid.drawPixels(windowPixels, COLORS.reference, 0.9);

      if (!result.accepted) {
        showStatus("Cohen-Sutherland rejeitou a linha: o segmento não intercepta a janela.", "success");
        break;
      }

      const clippedStart = { x: Math.round(result.start.x), y: Math.round(result.start.y) };
      const clippedEnd = { x: Math.round(result.end.x), y: Math.round(result.end.y) };
      const clippedPixels = bresenham(clippedStart.x, clippedStart.y, clippedEnd.x, clippedEnd.y);
      const visible = grid.drawPixels(clippedPixels, COLORS.result, 0.95);
      grid.drawMarker(clippedStart, COLORS.reference, "A'");
      grid.drawMarker(clippedEnd, COLORS.control, "B'");
      showStatus(
        `Recorte de linha por Cohen-Sutherland concluído. ${visible} ponto(s) do segmento recortado visíveis.`,
        "success",
      );
      break;
    }

    case "polygon-clipping": {
      const vertices = parseVertices(3);
      const window = readWindow();
      const clipped = sutherlandHodgmanClip(vertices, window);
      const originalPixels = rasterizePolyline(vertices, true);
      const windowPixels = rasterizePolyline(windowVertices(window), true);

      grid.clear();
      grid.drawPixels(originalPixels, COLORS.original, 0.42);
      grid.drawPixels(windowPixels, COLORS.reference, 0.9);

      if (clipped.length < 3) {
        showStatus("Sutherland-Hodgman rejeitou o polígono: não restou área dentro da janela.", "success");
        break;
      }

      const rounded = roundPoints(clipped);
      const resultPixels = rasterizePolyline(rounded, true);
      const visible = grid.drawPixels(resultPixels, COLORS.result, 0.95);
      rounded.forEach((point, index) => grid.drawMarker(point, COLORS.control, `C${index + 1}`));
      showStatus(
        `Recorte de polígono por Sutherland-Hodgman concluído. ${clipped.length} vértice(s) resultantes e ${visible} ponto(s) rasterizados.`,
        "success",
      );
      break;
    }

    case "orthographic": {
      const rotatedCube = readAndRotateCube();
      drawProjection(orthographicProjection(rotatedCube), "Projeção ortogonal");
      break;
    }

    case "oblique": {
      const rotatedCube = readAndRotateCube();
      const angle = readNumber("obliqueAngle", "Ângulo da profundidade");
      const depthFactor = readNumber("depthFactor", "Fator de profundidade");
      drawProjection(obliqueProjection(rotatedCube, angle, depthFactor), "Projeção oblíqua");
      break;
    }

    case "perspective": {
      const rotatedCube = readAndRotateCube();
      const viewerDistance = readNumber("viewerDistance", "Distância do observador");
      drawProjection(perspectiveProjection(rotatedCube, viewerDistance), "Projeção em perspectiva");
      break;
    }

    default:
      throw new Error("Selecione um algoritmo válido.");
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
