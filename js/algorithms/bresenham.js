/**
 * Rasteriza uma reta entre dois pontos inteiros usando o algoritmo de Bresenham.
 * Funciona em todos os octantes e inclui os dois extremos.
 */
export function bresenham(x0, y0, x1, y1) {
  let currentX = Math.round(x0);
  let currentY = Math.round(y0);
  const targetX = Math.round(x1);
  const targetY = Math.round(y1);

  const points = [];
  const deltaX = Math.abs(targetX - currentX);
  const stepX = currentX < targetX ? 1 : -1;
  const deltaY = -Math.abs(targetY - currentY);
  const stepY = currentY < targetY ? 1 : -1;
  let error = deltaX + deltaY;

  while (true) {
    points.push({ x: currentX, y: currentY });

    if (currentX === targetX && currentY === targetY) {
      break;
    }

    const doubledError = 2 * error;

    if (doubledError >= deltaY) {
      error += deltaY;
      currentX += stepX;
    }

    if (doubledError <= deltaX) {
      error += deltaX;
      currentY += stepY;
    }
  }

  return points;
}
