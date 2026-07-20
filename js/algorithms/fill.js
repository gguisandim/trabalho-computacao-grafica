function pointKey(point) {
  return `${point.x},${point.y}`;
}

function uniquePoints(points) {
  const seen = new Set();
  return points.filter((point) => {
    const key = pointKey(point);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function isPointInsidePolygon(point, vertices) {
  let inside = false;

  for (let current = 0, previous = vertices.length - 1; current < vertices.length; previous = current, current += 1) {
    const a = vertices[current];
    const b = vertices[previous];
    const crossesScanline = a.y > point.y !== b.y > point.y;

    if (!crossesScanline) continue;

    const intersectionX = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (point.x < intersectionX) inside = !inside;
  }

  return inside;
}

/**
 * Preenchimento recursivo por semente usando vizinhança 4-conexa.
 * Os pontos de contorno são tratados como bloqueios.
 */
export function recursiveFloodFill(
  boundaryPoints,
  seed,
  minimum,
  maximum,
  canFill = () => true,
) {
  if (!Number.isInteger(seed.x) || !Number.isInteger(seed.y)) {
    throw new Error("A semente deve possuir coordenadas inteiras.");
  }

  const boundary = new Set(boundaryPoints.map(pointKey));
  const visited = new Set();
  const filled = [];

  if (boundary.has(pointKey(seed))) {
    throw new Error("A semente não pode estar sobre o contorno do polígono.");
  }

  function fill(x, y) {
    if (x < minimum || x > maximum || y < minimum || y > maximum) return;
    if (!canFill({ x, y })) return;

    const key = `${x},${y}`;
    if (boundary.has(key) || visited.has(key)) return;

    visited.add(key);
    filled.push({ x, y });

    fill(x + 1, y);
    fill(x - 1, y);
    fill(x, y + 1);
    fill(x, y - 1);
  }

  fill(seed.x, seed.y);
  return filled;
}

/** Preenche um polígono por varredura horizontal (scanline). */
export function scanlineFill(vertices, boundaryPoints = []) {
  if (!Array.isArray(vertices) || vertices.length < 3) {
    throw new Error("Informe pelo menos três vértices para o preenchimento por varredura.");
  }

  const boundary = new Set(boundaryPoints.map(pointKey));
  const minimumY = Math.ceil(Math.min(...vertices.map((point) => point.y)));
  const maximumY = Math.floor(Math.max(...vertices.map((point) => point.y)));
  const filled = [];

  for (let y = minimumY; y <= maximumY; y += 1) {
    const intersections = [];

    for (let index = 0; index < vertices.length; index += 1) {
      const current = vertices[index];
      const next = vertices[(index + 1) % vertices.length];

      if (current.y === next.y) continue;

      const lower = current.y < next.y ? current : next;
      const upper = current.y < next.y ? next : current;

      // Intervalo semiaberto evita contar duas vezes um vértice compartilhado.
      if (y < lower.y || y >= upper.y) continue;

      const x = lower.x + ((y - lower.y) * (upper.x - lower.x)) / (upper.y - lower.y);
      intersections.push(x);
    }

    intersections.sort((a, b) => a - b);

    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const startX = Math.ceil(intersections[index]);
      const endX = Math.floor(intersections[index + 1]);

      for (let x = startX; x <= endX; x += 1) {
        const point = { x, y };
        if (!boundary.has(pointKey(point))) filled.push(point);
      }
    }
  }

  return uniquePoints(filled);
}
