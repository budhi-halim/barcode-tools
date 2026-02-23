import { validateInput, generateBarcode, downloadSVG, downloadPNG } from "./logic.js";
import { dynamicPlaceholder, setupModal, openModal, formatSpaced } from "./ui.js";

const els = {
  data: document.getElementById("data"),
  format: document.getElementById("format"),
  scanFormat: document.getElementById("scanFormat"),
  width: document.getElementById("width"),
  height: document.getElementById("height"),
  margin: document.getElementById("margin"),
  fontSize: document.getElementById("fontSize"),
  displayValue: document.getElementById("displayValue"),
  lineColor: document.getElementById("lineColor"),
  background: document.getElementById("background"),
  barcode: document.getElementById("barcode"),
  generate: document.getElementById("generateBtn"),
  scanBtn: document.getElementById("scanBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  scanModal: document.getElementById("scanModal"),
  downloadModal: document.getElementById("downloadModal"),
  confirmDownload: document.getElementById("confirmDownload"),
  imageInput: document.getElementById("imageInput"),
  scanCamera: document.getElementById("scanCamera"),
  scanUpload: document.getElementById("scanUpload"),
  cameraArea: document.getElementById("cameraArea"),
  captureBtn: document.getElementById("captureBtn"),
  scanResult: document.getElementById("scanResult"),
  linePreview: document.getElementById("linePreview"),
  bgPreview: document.getElementById("bgPreview")
};

// Notification helper
function showNotification(message) {
  const tpl = document.getElementById("notificationTemplate");
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelector(".notification__msg").textContent = message;

  document.body.appendChild(node);

  setTimeout(() => node.remove(), 3000)
}

// Format input real-time on every 4 chars
els.data.addEventListener("input", (e) => {
  const cursor = e.target.selectionStart;
  const oldLen = e.target.value.length;
  
  e.target.value = formatSpaced(e.target.value);
  
  const newLen = e.target.value.length;
  const newCursor = cursor + (newLen - oldLen);
  e.target.setSelectionRange(newCursor, newCursor);
});

dynamicPlaceholder(els.format, els.data);
els.format.addEventListener("change", () =>
  dynamicPlaceholder(els.format, els.data)
);

// Color preview sync
const syncColors = () => {
  els.linePreview.style.background = els.lineColor.value;
  els.bgPreview.style.background = els.background.value;
};
syncColors();
els.lineColor.addEventListener("input", syncColors);
els.background.addEventListener("input", syncColors);

setupModal(els.scanModal);
setupModal(els.downloadModal);

els.generate.addEventListener("click", () => {
  const config = {
    format: els.format.value,
    data: els.data.value.trim(),
    width: +els.width.value,
    height: +els.height.value,
    margin: +els.margin.value,
    fontSize: +els.fontSize.value,
    displayValue: els.displayValue.checked,
    lineColor: els.lineColor.value,
    background: els.background.value
  };

  const err = validateInput(config.format, config.data);
  if (err) {
    showNotification(err);
    return;
  }

  generateBarcode(els.barcode, config);
});

els.downloadBtn.addEventListener("click", () => {
  if (!els.barcode || !els.barcode.innerHTML.trim()) {
    showNotification("No barcode yet. Generate a barcode first.");
    return;
  }

  openModal(els.downloadModal);
})

els.confirmDownload.addEventListener("click", () => {
  const formats = [...els.downloadModal.querySelectorAll("input:checked")]
    .map(i => i.value);
  formats.forEach(f => {
    if (f === "svg") downloadSVG(els.barcode);
    if (f === "png") downloadPNG(els.barcode);
  });

  els.downloadModal.close();
});

// --- Scanner Implementation ---

const quaggaReaders = {
  EAN13: "ean_reader",
  UPC: "upc_reader",
  CODE128: "code_128_reader",
  CODE39: "code_39_reader",
  ITF: "i2of5_reader"
};

let isQuaggaRunning = false;
let latestDetectedCode = null;

// Sync format into scan modal
els.scanBtn.addEventListener("click", () => {
  if (quaggaReaders[els.format.value]) {
    els.scanFormat.value = els.format.value;
  } else {
    els.scanFormat.value = "EAN13";
  }
  openModal(els.scanModal);
});

// Clean up camera when the modal closes
els.scanModal.addEventListener("close", () => {
  if (isQuaggaRunning) {
    Quagga.stop();
    isQuaggaRunning = false;
  }
  els.cameraArea.classList.add("hidden");
  els.captureBtn.classList.add("hidden");
  els.scanResult.textContent = "Result: —";
});

// Restart camera if format changes while scanning
els.scanFormat.addEventListener("change", () => {
  if (isQuaggaRunning) {
    els.scanCamera.click(); 
  }
});

els.scanCamera.addEventListener("click", () => {
  if (isQuaggaRunning) {
    Quagga.stop();
  }
  
  els.cameraArea.classList.remove("hidden");
  els.captureBtn.classList.remove("hidden");
  els.scanResult.textContent = "Result: Point at barcode & click Capture";
  latestDetectedCode = null;
  
  const reader = quaggaReaders[els.scanFormat.value] || "ean_reader";

  Quagga.init({
    inputStream: {
      type: "LiveStream",
      target: els.cameraArea,
      constraints: { facingMode: "environment" }
    },
    decoder: { readers: [reader] }
  }, err => {
    if (!err) {
      Quagga.start();
      isQuaggaRunning = true;
    } else {
      els.scanResult.textContent = "Error starting camera";
    }
  });
  
  // Store the code in memory when seen, but don't jump the UI yet
  Quagga.offDetected(); 
  Quagga.onDetected(d => {
    if (d && d.codeResult && d.codeResult.code) {
      latestDetectedCode = d.codeResult.code;
    }
  });

  // Provide visual feedback (green boxes) to confirm working
  Quagga.offProcessed();
  Quagga.onProcessed(result => {
    const drawingCtx = Quagga.canvas.ctx.overlay;
    const drawingCanvas = Quagga.canvas.dom.overlay;

    if (result) {
      if (result.boxes) {
        drawingCtx.clearRect(0, 0, parseInt(drawingCanvas.getAttribute("width")), parseInt(drawingCanvas.getAttribute("height")));
        result.boxes.filter(box => box !== result.box).forEach(box => {
          Quagga.ImageDebug.drawPath(box, { x: 0, y: 1 }, drawingCtx, { color: "green", lineWidth: 2 });
        });
      }
      if (result.box) {
        Quagga.ImageDebug.drawPath(result.box, { x: 0, y: 1 }, drawingCtx, { color: "#00F", lineWidth: 2 });
      }
      if (result.codeResult && result.codeResult.code) {
        Quagga.ImageDebug.drawPath(result.line, { x: 'x', y: 'y' }, drawingCtx, { color: 'red', lineWidth: 3 });
      }
    }
  });
});

// Finalize the scan when user tap capture
els.captureBtn.addEventListener("click", () => {
  if (latestDetectedCode) {
    els.scanResult.textContent = "Result: " + formatSpaced(latestDetectedCode);
    Quagga.stop();
    isQuaggaRunning = false;
    els.cameraArea.classList.add("hidden");
    els.captureBtn.classList.add("hidden");
    latestDetectedCode = null; 
  } else {
    els.scanResult.textContent = "Result: No barcode detected yet. Try again.";
  }
});

els.scanUpload.addEventListener("click", () => {
  els.imageInput.click();
});

els.imageInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  
  // Clean up camera stream if user swap to file upload mid-scan
  if (isQuaggaRunning) {
    Quagga.stop();
    isQuaggaRunning = false;
    els.cameraArea.classList.add("hidden");
    els.captureBtn.classList.add("hidden");
  }
  
  const reader = quaggaReaders[els.scanFormat.value] || "ean_reader";

  Quagga.decodeSingle({
    src: URL.createObjectURL(file),
    decoder: { readers: [reader] }
  }, res => {
    els.scanResult.textContent = res?.codeResult?.code
      ? "Result: " + formatSpaced(res.codeResult.code)
      : "Result: Not detected";
  });
  
  e.target.value = "";
});