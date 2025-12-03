// main.js
const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  dialog,
  desktopCapturer,
  screen,
} = require("electron");
const path = require("path");
const fs = require("fs");

let mainWindow = null;
let overlayWindow = null;
let saveFolder = null;
let baseName = "";
let isCaptureMode = false;

/* ==========================
   TẠO MAIN WINDOW
========================== */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 240,
    resizable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.removeMenu();

  mainWindow.loadFile(path.join(__dirname, "ui.html"));

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/* ==========================
   TẠO OVERLAY WINDOW
========================== */
function createOverlayWindow() {
  if (overlayWindow) return;

  const display = screen.getPrimaryDisplay();
  const { width, height } = display.workAreaSize;

  overlayWindow = new BrowserWindow({
    width,
    height,
    x: display.bounds.x,
    y: display.bounds.y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    fullscreen: true,
    resizable: false,
    movable: false,
    focusable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  overlayWindow.setMenuBarVisibility(false);
  overlayWindow.loadFile(path.join(__dirname, "overlay.html"));

  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });
}

function destroyOverlayWindow() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.close();
    overlayWindow = null;
  }
}

/* ==========================
   HÀM CHỤP VÙNG (KHÔNG DÙNG SHARP)
========================== */
async function captureRegion(rect) {
  const shouldHideOverlay =
    overlayWindow &&
    !overlayWindow.isDestroyed() &&
    overlayWindow.isVisible();

  try {
    if (shouldHideOverlay) {
      overlayWindow.hide();
      await new Promise((r) => setTimeout(r, 150));
    }

    // Folder mặc định
    if (!saveFolder) {
      saveFolder = path.join(app.getPath("pictures"), "caps");
      if (!fs.existsSync(saveFolder)) {
        fs.mkdirSync(saveFolder, { recursive: true });
      }
      mainWindow?.webContents.send("update-save-folder", saveFolder);
    }

    const display = screen.getPrimaryDisplay();
    const { width: dispW, height: dispH } = display.size;

    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: { width: dispW, height: dispH },
    });
    if (!sources.length) return;

    const nativeImg = sources[0].thumbnail; // NativeImage

    // chuẩn hoá + clamp rect
    let left = Math.max(0, Math.round(rect.x));
    let top = Math.max(0, Math.round(rect.y));
    let w = Math.max(1, Math.round(rect.width));
    let h = Math.max(1, Math.round(rect.height));

    if (left + w > dispW) w = dispW - left;
    if (top + h > dispH) h = dispH - top;
    if (w <= 0 || h <= 0) return;

    // crop bằng NativeImage
    const cropped = nativeImg.crop({ x: left, y: top, width: w, height: h });
    const pngBuffer = cropped.toPNG();

    // tên file gợi ý
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .replace("T", "_")
      .replace("Z", "");

    const suggestedName =
      baseName && baseName.trim() !== ""
        ? `${baseName.trim()}_${timestamp}.png`
        : `${timestamp}.png`;

    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: "Lưu ảnh",
      defaultPath: path.join(saveFolder, suggestedName),
      filters: [{ name: "PNG Image", extensions: ["png"] }],
    });

    if (canceled || !filePath) return;

    saveFolder = path.dirname(filePath);
    mainWindow?.webContents.send("update-save-folder", saveFolder);

    fs.writeFileSync(filePath, pngBuffer);
    mainWindow?.webContents.send("capture-saved", filePath);
  } catch (err) {
    console.error("captureRegion error:", err);
    mainWindow?.webContents.send("capture-error", err.message);
  } finally {
    if (
      isCaptureMode &&
      overlayWindow &&
      !overlayWindow.isDestroyed() &&
      shouldHideOverlay
    ) {
      overlayWindow.show();
    }
  }
}

/* ==========================
   APP EVENTS
========================== */
app.whenReady().then(() => {
  createMainWindow();
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

/* ==========================
   IPC — UI GỬI LÊN
========================== */

ipcMain.handle("select-save-folder", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory", "createDirectory"],
  });

  if (!result.canceled && result.filePaths?.length) {
    saveFolder = result.filePaths[0];
    return saveFolder;
  }
  return null;
});

ipcMain.on("start-capture-mode", () => {
  if (isCaptureMode) return;
  isCaptureMode = true;

  createOverlayWindow();

  // Q → chụp
  globalShortcut.register("Q", () => {
    overlayWindow?.webContents.send("capture-now");
  });

  // D → thoát capture mode
  globalShortcut.register("D", () => {
    if (!isCaptureMode) return;

    globalShortcut.unregister("Q");
    globalShortcut.unregister("D");
    destroyOverlayWindow();
    isCaptureMode = false;

    mainWindow?.webContents.send("capture-mode-changed", false);
  });

  mainWindow?.webContents.send("capture-mode-changed", true);
});

ipcMain.on("capture-region", (evt, rect) => {
  if (rect?.width && rect?.height) {
    captureRegion(rect);
  }
});

ipcMain.on("app-quit", () => app.quit());
