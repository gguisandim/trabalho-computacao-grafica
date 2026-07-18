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
    this.draw();
  }

  draw() {
    const { context } = this;

    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, this.canvas.width, this.canvas.height);

    context.lineWidth = 1;
    context.strokeStyle = "#dce3ec";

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
    this.drawCoordinateLabels();
  }

  drawAxes() {
    const origin = this.coordinateToCanvas(0, 0);

    this.context.save();
    this.context.lineWidth = 2.25;
    this.context.strokeStyle = "#334155";

    this.context.beginPath();
    this.context.moveTo(0, origin.y);
    this.context.lineTo(this.canvas.width, origin.y);
    this.context.stroke();

    this.context.beginPath();
    this.context.moveTo(origin.x, 0);
    this.context.lineTo(origin.x, this.canvas.height);
    this.context.stroke();

    this.context.restore();
  }

  drawCoordinateLabels() {
    const { context } = this;

    context.save();
    context.fillStyle = "#64748b";
    context.font = "11px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (let value = this.minimum; value <= this.maximum; value += 2) {
      const xPosition = this.coordinateToCanvas(value, this.minimum).x;
      const yPosition = this.coordinateToCanvas(this.minimum, value).y;

      context.fillText(String(value), xPosition, this.canvas.height - 9);
      context.fillText(String(value), 12, yPosition);
    }

    context.restore();
  }

  coordinateToCanvas(x, y) {
    const column = x - this.minimum;
    const row = this.maximum - y;

    return {
      x: (column + 0.5) * this.cellWidth,
      y: (row + 0.5) * this.cellHeight,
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

  drawPixel(x, y, color = "#dc2626", opacity = 0.88) {
    if (!this.isValidCoordinate(x, y)) {
      return false;
    }

    const center = this.coordinateToCanvas(x, y);
    const padding = Math.max(1.5, this.cellWidth * 0.08);

    this.context.save();
    this.context.globalAlpha = opacity;
    this.context.fillStyle = color;
    this.context.fillRect(
      center.x - this.cellWidth / 2 + padding,
      center.y - this.cellHeight / 2 + padding,
      this.cellWidth - padding * 2,
      this.cellHeight - padding * 2,
    );
    this.context.restore();

    return true;
  }

  drawPixels(points, color = "#dc2626", opacity = 0.88) {
    let visiblePoints = 0;

    for (const point of points) {
      if (this.drawPixel(point.x, point.y, color, opacity)) {
        visiblePoints += 1;
      }
    }

    return visiblePoints;
  }

  drawMarker(point, color = "#16a34a", label = "") {
    const x = Math.round(point.x);
    const y = Math.round(point.y);

    if (!this.isValidCoordinate(x, y)) {
      return;
    }

    const center = this.coordinateToCanvas(x, y);
    const radius = Math.min(this.cellWidth, this.cellHeight) * 0.22;

    this.context.save();
    this.context.fillStyle = color;
    this.context.beginPath();
    this.context.arc(center.x, center.y, radius, 0, Math.PI * 2);
    this.context.fill();

    if (label) {
      this.context.fillStyle = "#0f172a";
      this.context.font = "bold 11px Arial";
      this.context.textAlign = "left";
      this.context.textBaseline = "bottom";
      this.context.fillText(label, center.x + radius + 3, center.y - radius - 2);
    }

    this.context.restore();
  }
}
