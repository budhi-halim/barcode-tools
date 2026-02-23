export function validateInput(format, data) {
  const cleanData = data.replace(/\s/g, '');
  if (!cleanData) return "Data is required.";

  if (format === "EAN13" && !/^\d{12}$/.test(cleanData))
    return "EAN-13 requires exactly 12 digits.";
  if (format === "UPC" && !/^\d{11}$/.test(cleanData))
    return "UPC-A requires exactly 11 digits.";
  if (format === "CODE39" && !/^[0-9A-Z\-\. \$\/\+\%]+$/.test(cleanData))
    return "Invalid CODE39 characters.";
  if (format === "CODE128" && !/^[\x00-\x7F]+$/.test(cleanData))
    return "CODE128 supports standard ASCII characters only.";
  if (format === "ITF" && !/^(\d{2})+$/.test(cleanData))
    return "ITF requires an even number of numeric digits.";

  return null;
}

export function generateBarcode(el, config) {
  const cleanData = config.data.replace(/\s/g, '');
  JsBarcode(el, cleanData, {
    format: config.format,
    width: config.width,
    height: config.height,
    margin: config.margin,
    displayValue: config.displayValue,
    fontSize: config.fontSize,
    font: "OCR-B",
    lineColor: config.lineColor,
    background: config.background
  });
}

export function downloadSVG(svgEl) {
  const blob = new Blob([svgEl.outerHTML], { type: "image/svg+xml" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "barcode.svg";
  a.click();
}

export function downloadPNG(svgEl) {
  const canvas = document.createElement("canvas");
  
  const width = parseInt(svgEl.getAttribute("width"), 10);
  const height = parseInt(svgEl.getAttribute("height"), 10);
  
  canvas.width = width;
  canvas.height = height;
  
  const ctx = canvas.getContext("2d");
  const img = new Image();
  const svgData = new Blob([svgEl.outerHTML], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgData);

  img.onload = () => {
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "barcode.png";
    a.click();
  };
  img.src = url;
}