export type SizeChartRecognitionResult = {
  rawText: string;
  structuredTable: {
    headerCells: string[];
    rows: Array<{ size: string; values: string[] }>;
    mode: "segmented" | "fulltext";
  } | null;
};

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("图片加载失败"));
    };
    image.src = objectUrl;
  });
}

function renderPreprocessedCanvas(image: HTMLImageElement) {
  const scale = image.width < 1200 ? 2 : image.width < 1800 ? 1.4 : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法创建图像上下文");

  context.drawImage(image, 0, 0, width, height);
  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;

  let min = 255;
  let max = 0;
  for (let index = 0; index < data.length; index += 4) {
    const gray = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    min = Math.min(min, gray);
    max = Math.max(max, gray);
  }

  const range = Math.max(1, max - min);
  let total = 0;
  const grayscale = new Uint8ClampedArray(width * height);

  for (let index = 0; index < data.length; index += 4) {
    const raw = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    const contrast = ((raw - min) / range) * 255;
    const value = Math.max(0, Math.min(255, contrast * 1.15));
    grayscale[index / 4] = value;
    total += value;
  }

  const threshold = Math.max(110, Math.min(210, total / grayscale.length - 14));

  for (let pixelIndex = 0; pixelIndex < grayscale.length; pixelIndex += 1) {
    const value = grayscale[pixelIndex] > threshold ? 255 : 0;
    const offset = pixelIndex * 4;
    data[offset] = value;
    data[offset + 1] = value;
    data[offset + 2] = value;
    data[offset + 3] = 255;
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

function readBinaryMask(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法读取图像上下文");
  const { width, height } = canvas;
  const data = context.getImageData(0, 0, width, height).data;
  const mask = new Uint8Array(width * height);

  for (let index = 0; index < data.length; index += 4) {
    mask[index / 4] = data[index] < 180 ? 1 : 0;
  }

  return { mask, width, height };
}

function findContentBounds(mask: Uint8Array, width: number, height: number) {
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (mask[y * width + x] === 0) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (minX > maxX || minY > maxY) {
    return { left: 0, top: 0, right: width, bottom: height };
  }

  const paddingX = Math.round(width * 0.02);
  const paddingY = Math.round(height * 0.02);
  return {
    left: Math.max(0, minX - paddingX),
    top: Math.max(0, minY - paddingY),
    right: Math.min(width, maxX + paddingX),
    bottom: Math.min(height, maxY + paddingY),
  };
}

function cropCanvas(source: HTMLCanvasElement, left: number, top: number, width: number, height: number, padding = 8) {
  const canvas = document.createElement("canvas");
  canvas.width = width + padding * 2;
  canvas.height = height + padding * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法创建裁剪画布");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, left, top, width, height, padding, padding, width, height);
  return canvas;
}

function smooth(values: number[], radius: number) {
  return values.map((_, index) => {
    let total = 0;
    let count = 0;
    for (let cursor = Math.max(0, index - radius); cursor <= Math.min(values.length - 1, index + radius); cursor += 1) {
      total += values[cursor];
      count += 1;
    }
    return count === 0 ? 0 : total / count;
  });
}

function collectBands(values: number[], threshold: number, minLength: number, maxGap: number) {
  const bands: Array<{ start: number; end: number }> = [];
  let start = -1;
  let gap = 0;

  values.forEach((value, index) => {
    if (value >= threshold) {
      if (start < 0) start = index;
      gap = 0;
      return;
    }

    if (start >= 0) {
      gap += 1;
      if (gap > maxGap) {
        const end = index - gap + 1;
        if (end - start >= minLength) bands.push({ start, end });
        start = -1;
        gap = 0;
      }
    }
  });

  if (start >= 0 && values.length - start >= minLength) {
    bands.push({ start, end: values.length });
  }

  return bands;
}

function detectBands(canvas: HTMLCanvasElement) {
  const { mask, width, height } = readBinaryMask(canvas);
  const bounds = findContentBounds(mask, width, height);
  const cropWidth = bounds.right - bounds.left;
  const cropHeight = bounds.bottom - bounds.top;

  const rowDensity = Array.from({ length: cropHeight }, (_, rowIndex) => {
    let darkPixels = 0;
    for (let x = bounds.left; x < bounds.right; x += 1) {
      darkPixels += mask[(bounds.top + rowIndex) * width + x];
    }
    return darkPixels / Math.max(1, cropWidth);
  });

  const smoothedRows = smooth(rowDensity, Math.max(1, Math.round(cropHeight * 0.003)));
  const rowBands = collectBands(smoothedRows, 0.01, Math.max(10, Math.round(cropHeight * 0.018)), Math.max(3, Math.round(cropHeight * 0.006)))
    .map((band) => ({ start: band.start + bounds.top, end: band.end + bounds.top }));

  const verticalFocusTop = rowBands[0]?.start ?? bounds.top;
  const verticalFocusBottom = rowBands[Math.min(rowBands.length - 1, Math.max(1, rowBands.length - 1))]?.end ?? bounds.bottom;
  const columnDensity = Array.from({ length: cropWidth }, (_, columnIndex) => {
    let darkPixels = 0;
    for (let y = verticalFocusTop; y < verticalFocusBottom; y += 1) {
      darkPixels += mask[y * width + bounds.left + columnIndex];
    }
    return darkPixels / Math.max(1, verticalFocusBottom - verticalFocusTop);
  });

  const smoothedColumns = smooth(columnDensity, Math.max(2, Math.round(cropWidth * 0.01)));
  const columnBands = collectBands(smoothedColumns, 0.008, Math.max(14, Math.round(cropWidth * 0.05)), Math.max(8, Math.round(cropWidth * 0.015)))
    .map((band) => ({ start: band.start + bounds.left, end: band.end + bounds.left }));

  return { rowBands, columnBands };
}

async function recognizeCrop(worker: any, canvas: HTMLCanvasElement, mode: "header" | "size" | "value") {
  const parametersByMode = {
    header: {
      tessedit_pageseg_mode: "7",
      preserve_interword_spaces: "1",
    },
    size: {
      tessedit_pageseg_mode: "7",
      tessedit_char_whitelist: "SMLXFOREENIZ1234567890",
    },
    value: {
      tessedit_pageseg_mode: "7",
      tessedit_char_whitelist: "0123456789.,",
    },
  } as const;

  await worker.setParameters(parametersByMode[mode]);
  const result = await worker.recognize(canvas);
  return String(result?.data?.text ?? "").replace(/\s+/g, " ").trim();
}

function buildRawTextFromGrid(headerCells: string[], rows: Array<{ size: string; values: string[] }>) {
  const lines: string[] = [];
  if (headerCells.length > 0) lines.push(headerCells.join(" "));
  rows.forEach((row) => {
    lines.push([row.size, ...row.values].join(" "));
  });
  return lines.join("\n");
}

export async function recognizeSizeChartImage(file: File): Promise<SizeChartRecognitionResult> {
  const { createWorker } = await import("tesseract.js");
  const image = await loadImage(file);
  const processedCanvas = renderPreprocessedCanvas(image);
  const worker: any = await createWorker("eng+chi_sim");

  try {
    const { rowBands, columnBands } = detectBands(processedCanvas);

    if (rowBands.length >= 2 && columnBands.length >= 2) {
      const headerCells: string[] = [];
      for (let columnIndex = 0; columnIndex < columnBands.length; columnIndex += 1) {
        const band = columnBands[columnIndex];
        const crop = cropCanvas(processedCanvas, band.start, rowBands[0].start, band.end - band.start, rowBands[0].end - rowBands[0].start);
        headerCells.push(await recognizeCrop(worker, crop, "header"));
      }

      const rows: Array<{ size: string; values: string[] }> = [];
      for (let rowIndex = 1; rowIndex < rowBands.length; rowIndex += 1) {
        const rowBand = rowBands[rowIndex];
        const cells: string[] = [];
        for (let columnIndex = 0; columnIndex < columnBands.length; columnIndex += 1) {
          const band = columnBands[columnIndex];
          const crop = cropCanvas(processedCanvas, band.start, rowBand.start, band.end - band.start, rowBand.end - rowBand.start);
          cells.push(await recognizeCrop(worker, crop, columnIndex === 0 ? "size" : "value"));
        }
        if (cells.some((cell) => cell.trim())) {
          rows.push({
            size: cells[0] ?? "",
            values: cells.slice(1),
          });
        }
      }

      if (rows.length > 0) {
        return {
          rawText: buildRawTextFromGrid(headerCells, rows),
          structuredTable: {
            headerCells,
            rows,
            mode: "segmented",
          },
        };
      }
    }

    await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
    const fallback = await worker.recognize(processedCanvas);
    const rawText = String(fallback?.data?.text ?? "");
    return {
      rawText,
      structuredTable: null,
    };
  } finally {
    await worker.terminate();
  }
}
