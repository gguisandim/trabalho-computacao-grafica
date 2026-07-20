import { bresenham } from "./bresenham.js";

export const CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

export function createCubeVertices(size = 6) {
  if (!Number.isFinite(size) || size <= 0) {
    throw new Error("O tamanho do cubo deve ser maior que zero.");
  }

  const half = size / 2;
  return [
    { x: -half, y: -half, z: -half },
    { x: half, y: -half, z: -half },
    { x: half, y: half, z: -half },
    { x: -half, y: half, z: -half },
    { x: -half, y: -half, z: half },
    { x: half, y: -half, z: half },
    { x: half, y: half, z: half },
    { x: -half, y: half, z: half },
  ];
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** Rotaciona os pontos em torno da origem nos eixos X, Y e Z. */
export function rotateVertices3D(vertices, angleX = 0, angleY = 0, angleZ = 0) {
  const ax = toRadians(angleX);
  const ay = toRadians(angleY);
  const az = toRadians(angleZ);
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);

  return vertices.map((point) => {
    const afterX = {
      x: point.x,
      y: point.y * cosX - point.z * sinX,
      z: point.y * sinX + point.z * cosX,
    };

    const afterY = {
      x: afterX.x * cosY + afterX.z * sinY,
      y: afterX.y,
      z: -afterX.x * sinY + afterX.z * cosY,
    };

    return {
      x: afterY.x * cosZ - afterY.y * sinZ,
      y: afterY.x * sinZ + afterY.y * cosZ,
      z: afterY.z,
    };
  });
}

export function orthographicProjection(vertices) {
  return vertices.map(({ x, y }) => ({ x, y }));
}

export function obliqueProjection(vertices, angleDegrees = 45, depthFactor = 0.5) {
  const angle = toRadians(angleDegrees);
  return vertices.map(({ x, y, z }) => ({
    x: x + depthFactor * z * Math.cos(angle),
    y: y + depthFactor * z * Math.sin(angle),
  }));
}

export function perspectiveProjection(vertices, viewerDistance = 14) {
  const greatestZ = Math.max(...vertices.map((point) => point.z));
  if (!Number.isFinite(viewerDistance) || viewerDistance <= greatestZ) {
    throw new Error(`A distância do observador deve ser maior que ${greatestZ.toFixed(2)}.`);
  }

  return vertices.map(({ x, y, z }) => {
    const factor = viewerDistance / (viewerDistance - z);
    return { x: x * factor, y: y * factor };
  });
}

/** Rasteriza todas as arestas projetadas exclusivamente com Bresenham. */
export function rasterizeProjectedEdges(projectedVertices, edges = CUBE_EDGES) {
  const seen = new Set();
  const points = [];

  for (const [startIndex, endIndex] of edges) {
    const start = projectedVertices[startIndex];
    const end = projectedVertices[endIndex];
    const segment = bresenham(
      Math.round(start.x),
      Math.round(start.y),
      Math.round(end.x),
      Math.round(end.y),
    );

    for (const point of segment) {
      const key = `${point.x},${point.y}`;
      if (!seen.has(key)) {
        seen.add(key);
        points.push(point);
      }
    }
  }

  return points;
}
