/* Configuración central: aquí se cambian los datos del producto y los
   criterios de detección sin tocar el resto del código. */
window.ARApp = window.ARApp || {};

ARApp.config = {
  product: {
    name: "Piso de Marmol",
    color: "Negro",
    available: true,
    url: "https://tendenciainterior.com/"
  },

  /* Textos impresos en la placa. El QR no se usa. */
  plate: {
    keywords: ["QUANTUM", "ZQT2", "GRAY", "DALTILE", "60X120", "RECT"],
    keyRequired: ["QUANTUM", "ZQT2"], // al menos una debe coincidir
    minMatches: 3,                    // coincidencias mínimas en total
    minSimilarity: 0.75,              // tolerancia a errores de lectura (0-1)
    minWordConfidence: 20
  },

  ocr: {
    lang: "eng",
    maxWidth: 1280,   // ancho máximo del cuadro analizado (menos = más rápido)
    loopDelayMs: 50
  },

  tracking: {
    windowSize: 3,    // últimos N análisis
    confirmHits: 2,   // aciertos necesarios para mostrar la etiqueta
    lostAfterMs: 2500,// tiempo sin ver la placa antes de ocultar
    smoothing: 0.25   // 0-1, mayor = sigue más rápido
  }
};
