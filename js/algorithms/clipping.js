const LEFT = 1;
const RIGHT = 2;
const BOTTOM = 4;
const TOP = 8;

function validateWindow(window) {
  if (window.xMin >= window.xMax || window.yMin >= window.yMax) {
    throw new Error("A janela de recorte deve possuir limites mínimos menores que os máximos.");
  }
}

function regionCode(point, window) {
  let code = 0;

  if (point.x < window.xMin) code |= LEFT;
  else if (point.x > window.xMax) code |= RIGHT;

  if (point.y < window.yMin) code |= BOTTOM;
  else if (point.y > window.yMax) code |= TOP;

  return code;
}

/** Recorte de segmento pelo algoritmo de Cohen-Sutherland. */
export function cohenSutherlandClip(start, end, window) {
  validateWindow(window);

  let x0 = start.x;
  let y0 = start.y;
  let x1 = end.x;
  let y1 = end.y;
  let code0 = regionCode({ x: x0, y: y0 }, window);
  let code1 = regionCode({ x: x1, y: y1 }, window);

  while (true) {
    if ((code0 | code1) === 0) {
      return {
        accepted: true,
        start: { x: x0, y: y0 },
        end: { x: x1, y: y1 },
      };
    }

    if ((code0 & code1) !== 0) {
      return { accepted: false, start: null, end: null };
    }

    const outsideCode = code0 !== 0 ? code0 : code1;
    let x;
    let y;

    if (outsideCode & TOP) {
      y = window.yMax;
      x = x0 + ((x1 - x0) * (window.yMax - y0)) / (y1 - y0);
    } else if (outsideCode & BOTTOM) {
      y = window.yMin;
      x = x0 + ((x1 - x0) * (window.yMin - y0)) / (y1 - y0);
    } else if (outsideCode & RIGHT) {
      x = window.xMax;
      y = y0 + ((y1 - y0) * (window.xMax - x0)) / (x1 - x0);
    } else {
      x = window.xMin;
      y = y0 + ((y1 - y0) * (window.xMin - x0)) / (x1 - x0);
    }

    if (outsideCode === code0) {
      x0 = x;
      y0 = y;
      code0 = regionCode({ x: x0, y: y0 }, window);
    } else {
      x1 = x;
      y1 = y;
      code1 = regionCode({ x: x1, y: y1 }, window);
    }
  }
}

function clipAgainstBoundary(vertices, isInside, intersection) {
  if (vertices.length === 0) return [];

  const output = [];
  let previous = vertices[vertices.length - 1];
  let previousInside = isInside(previous);

  for (const current of vertices) {
    const currentInside = isInside(current);

    if (currentInside) {
      if (!previousInside) output.push(intersection(previous, current));
      output.push(current);
    } else if (previousInside) {
      output.push(intersection(previous, current));
    }

    previous = current;
    previousInside = currentInside;
  }

  return output;
}

/** Recorte de polígono contra janela retangular por Sutherland-Hodgman. */
export function sutherlandHodgmanClip(vertices, window) {
  validateWindow(window);

  let output = vertices.map((point) => ({ ...point }));

  output = clipAgainstBoundary(
    output,
    (point) => point.x >= window.xMin,
    (start, end) => ({
      x: window.xMin,
      y: start.y + ((end.y - start.y) * (window.xMin - start.x)) / (end.x - start.x),
    }),
  );

  output = clipAgainstBoundary(
    output,
    (point) => point.x <= window.xMax,
    (start, end) => ({
      x: window.xMax,
      y: start.y + ((end.y - start.y) * (window.xMax - start.x)) / (end.x - start.x),
    }),
  );

  output = clipAgainstBoundary(
    output,
    (point) => point.y >= window.yMin,
    (start, end) => ({
      x: start.x + ((end.x - start.x) * (window.yMin - start.y)) / (end.y - start.y),
      y: window.yMin,
    }),
  );

  output = clipAgainstBoundary(
    output,
    (point) => point.y <= window.yMax,
    (start, end) => ({
      x: start.x + ((end.x - start.x) * (window.yMax - start.y)) / (end.y - start.y),
      y: window.yMax,
    }),
  );

  return output;
}
