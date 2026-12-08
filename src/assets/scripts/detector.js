(function (A) {
  const cfg = A.config;
  let worker = null;

  /* Normaliza para tolerar confusiones típicas del OCR (O/0, I/L/1, Z/2, S/5). */
  function norm(s) {
    return String(s).toUpperCase().replace(/[^A-Z0-9]/g, "")
      .replace(/O/g, "0").replace(/[IL]/g, "1").replace(/Z/g, "2").replace(/S/g, "5");
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(
          prev[j] + 1, cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
      prev = cur;
    }
    return prev[n];
  }

  function similarity(a, b) {
    return 1 - lev(a, b) / Math.max(a.length, b.length);
  }

  function extractWords(data) {
    if (data.words && data.words.length) return data.words;
    const out = [];
    (data.blocks || []).forEach(function (b) {
      (b.paragraphs || []).forEach(function (p) {
        (p.lines || []).forEach(function (l) {
          (l.words || []).forEach(function (w) { out.push(w); });
        });
      });
    });
    return out;
  }

  /* Busca en las palabras leídas los textos propios de la placa. */
  function match(words) {
    const p = cfg.plate;
    const found = [];

    p.keywords.forEach(function (kw) {
      const nk = norm(kw);
      let best = null;
      words.forEach(function (w) {
        if (!w.bbox || (w.confidence || 0) < p.minWordConfidence) return;
        const nw = norm(w.text);
        if (!nw) return;
        const sim = similarity(nw, nk);
        if (sim >= p.minSimilarity && (!best || sim > best.sim)) {
          best = { keyword: kw, word: w, sim: sim };
        }
      });
      if (best) found.push(best);
    });

    /* Solo cuentan los textos cercanos entre sí (mismo bloque de la placa). */
    const anchors = found.filter(function (f) { return p.keyRequired.indexOf(f.keyword) !== -1; });
    let bestCluster = [];

    anchors.forEach(function (a) {
      const h = Math.max(8, a.word.bbox.y1 - a.word.bbox.y0);
      const ax = (a.word.bbox.x0 + a.word.bbox.x1) / 2;
      const ay = (a.word.bbox.y0 + a.word.bbox.y1) / 2;
      const members = found.filter(function (f) {
        const cx = (f.word.bbox.x0 + f.word.bbox.x1) / 2;
        const cy = (f.word.bbox.y0 + f.word.bbox.y1) / 2;
        return Math.abs(cx - ax) <= 12 * h && Math.abs(cy - ay) <= 6 * h;
      });
      if (members.length > bestCluster.length) bestCluster = members;
    });

    if (bestCluster.length < p.minMatches) return { found: false, matches: bestCluster.length };

    const bbox = bestCluster.reduce(function (acc, m) {
      return {
        x0: Math.min(acc.x0, m.word.bbox.x0), y0: Math.min(acc.y0, m.word.bbox.y0),
        x1: Math.max(acc.x1, m.word.bbox.x1), y1: Math.max(acc.y1, m.word.bbox.y1)
      };
    }, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });

    return { found: true, bbox: bbox, matches: bestCluster.length };
  }

  async function init(onProgress) {
    worker = await Tesseract.createWorker(cfg.ocr.lang, 1, {
      logger: function (m) { if (onProgress) onProgress(m); }
    });
    await worker.setParameters({
      tessedit_pageseg_mode: "11", // texto disperso
      preserve_interword_spaces: "1"
    });
  }

  async function analyze(canvas) {
    const result = await worker.recognize(canvas);
    return match(extractWords(result.data));
  }

  A.detector = { init: init, analyze: analyze, match: match, norm: norm };
})(window.ARApp);
