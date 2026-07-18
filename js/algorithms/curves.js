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

function rasterizeSamples(samples) {
  const rasterized = [];

  for (let index = 0; index < samples.length - 1; index += 1) {
    const current = samples[index];
    const next = samples[index + 1];

    rasterized.push(
      ...bresenham(current.x, current.y, next.x, next.y),
    );
  }

  return uniquePoints(rasterized);
}

export function quadraticBezier(p0, p1, p2, steps = 100) {
  const samples = [];
  const safeSteps = Math.max(10, Math.round(steps));

  for (let index = 0; index <= safeSteps; index += 1) {
    const t = index / safeSteps;
    const oneMinusT = 1 - t;

    samples.push({
      x: Math.round(
        oneMinusT ** 2 * p0.x +
          2 * oneMinusT * t * p1.x +
          t ** 2 * p2.x,
      ),
      y: Math.round(
        oneMinusT ** 2 * p0.y +
          2 * oneMinusT * t * p1.y +
          t ** 2 * p2.y,
      ),
    });
  }

  return rasterizeSamples(samples);
}

export function cubicBezier(p0, p1, p2, p3, steps = 150) {
  const samples = [];
  const safeSteps = Math.max(10, Math.round(steps));

  for (let index = 0; index <= safeSteps; index += 1) {
    const t = index / safeSteps;
    const oneMinusT = 1 - t;

    samples.push({
      x: Math.round(
        oneMinusT ** 3 * p0.x +
          3 * oneMinusT ** 2 * t * p1.x +
          3 * oneMinusT * t ** 2 * p2.x +
          t ** 3 * p3.x,
      ),
      y: Math.round(
        oneMinusT ** 3 * p0.y +
          3 * oneMinusT ** 2 * t * p1.y +
          3 * oneMinusT * t ** 2 * p2.y +
          t ** 3 * p3.y,
      ),
    });
  }

  return rasterizeSamples(samples);
}
