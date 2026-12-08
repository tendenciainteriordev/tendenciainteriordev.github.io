(function (A) {
  const cfg = A.config;
  const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  const video = document.getElementById("camera");
  const statusEl = document.getElementById("status");
  const startScreen = document.getElementById("start-screen");
  const startButton = document.getElementById("start-button");
  const startError = document.getElementById("start-error");
  const work = document.createElement("canvas");

  const history = [];
  let lastSeen = 0;
  let shown = false;

  function setStatus(text, ok) {
    statusEl.hidden = !text;
    statusEl.textContent = text || "";
    statusEl.classList.toggle("status--ok", !!ok);
  }

  function onProgress(m) {
    if (m.status === "recognizing text") return;
    const pct = typeof m.progress === "number" ? " " + Math.round(m.progress * 100) + "%" : "";
    setStatus("Cargando motor de reconocimiento…" + pct);
  }

  function handle(res, frame) {
    const p = cfg.tracking;
    history.push(res.found);
    if (history.length > p.windowSize) history.shift();
    const hits = history.filter(Boolean).length;

    if (res.found) {
      lastSeen = Date.now();
      A.overlay.setTarget(res.bbox, frame);
      if (!shown && hits >= p.confirmHits) {
        shown = true;
        A.overlay.show();
        setStatus("Placa detectada", true);
      }
    } else if (shown && Date.now() - lastSeen > p.lostAfterMs) {
      shown = false;
      A.overlay.hide();
      setStatus("Buscando placa…");
    }
  }

  async function loop() {
    for (;;) {
      if (document.hidden) { await sleep(300); continue; }
      const frame = A.camera.captureFrame(work, cfg.ocr.maxWidth);
      if (frame) {
        try {
          handle(await A.detector.analyze(work), frame);
        } catch (err) {
          console.error("Error de análisis:", err);
          await sleep(500);
        }
      }
      await sleep(cfg.ocr.loopDelayMs);
    }
  }

  async function start() {
    startButton.disabled = true;
    startError.hidden = true;
    try {
      A.overlay.init();
      await A.camera.start(video);
      startScreen.hidden = true;
      setStatus("Cargando motor de reconocimiento…");
      await A.detector.init(onProgress);
      setStatus("Buscando placa…");
      loop();
    } catch (err) {
      console.error(err);
      startButton.disabled = false;
      startScreen.hidden = false;
      startError.hidden = false;
      startError.textContent = err && err.name === "NotAllowedError"
        ? "Permiso de cámara denegado. Habilítalo en el navegador e inténtalo de nuevo."
        : "No se pudo iniciar: " + (err && err.message ? err.message : err);
    }
  }

  startButton.addEventListener("click", start);
})(window.ARApp);
