;(function () {
  'use strict';

  /* ── Configuración ── */
  var LOGO_SRC = 'assets/img/brand/logo-sicilia.svg';
  var COLORS = [ // desktop (>=900px): tonos de marca con mayor presencia (pesos que suman 1)
    { c: 'rgba(96, 165, 250, 0.96)', w: 0.4 },
    { c: 'rgba(56, 189, 248, 0.92)', w: 0.35 },
    { c: 'rgba(147, 197, 253, 0.88)', w: 0.25 }
  ];
  var COLORS_SMALL = [ // <900px: logo arriba del texto → mayor opacidad y brillo
    { c: 'rgba(96, 165, 250, 0.92)', w: 0.4 },
    { c: 'rgba(56, 189, 248, 0.88)', w: 0.35 },
    { c: 'rgba(147, 197, 253, 0.85)', w: 0.25 }
  ];
  var COUNT_DESKTOP = 3400, COUNT_TABLET = 1300, COUNT_MOBILE = 1100;
  var MOBILE_BP = 900;                  // tablet/mobile: hasta 900px (mismo breakpoint que el CSS)
  var TABLET_BP = 600;                  // rango tablet: 600–899px
  var SAMPLE_STEP = 2;                  // muestreo: 1 pixel cada N (más nítido)
  var DPR_MAX = 2;
  var EASE_MIN = 0.04, EASE_MAX = 0.09; // easing por partícula
  var REPEL_RADIUS = 110, REPEL_FORCE = 4;
  var RESIZE_DEBOUNCE = 200;
  var ASPECT_FALLBACK = 1.4;            // proporción por defecto si la imagen no carga

  /* ── Referencias y estado ── */
  var canvas = document.getElementById('hero-canvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var hero = canvas.closest('.hero');
  if (!hero) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var width = 0, height = 0, dpr = 1;
  var particles = [];
  var pointer = { x: 0, y: 0, active: false };
  var rafId = 0;
  var logoImg = null;
  var lastWindowWidth = window.innerWidth;

  /* ── Utilidades ── */
  function rand(min, max) { return min + Math.random() * (max - min); }

  function debounce(fn, ms) {
    var timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  function targetCount() {
    // 3400 desktop / 1300 tablet / 1100 mobile
    if (window.innerWidth >= MOBILE_BP) return COUNT_DESKTOP;
    if (window.innerWidth >= TABLET_BP) return COUNT_TABLET;
    return COUNT_MOBILE;
  }

  /* Color por partícula según peso de la paleta (brillo extra en <900px) */
  function pickColor() {
    var pal = width < MOBILE_BP ? COLORS_SMALL : COLORS;
    var r = Math.random(), acc = 0;
    for (var i = 0; i < pal.length; i++) {
      acc += pal[i].w;
      if (r < acc) return pal[i].c;
    }
    return pal[0].c;
  }

  /* ── Blindaje: estilos base del canvas por JS (nunca en el flujo normal) ── */
  function setupCanvasStyles() {
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '1';
    canvas.style.pointerEvents = 'none';
  }

  /* ── Tamaño del canvas: DPR máximo 2 y alto acotado al viewport ── */
  function resizeCanvas() {
    setupCanvasStyles(); // siempre antes de medir, para que el canvas quede fuera del flujo
    var rect = hero.getBoundingClientRect();
    width = Math.max(1, rect.width);
    // alto acotado: evita el bucle de crecimiento (hero/clientHeight vs viewport)
    height = Math.max(1, Math.min(hero.clientHeight, window.innerHeight));
    dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ── Caja del logo: proporción real de la imagen, compacta y bien ubicada ── */
  function logoFit() {
    // proporción real (evita aplanar el ícono); fallback si naturalWidth = 0
    var aspect = (logoImg && logoImg.naturalWidth && logoImg.naturalHeight)
      ? logoImg.naturalWidth / logoImg.naturalHeight
      : ASPECT_FALLBACK;

    var logoW, cx, cy;
    if (width >= MOBILE_BP) {
      // desktop (>=900px): ancho 380–420px, centro en x=72%, y=50%
      logoW = Math.min(420, Math.max(380, width * 0.32));
      cx = width * 0.72;
      cy = height * 0.5;
    } else if (width >= TABLET_BP) {
      logoW = 200;
      cx = width * 0.5;
      cy = 130;
    } else {
      logoW = 175;
      cx = width * 0.5;
      cy = 117;
    }
    var logoH = logoW / aspect;
    return { x: cx - logoW / 2, y: cy - logoH / 2, w: logoW, h: logoH };
  }

  /* ── Muestreo: dibujar logo en canvas oculto y leer píxeles no transparentes ── */
  function sampleTargets(count) {
    var fit = logoFit();
    var sw = Math.max(1, Math.round(fit.w));
    var sh = Math.max(1, Math.round(fit.h));
    var off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    var octx = off.getContext('2d');
    octx.drawImage(logoImg, 0, 0, sw, sh);

    var data = octx.getImageData(0, 0, sw, sh).data;
    // <900px: muestreo fino (1px) y umbral de alfa bajo — el anti-aliasing de trazos
    // finos baja el alpha y con umbral alto se pierden líneas. Desktop: paso 2, alfa 128.
    var small = width < MOBILE_BP;
    var step = small ? 1 : SAMPLE_STEP;
    var alphaMin = small ? 45 : 128;
    var jit = small ? 0.5 : 0.7; // jitter de relleno más apretado en <900px
    var pts = [];
    function opaque(x, y) {
      if (x < 0 || y < 0 || x >= sw || y >= sh) return false;
      return data[(y * sw + x) * 4 + 3] > alphaMin;
    }
    var R = 2;
    for (var y = 0; y < sh; y += step) {
      for (var x = 0; x < sw; x += step) {
        if (opaque(x, y)) { // alfa > umbral = forma del logo
          var hot = opaque(x - R, y) && opaque(x + R, y) && opaque(x, y - R) && opaque(x, y + R) &&
            opaque(x - R, y - R) && opaque(x + R, y - R) && opaque(x - R, y + R) && opaque(x + R, y + R);
          pts.push({ x: fit.x + x, y: fit.y + y, hot: hot });
        }
      }
    }
    if (!pts.length) return pts;

    // mezclar (Fisher-Yates parcial) y recortar al objetivo
    for (var i = 0; i < pts.length && i < count; i++) {
      var j = i + Math.floor(Math.random() * (pts.length - i));
      var tmp = pts[i]; pts[i] = pts[j]; pts[j] = tmp;
    }
    if (pts.length > count) pts.length = count;

    // si el logo muestreó menos puntos, relleno con jitter
    while (pts.length < count) {
      var p = pts[Math.floor(Math.random() * pts.length)];
      pts.push({ x: p.x + rand(-jit, jit), y: p.y + rand(-jit, jit), hot: p.hot });
    }
    return pts;
  }

  /* ── Crear partículas: arranque aleatorio, destino = píxel del logo ── */
  function buildParticles() {
    var targets = sampleTargets(targetCount());
    var minSize = width < MOBILE_BP ? 1.6 : 1.65;
    var maxSize = width < MOBILE_BP ? 2.4 : 2.5;
    particles = targets.map(function (t) {
      return {
        x: rand(0, width), y: rand(0, height),   // posición inicial aleatoria
        tx: t.x, ty: t.y,                        // destino (píxel del logo)
        ease: rand(EASE_MIN, EASE_MAX),          // easing suave y variable
        size: rand(minSize, maxSize),
        color: t.hot ? 'rgba(224, 242, 254, 0.95)' : pickColor()
      };
    });
  }

  /* ── Dibujar (estático para reduced-motion) ── */
  function render(staticMode) {
    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (staticMode) {
        p.x = p.tx; p.y = p.ty;
      } else {
        // easing hacia el destino
        p.x += (p.tx - p.x) * p.ease;
        p.y += (p.ty - p.y) * p.ease;
        // repeler con mouse/touch; al alejarse el easing lo devuelve
        if (pointer.active) {
          var dx = p.x - pointer.x, dy = p.y - pointer.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < REPEL_RADIUS * REPEL_RADIUS && d2 > 0.01) {
            var d = Math.sqrt(d2);
            var force = (1 - d / REPEL_RADIUS) * REPEL_FORCE;
            p.x += (dx / d) * force;
            p.y += (dy / d) * force;
          }
        }
      }
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }

  /* ── Bucle de animación ── */
  function frame() {
    render(false);
    rafId = requestAnimationFrame(frame);
  }
  function startLoop() {
    if (!rafId && !reduceMotion) rafId = requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  /* ── Interacción: mouse y toque sobre .hero repelen (canvas con pointer-events: none) ── */
  function bindPointer() {
    function move(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.active = true;
    }
    hero.addEventListener('mousemove', function (e) { move(e.clientX, e.clientY); }, { passive: true });
    hero.addEventListener('mouseleave', function () { pointer.active = false; });
    hero.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (t) move(t.clientX, t.clientY);
    }, { passive: true });
    hero.addEventListener('touchend', function () { pointer.active = false; }, { passive: true });
    hero.addEventListener('touchcancel', function () { pointer.active = false; }, { passive: true });
  }

  /* ── Pausa con IntersectionObserver cuando el hero no es visible ── */
  function observeVisibility() {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      if (reduceMotion) return;
      if (entries[0].isIntersecting) startLoop();
      else stopLoop();
    }, { threshold: 0 }).observe(hero);
  }

  /* ── Reconstruir tras resize ── */
  function rebuild() {
    resizeCanvas();
    if (!logoImg) return;
    buildParticles();
    if (reduceMotion) render(true);
    // si estaba animando, el bucle sigue con los nuevos destinos
  }

  /* ── Init: ciego el canvas de inmediato, cargo logo, muestreo y arranque ── */
  setupCanvasStyles(); // fuera del flujo antes de que cargue la imagen

  logoImg = new Image();
  logoImg.onload = function () {
    resizeCanvas();
    buildParticles();
    if (reduceMotion) { render(true); return; } // fondo estático sin animar
    bindPointer();
    observeVisibility();
    startLoop();
  };
  logoImg.onerror = function () { /* sin logo no hay partículas */ };
  logoImg.src = LOGO_SRC;

  /* ── Resize con debounce: recalcular solo si cambió el ancho de la ventana ── */
  window.addEventListener('resize', debounce(function () {
    if (window.innerWidth === lastWindowWidth) return;
    lastWindowWidth = window.innerWidth;
    rebuild();
  }, RESIZE_DEBOUNCE));
})();
