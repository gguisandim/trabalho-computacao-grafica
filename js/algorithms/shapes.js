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

function circleSymmetryPoints(cx, cy, x, y) {
  return [
    { x: cx + x, y: cy + y },
    { x: cx - x, y: cy + y },
    { x: cx + x, y: cy - y },
    { x: cx - x, y: cy - y },
    { x: cx + y, y: cy + x },
    { x: cx - y, y: cy + x },
    { x: cx + y, y: cy - x },
    { x: cx - y, y: cy - x },
  ];
}

/** Rasterização de círculo pelo algoritmo do ponto médio. */
export function midpointCircle(cx, cy, radius) {
  const centerX = Math.round(cx);
  const centerY = Math.round(cy);
  const integerRadius = Math.round(radius);

  if (integerRadius < 1) {
    throw new Error("O raio do círculo deve ser maior ou igual a 1.");
  }

  const points = [];
  let x = 0;
  let y = integerRadius;
  let decision = 1 - integerRadius;

  while (x <= y) {
    points.push(...circleSymmetryPoints(centerX, centerY, x, y));
    x += 1;

    if (decision < 0) {
      decision += 2 * x + 1;
    } else {
      y -= 1;
      decision += 2 * (x - y) + 1;
    }
  }

  return uniquePoints(points);
}

function ellipseSymmetryPoints(cx, cy, x, y) {
  return [
    { x: cx + x, y: cy + y },
    { x: cx - x, y: cy + y },
    { x: cx + x, y: cy - y },
    { x: cx - x, y: cy - y },
  ];
}

/** Rasterização de elipse pelo algoritmo do ponto médio. */
export function midpointEllipse(cx, cy, radiusX, radiusY) {
  const centerX = Math.round(cx);
  const centerY = Math.round(cy);
  const rx = Math.round(radiusX);
  const ry = Math.round(radiusY);

  if (rx < 1 || ry < 1) {
    throw new Error("Os raios X e Y da elipse devem ser maiores ou iguais a 1.");
  }

  const points = [];
  const rxSquared = rx * rx;
  const rySquared = ry * ry;
  let x = 0;
  let y = ry;
  let deltaX = 2 * rySquared * x;
  let deltaY = 2 * rxSquared * y;

  let decision1 =
    rySquared - rxSquared * ry + 0.25 * rxSquared;

  while (deltaX < deltaY) {
    points.push(...ellipseSymmetryPoints(centerX, centerY, x, y));

    x += 1;
    deltaX += 2 * rySquared;

    if (decision1 < 0) {
      decision1 += deltaX + rySquared;
    } else {
      y -= 1;
      deltaY -= 2 * rxSquared;
      decision1 += deltaX - deltaY + rySquared;
    }
  }

  let decision2 =
    rySquared * (x + 0.5) ** 2 +
    rxSquared * (y - 1) ** 2 -
    rxSquared * rySquared;

  while (y >= 0) {
    points.push(...ellipseSymmetryPoints(centerX, centerY, x, y));

    y -= 1;
    deltaY -= 2 * rxSquared;

    if (decision2 > 0) {
      decision2 += rxSquared - deltaY;
    } else {
      x += 1;
      deltaX += 2 * rySquared;
      decision2 += deltaX - deltaY + rxSquared;
    }
  }

  return uniquePoints(points);
}
