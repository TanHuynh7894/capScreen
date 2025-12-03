// ui.js
const { ipcRenderer } = require("electron");

window.addEventListener("DOMContentLoaded", () => {
  const chooseFolderBtn = document.getElementById("choose-folder-btn");
  const saveFolderLabel = document.getElementById("save-folder-label");
  const startBtn = document.getElementById("start-btn");
  const doneBtn = document.getElementById("done-btn");
  const closeBtn = document.getElementById("close-btn");
  const statusBar = document.getElementById("status-bar");

  function setStatus(msg) {
    statusBar.textContent = msg || "";
  }

  // chọn folder
  chooseFolderBtn.addEventListener("click", async () => {
    const folder = await ipcRenderer.invoke("select-save-folder");
    if (folder) {
      saveFolderLabel.textContent = folder;
      setStatus(`Save folder: ${folder}`);
    }
  });

  // Start -> bật overlay mode
  startBtn.addEventListener("click", () => {
    ipcRenderer.send("start-capture-mode");
  });

  // Done -> tắt overlay mode
  doneBtn.addEventListener("click", () => {
    ipcRenderer.send("stop-capture-mode");
  });

  // Close app
  closeBtn.addEventListener("click", () => {
    ipcRenderer.send("app-quit");
  });

  // từ main gửi event capture mode
  ipcRenderer.on("capture-mode-changed", (event, isOn) => {
    if (isOn) {
      startBtn.disabled = true;
      doneBtn.disabled = false;
      setStatus("Capture mode ON. Press Q to capture.");
    } else {
      startBtn.disabled = false;
      doneBtn.disabled = true;
      setStatus("Capture mode OFF.");
    }
  });

  // update folder từ main
  ipcRenderer.on("update-save-folder", (event, folder) => {
    if (folder) {
      saveFolderLabel.textContent = folder;
    }
  });

  // thông báo lưu thành công
  ipcRenderer.on("capture-saved", (event, fullPath) => {
    setStatus(`Saved: ${fullPath}`);
  });

  ipcRenderer.on("capture-error", (event, msg) => {
    setStatus(`Error: ${msg}`);
  });
});
