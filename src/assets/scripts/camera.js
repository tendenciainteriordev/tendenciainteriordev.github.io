(function (A) {
  let stream = null;
  let video = null;

  async function start(videoEl) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Este navegador o contexto no permite usar la cámara. Abre el sitio con HTTPS.");
    }
    video = videoEl;
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    });
    video.srcObject = stream;
    await video.play();
  }

  /* Dibuja el cuadro actual en `canvas` (reducido y en escala de grises)
     y devuelve los datos necesarios para mapear coordenadas a pantalla. */
  function captureFrame(canvas, maxWidth) {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) return null;
    const scale = Math.min(1, maxWidth / vw);
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.filter = "grayscale(1) contrast(1.35)";
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return { videoWidth: vw, videoHeight: vh, scale: scale };
  }

  A.camera = { start: start, captureFrame: captureFrame };
})(window.ARApp);
