(function (A) {
  const cfg = A.config;
  const els = {};
  let target = null, current = null, visible = false;

  function init() {
    els.layer = document.getElementById("ar-layer");
    els.outline = document.getElementById("ar-outline");
    els.label = document.getElementById("ar-label");

    const p = cfg.product;
    document.getElementById("ar-name").textContent = p.name;
    document.getElementById("ar-color").textContent = p.color;
    const av = document.getElementById("ar-available");
    av.textContent = p.available ? "Sí" : "No";
    av.className = p.available ? "is-yes" : "is-no";
    document.getElementById("ar-link").href = p.url;

    requestAnimationFrame(tick);
  }

  /* Convierte coordenadas del cuadro analizado a coordenadas de pantalla
     (el video usa object-fit: cover). */
  function toScreen(b, frame) {
    const W = els.layer.clientWidth, H = els.layer.clientHeight;
    const k = Math.max(W / frame.videoWidth, H / frame.videoHeight);
    const ox = (W - frame.videoWidth * k) / 2;
    const oy = (H - frame.videoHeight * k) / 2;
    const f = k / frame.scale;
    return { x: b.x0 * f + ox, y: b.y0 * f + oy, w: (b.x1 - b.x0) * f, h: (b.y1 - b.y0) * f };
  }

  function setTarget(bbox, frame) {
    const r = toScreen(bbox, frame);
    const padX = r.w * 0.08 + 8, padY = r.h * 0.12 + 8;
    target = { x: r.x - padX, y: r.y - padY, w: r.w + padX * 2, h: r.h + padY * 2 };
    if (!current) current = Object.assign({}, target);
  }

  function show() {
    visible = true;
    els.outline.hidden = false;
    els.label.hidden = false;
  }

  function hide() {
    visible = false;
    target = current = null;
    els.outline.hidden = true;
    els.label.hidden = true;
  }

  function tick() {
    requestAnimationFrame(tick);
    if (!visible || !target || !current) return;

    const s = cfg.tracking.smoothing;
    ["x", "y", "w", "h"].forEach(function (k) {
      current[k] += (target[k] - current[k]) * s;
    });

    els.outline.style.width = current.w + "px";
    els.outline.style.height = current.h + "px";
    els.outline.style.transform = "translate(" + current.x + "px," + current.y + "px)";

    const W = els.layer.clientWidth, H = els.layer.clientHeight;
    const lw = els.label.offsetWidth, lh = els.label.offsetHeight;
    const cx = current.x + current.w / 2;
    const left = Math.min(Math.max(cx - lw / 2, 8), Math.max(8, W - lw - 8));
    let top = current.y - lh - 18;
    const below = top < 8;
    if (below) top = current.y + current.h + 18;
    top = Math.min(Math.max(top, 8), Math.max(8, H - lh - 8));

    els.label.classList.toggle("ar-label--below", below);
    els.label.style.setProperty("--arrow-x", Math.min(Math.max(cx - left, 20), lw - 20) + "px");
    els.label.style.transform = "translate(" + left + "px," + top + "px)";
  }

  A.overlay = { init: init, setTarget: setTarget, show: show, hide: hide };
})(window.ARApp);
