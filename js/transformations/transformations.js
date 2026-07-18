export function translatePoints(points, deltaX, deltaY) {
  return points.map((point) => ({
    x: point.x + deltaX,
    y: point.y + deltaY,
  }));
}

export function rotatePoints(points, angleDegrees, pivot) {
  const radians = (angleDegrees * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);

  return points.map((point) => {
    const translatedX = point.x - pivot.x;
    const translatedY = point.y - pivot.y;

    return {
      x: pivot.x + translatedX * cosine - translatedY * sine,
      y: pivot.y + translatedX * sine + translatedY * cosine,
    };
  });
}

export function scalePoints(points, factorX, factorY, fixedPoint) {
  if (factorX === 0 || factorY === 0) {
    throw new Error("Os fatores de escala não podem ser zero.");
  }

  return points.map((point) => ({
    x: fixedPoint.x + (point.x - fixedPoint.x) * factorX,
    y: fixedPoint.y + (point.y - fixedPoint.y) * factorY,
  }));
}

export function roundPoints(points) {
  return points.map((point) => ({
    x: Math.round(point.x),
    y: Math.round(point.y),
  }));
}
