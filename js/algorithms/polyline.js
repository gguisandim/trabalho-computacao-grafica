import { bresenham } from "./bresenham.js";

function uniquePoints(points) {
  const seen = new Set();

  return points.filter((point) => {
    const key = `${point.x},${point.y}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

/** Liga os vértices em sequência usando Bresenham em cada segmento. */
export function rasterizePolyline(vertices, closed = false) {
  if (!Array.isArray(vertices) || vertices.length < 2) {
    throw new Error("Informe pelo menos dois vértices.");
  }

  const points = [];
  const segmentCount = closed ? vertices.length : vertices.length - 1;

  for (let index = 0; index < segmentCount; index += 1) {
    const current = vertices[index];
    const next = vertices[(index + 1) % vertices.length];

    points.push(...bresenham(current.x, current.y, next.x, next.y));
  }

  return uniquePoints(points);
}
