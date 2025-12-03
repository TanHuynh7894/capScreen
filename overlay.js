// overlay.js
const { ipcRenderer } = require("electron");

const canvas = document.getElementById("overlayCanvas");
const ctx = canvas.getContext("2d");

let isDragging = false;
let startX = 0;
let startY = 0;
let currentX = 0;
let currentY = 0;
let selectionRect = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  drawOverlay();
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// chuẩn hoá rect để luôn có width/height dương
function normalizeRect(rect) {
  if (!rect) return null;
  const x1 = rect.x;
  const y1 = rect.y;
  const x2 = rect.x + rect.width;
  const y2 = rect.y + rect.height;

  const left = Math.min(x1, x2);
  const top = Math.min(y1, y2);
  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);

  return { x: left, y: top, width, height };
}

function drawOverlay() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // overlay tối
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (selectionRect) {
    const rect = normalizeRect(selectionRect);
    if (!rect) return;

    // clear vùng chọn
    ctx.clearRect(rect.x, rect.y, rect.width, rect.height);

    // viền vùng chọn
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
  }
}

// Bắt đầu drag
canvas.addEventListener("mousedown", (e) => {
  isDragging = true;
  startX = e.clientX;
  startY = e.clientY;
  selectionRect = { x: startX, y: startY, width: 0, height: 0 };
  drawOverlay();
});

// kéo
window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  currentX = e.clientX;
  currentY = e.clientY;
  selectionRect.width = currentX - startX;
  selectionRect.height = currentY - startY;
  drawOverlay();
});

// thả chuột -> chốt vùng
window.addEventListener("mouseup", () => {
  if (!isDragging) return;
  isDragging = false;
  selectionRect = normalizeRect(selectionRect);
  drawOverlay();
  ipcRenderer.send("region-selected");
});

// main gọi 'capture-now' khi bấm Q
ipcRenderer.on("capture-now", () => {
  if (!selectionRect) return;
  const rect = normalizeRect(selectionRect);
  if (!rect || rect.width < 2 || rect.height < 2) return;

  // gửi cho main để chụp
  ipcRenderer.send("capture-region", rect);
});
