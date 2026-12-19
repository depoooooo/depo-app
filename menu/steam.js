/* بخار يطلع من صور الأكل (نفس تأثير موقع مطعم 360) — Rising steam over food photos — soft particle wisps on a 2D canvas, no libraries.
   Put data-steam="strength" on a positioned box that contains the photo <img>.
   The img carries data-e="x,y,spread[;x,y,spread]" in image coordinates (0–1),
   so the steam always starts from the food, whatever the crop (object-fit: cover).
   Pauses off-screen and is skipped under prefers-reduced-motion. */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // one soft puff sprite, reused for every particle
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 128;
  { const g = sprite.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.55)");
    r.addColorStop(.7, "rgba(255,255,255,.14)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); }

  // where the picture is drawn inside its <img> box (object-fit: cover + object-position), relative to the steam box
  function imgRect(img, box) {
    const ib = img.getBoundingClientRect(), bb = box.getBoundingClientRect();
    const iw = img.naturalWidth || 1080, ih = img.naturalHeight || 1348;
    const s = Math.max(ib.width / iw, ib.height / ih), w = iw * s, h = ih * s;
    const pos = (getComputedStyle(img).objectPosition || "50% 50%").split(" ").map(v => parseFloat(v) / 100);
    return { x: ib.left - bb.left + (ib.width - w) * (isNaN(pos[0]) ? .5 : pos[0]), y: ib.top - bb.top + (ib.height - h) * (isNaN(pos[1]) ? .5 : pos[1]), w, h };
  }

  function mount(box) {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1";
    box.appendChild(c);
    const g = c.getContext("2d"), strength = parseFloat(box.dataset.steam || "0.7");
    let W = 0, H = 0, dpr = 1, on = false, raf = 0, last = 0, acc = 0;
    const P = [];
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; };
    const active = () => { const on = box.querySelector("img.on"); if (on) return on.dataset.e ? on : null; return box.querySelector("img[data-e]"); };
    function emitters() {
      const img = active(); if (!img) return [];
      const r = imgRect(img, box);
      return img.dataset.e.split(";").map(s => { const [x, y, sp] = s.split(",").map(Number); return { x: r.x + x * r.w, y: r.y + y * r.h, sp: (sp || .15) * r.w, u: r.h / 1000 }; });
    }
    function spawn(E) {
      const e = E[Math.random() * E.length | 0]; if (!e) return;
      const u = e.u; // everything scales with the photo, so phone and desktop look the same
      P.push({ x: e.x + (Math.random() - .5) * e.sp, y: e.y + (Math.random() - .3) * e.sp * .2,
        vx: (Math.random() - .5) * 10 * u, vy: -(36 + Math.random() * 40) * u,
        r: (9 + Math.random() * 12) * u, gr: (30 + Math.random() * 34) * u,
        life: 0, max: 2.6 + Math.random() * 2.4, ph: Math.random() * 6.28, sw: (12 + Math.random() * 18) * u, rot: Math.random() * 6.28 });
    }
    function frame(now) {
      if (!on) return;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      const E = emitters();
      acc += dt * 46; while (acc > 1) { spawn(E); acc--; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "screen";
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.life += dt;
        if (p.life > p.max) { P.splice(i, 1); continue; }
        const k = p.life / p.max;
        p.x += (p.vx + Math.sin(p.ph + p.life * 1.6) * p.sw) * dt; p.y += p.vy * dt; p.vy *= .996;
        const rad = p.r + p.gr * k;
        g.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.1)) * .2 * strength * (1 - k * .3);
        g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(p.rot + p.life * .6) * .35); g.scale(.8, 1.9);
        g.drawImage(sprite, -rad, -rad, rad * 2, rad * 2); g.restore();
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    new ResizeObserver(size).observe(c); size();
    new IntersectionObserver(es => { on = es[0].isIntersecting; cancelAnimationFrame(raf); last = 0; if (on) raf = requestAnimationFrame(frame); }).observe(box);
  }
  // المنيو يترسم بعد ما تجي البيانات: نركّب البخار على أي صندوق جديد بس
  const go = (root = document) => root.querySelectorAll("[data-steam]:not([data-steam-on])").forEach((b) => { b.dataset.steamOn = "1"; mount(b); });
  window.depoSteam = go;
  document.readyState === "loading" ? addEventListener("DOMContentLoaded", () => go()) : go();
})();
