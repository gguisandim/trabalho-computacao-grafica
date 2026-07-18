export class Grid {
  constructor(canvas, minimum = -10, maximum = 10) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Canvas inválido.");
    }

    this.canvas = canvas;
    this.context = canvas.getContext("2d");

    this.minimum = minimum;
    this.maximum = maximum;

    this.cells = maximum - minimum + 1;
    this.cellWidth = canvas.width / this.cells;
    this.cellHeight = canvas.height / this.cells;
  }

  clear() {
    this.context.clearRect(
      0,
      0,
      this.canvas.width,
      this.canvas.height,
    );

    this.draw();
  }

  draw() {
    const { context } = this;

    context.clearRect(
      0,
      0,
      this.canvas.width,
      this.canvas.height,
    );

    context.lineWidth = 1;
    context.strokeStyle = "#d1d5db";

    for (let index = 0; index <= this.cells; index += 1) {
      const x = index * this.cellWidth;
      const y = index * this.cellHeight;

      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, this.canvas.height);
      context.stroke();

      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(this.canvas.width, y);
      context.stroke();
    }

    this.drawAxes();
  }

  drawAxes() {
    const xAxis = this.coordinateToCanvas(0, 0).y;
    const yAxis = this.coordinateToCanvas(0, 0).x;

    this.context.lineWidth = 2;
    this.context.strokeStyle = "#111827";

    this.context.beginPath();
    this.context.moveTo(0, xAxis);
    this.context.lineTo(this.canvas.width, xAxis);
    this.context.stroke();

    this.context.beginPath();
    this.context.moveTo(yAxis, 0);
    this.context.lineTo(yAxis, this.canvas.height);
    this.context.stroke();
  }

  coordinateToCanvas(x, y) {
    const column = x - this.minimum;
    const row = this.maximum - y;

    return {
      x: column * this.cellWidth,
      y: row * this.cellHeight,
    };
  }

  isValidCoordinate(x, y) {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= this.minimum &&
      x <= this.maximum &&
      y >= this.minimum &&
      y <= this.maximum
    );
  }

  drawPixel(x, y) {
    if (!this.isValidCoordinate(x, y)) {
      return;
    }

    const position = this.coordinateToCanvas(x, y);

    this.context.fillStyle = "#ef4444";

    this.context.fillRect(
      position.x + 1,
      position.y + 1,
      this.cellWidth - 2,
      this.cellHeight - 2,
    );
  }

  drawPixels(points) {
    for (const point of points) {
      this.drawPixel(point.x, point.y);
    }
  }
}