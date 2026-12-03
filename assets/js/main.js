;(function () {
  'use strict';

  const DEBOUNCE_MS = 12;

  function debounce(fn, ms) {
    let timer;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  /* ── Nav scroll shadow ── */
  const nav = document.querySelector('.nav');
  function toggleNavShadow() {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 32);
  }
  window.addEventListener('scroll', debounce(toggleNavShadow, DEBOUNCE_MS), { passive: true });
  toggleNavShadow();

  /* ── Hamburger menu ── */
  const hamburger = document.querySelector('.nav-hamburger');
  const mobileMenu = document.querySelector('.nav-mobile');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () {
      const open = mobileMenu.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', String(open));
    });
  }

  /* ── Close mobile menu on nav link click ── */
  if (mobileMenu && hamburger) {
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ── Close mobile menu on resize ── */
  window.addEventListener('resize', debounce(function () {
    if (window.innerWidth > 960 && mobileMenu) {
      mobileMenu.classList.remove('open');
      if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
    }
  }, 150));
  /* ── Marquee: pausa táctil + resaltado temporal ── */
  document.querySelectorAll('.marquee-item').forEach(function (item) {
    var resumeTimer;
    function pause() {
      var row = item.closest('.marquee-row');
      if (!row) return;
      clearTimeout(resumeTimer);
      row.classList.add('is-paused');
      item.classList.add('is-active');
    }
    function resume() {
      var row = item.closest('.marquee-row');
      if (!row) return;
      resumeTimer = setTimeout(function () {
        row.classList.remove('is-paused');
        item.classList.remove('is-active');
      }, 600);
    }
    if ('PointerEvent' in window) {
      item.addEventListener('pointerdown', pause);
      item.addEventListener('pointerup', resume);
      item.addEventListener('pointercancel', resume);
    } else {
      item.addEventListener('touchstart', pause, { passive: true });
      item.addEventListener('touchend', resume);
    }
  });
  /* ── Qué hacemos: carrusel what-we-build ── */
  const wwbRoot = document.querySelector('.what-we-build');
  if (wwbRoot) {
    const wwbSlides = Array.from(wwbRoot.querySelectorAll('.wwb-slide'));
    const wwbDots = Array.from(wwbRoot.querySelectorAll('.wwb-dot'));
    const wwbToggle = wwbRoot.querySelector('.wwb-toggle');
    const wwbStage = wwbRoot.querySelectorAll('.wwb-stage');
    const wwbCarousel = wwbRoot.querySelector('.wwb-container');
    const wwbReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wwbInterval = 5000;
    let wwbIndex = 0;
    let wwbPaused = wwbReduce; /* arranca pausado si reduce-motion */
    let wwbVisible = false;
    let wwbHover = false;
    let wwbTimer = null;

    function wwbSyncTimer() {
      const shouldRun = !wwbPaused && wwbVisible && !wwbHover && wwbSlides.length > 1;
      if (shouldRun && !wwbTimer) {
        wwbTimer = setInterval(function () {
          wwbShow(wwbIndex + 1, false);
        }, wwbInterval);
      } else if (!shouldRun && wwbTimer) {
        clearInterval(wwbTimer);
        wwbTimer = null;
      }
    }

    function wwbShow(i, focusDot) {
      if (!wwbSlides.length) return;
      wwbIndex = (i + wwbSlides.length) % wwbSlides.length;
      wwbSlides.forEach(function (slide, idx) {
        const on = idx === wwbIndex;
        if (on) {
          slide.hidden = false;
          slide.classList.remove('is-active');
          void slide.offsetWidth; /* reflow: reinicia la transición */
          slide.classList.add('is-active');
        } else {
          slide.hidden = true;
          slide.classList.remove('is-active');
        }
      });
      wwbDots.forEach(function (dot, idx) {
        const on = idx === wwbIndex;
        dot.setAttribute('aria-selected', String(on));
        dot.setAttribute('tabindex', on ? '0' : '-1');
        if (on && focusDot) dot.focus();
      });
      if (wwbTimer) { clearInterval(wwbTimer); wwbTimer = null; }
      wwbSyncTimer();
    }

    wwbDots.forEach(function (dot, idx) {
      dot.addEventListener('click', function () {
        wwbShow(idx, false);
      });
    });

    wwbRoot.querySelectorAll('.wwb-arrow').forEach(function (btn) {
      btn.addEventListener('click', function () {
        wwbShow(wwbIndex + Number(btn.getAttribute('data-dir')), false);
      });
    });

    wwbRoot.addEventListener('keydown', function (e) {
      const onDot = document.activeElement && document.activeElement.classList.contains('wwb-dot');
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        wwbShow(wwbIndex + 1, onDot);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        wwbShow(wwbIndex - 1, onDot);
      } else if (e.key === 'Home') {
        e.preventDefault();
        wwbShow(0, onDot);
      } else if (e.key === 'End') {
        e.preventDefault();
        wwbShow(wwbSlides.length - 1, onDot);
      }
    });

    /* Swipe horizontal (táctil) */
    if (wwbCarousel) {
      let touchX = null;
      let touchY = null;
      wwbCarousel.addEventListener('touchstart', function (e) {
        const t = e.changedTouches[0];
        touchX = t.clientX;
        touchY = t.clientY;
      }, { passive: true });
      wwbCarousel.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchX;
        const dy = t.clientY - touchY;
        touchX = null;
        touchY = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          wwbShow(wwbIndex + (dx < 0 ? 1 : -1), false);
        }
      }, { passive: true });
    }

    /* Hover sobre la tarjeta: pausa el auto-avance */
    Array.from(wwbStage).forEach(function (stage) {
      stage.addEventListener('pointerenter', function () {
        wwbHover = true;
        wwbSyncTimer();
      });
      stage.addEventListener('pointerleave', function () {
        wwbHover = false;
        wwbSyncTimer();
      });
    });

    /* Pausar / Seguir */
    if (wwbToggle) {
      wwbToggle.addEventListener('click', function () {
        wwbPaused = !wwbPaused;
        wwbToggle.textContent = wwbPaused ? 'Seguir' : 'Pausar';
        wwbToggle.setAttribute('aria-pressed', String(wwbPaused));
        wwbSyncTimer();
      });
      if (wwbPaused) {
        wwbToggle.textContent = 'Seguir';
        wwbToggle.setAttribute('aria-pressed', 'true');
      }
    }

    /* Auto-avance solo visible en pantalla */
    if ('IntersectionObserver' in window) {
      const wwbObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          wwbVisible = entry.isIntersecting;
          wwbSyncTimer();
        });
      }, { threshold: 0.25 });
      wwbObs.observe(wwbRoot);
    } else {
      wwbVisible = true;
      wwbSyncTimer();
    }

    wwbShow(0, false);
  }

  /* ── Cómo trabajamos: etapa activa ── */
  var processCards = Array.prototype.slice.call(document.querySelectorAll('.process-card'));
  var processNodes = document.querySelectorAll('.process-timeline .process-node');
  function setProcessStep(index) {
    processCards.forEach(function (card, i) { card.classList.toggle('is-active', i === index); });
    processNodes.forEach(function (node, i) { node.classList.toggle('is-active', i === index); });
  }
  processCards.forEach(function (card, idx) {
    card.addEventListener('pointerenter', function () { setProcessStep(idx); });
    card.addEventListener('focus', function () { setProcessStep(idx); });
    card.addEventListener('click', function () { setProcessStep(idx); });
  });

  /* ── Proyectos: modal de resumen rápido ── */
  var PROJECTS_DATA = [
    {
      category: 'Gestión comercial · PyMEs y comercios',
      title: 'CRM Comercial a Medida',
      problem: 'Las consultas llegan por WhatsApp, los presupuestos se pierden en hojas de cálculo y nadie sabe en qué etapa está cada cliente. El equipo pierde tiempo buscando información en lugar de vender.',
      solution: 'Centralizamos consultas, presupuestos y clientes en un tablero único: cada conversación queda asignada, con historial, montos y próximos pasos visibles de un vistazo.',
      features: [
        'Registro de consultas y clientes con historial de WhatsApp',
        'Presupuestos con estados y seguimiento de cierre',
        'Tablero de ventas con métricas de consultas y conversión'
      ],
      ctaLabel: 'Ver página de detalle y video ↗',
      ctaHref: 'proyecto-crm.html',
      ctaExternal: false
    },
    {
      category: 'Gestión operativa · Stock, compras y administración',
      title: 'ERP de Gestión Operativa',
      problem: 'El stock vive en planillas, las compras se anotan a mano y la caja cierra tarde. Cada área trabaja con información distinta y los errores se descubren cuando ya es tarde.',
      solution: 'Unificamos inventario, compras, pedidos, caja diaria y cuentas corrientes en una sola plataforma con permisos por rol y trazabilidad de cada movimiento.',
      features: [
        'Control de stock con alertas de reposición y movimientos',
        'Compras, pedidos y caja diaria conectados entre sí',
        'Cuentas corrientes y reportes para administración'
      ],
      ctaLabel: 'Ver página de detalle y video ↗',
      ctaHref: 'proyecto-erp.html',
      ctaExternal: false
    },
    {
      category: 'Web comercial · Captación y consultas',
      title: 'Sitios Web que Generan Consultas',
      problem: 'Muchas webs se ven bien pero no convierten: tardan en cargar, se rompen en el celular y no queda claro qué hacer después de entrar.',
      solution: 'Diseñamos páginas rápidas y claras, con llamados a la acción directos a WhatsApp, contenido pensado para el celular y un panel simple para actualizarlo sin depender de nadie.',
      features: [
        'Diseño responsive optimizado para velocidad',
        'Botón directo a WhatsApp y formularios de consulta',
        'Panel simple para actualizar contenidos'
      ],
      ctaLabel: 'Consultar por un proyecto similar ↗',
      ctaHref: 'https://calendly.com/gussiciliano/30min',
      ctaExternal: true
    },
    {
      category: 'App móvil · Uso diario',
      title: 'Yaya — Recordatorios Simples por Voz',
      problem: 'Las apps del día a día suelen ser confusas para adultos mayores: muchas pantallas, letras chicas y funciones que no se usan.',
      solution: 'Diseñamos una app simple, con voz como entrada principal y recordatorios claros, pensada para usarse todos los días sin curva de aprendizaje.',
      features: [
        'Recordatorios por voz fáciles de crear',
        'Interfaz grande, simple y accesible',
        'Notificaciones claras para uso diario'
      ],
      ctaLabel: 'Consultar por un proyecto similar ↗',
      ctaHref: 'https://calendly.com/gussiciliano/30min',
      ctaExternal: true
    }
  ];

  var projectModal = document.getElementById('project-modal');
  if (projectModal && typeof projectModal.showModal === 'function') {
    var modalCategory = document.getElementById('modal-project-category');
    var modalTitle = document.getElementById('modal-project-title');
    var modalProblem = document.getElementById('modal-project-problem');
    var modalSolution = document.getElementById('modal-project-solution');
    var modalFeatures = document.getElementById('modal-project-features');
    var modalCta = document.getElementById('modal-project-cta');
    var modalClose = projectModal.querySelector('.project-modal-close');

    function openProjectModal(index) {
      var data = PROJECTS_DATA[index];
      if (!data) return;
      modalCategory.textContent = data.category;
      modalTitle.textContent = data.title;
      modalProblem.textContent = data.problem;
      modalSolution.textContent = data.solution;
      modalFeatures.innerHTML = '';
      data.features.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        modalFeatures.appendChild(li);
      });
      modalCta.textContent = data.ctaLabel;
      modalCta.setAttribute('href', data.ctaHref);
      if (data.ctaExternal) {
        modalCta.setAttribute('target', '_blank');
        modalCta.setAttribute('rel', 'noopener noreferrer');
      } else {
        modalCta.removeAttribute('target');
        modalCta.removeAttribute('rel');
      }
      projectModal.showModal();
    }

    document.querySelectorAll('[data-project]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openProjectModal(parseInt(this.getAttribute('data-project'), 10));
      });
    });

    if (modalClose) {
      modalClose.addEventListener('click', function () {
        projectModal.close();
      });
    }

    /* Clic en el backdrop (el diálogo él mismo, fuera de .project-modal-inner) */
    projectModal.addEventListener('click', function (event) {
      if (event.target === projectModal) {
        projectModal.close();
      }
    });
  }
  /* ── Contact form (static hosting → mailto) ── */
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    var formStatus = document.getElementById('form-status');
    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      var nombre = (contactForm.elements.nombre.value || '').trim();
      var empresa = (contactForm.elements.empresa.value || '').trim();
      var necesidad = (contactForm.elements.necesidad.value || '').trim();
      var mensaje = (contactForm.elements.mensaje.value || '').trim();
      var subject = 'Consulta web — ' + nombre + (empresa ? ' (' + empresa + ')' : '');
      var lines = [
        'Nombre: ' + nombre,
        'Empresa o rubro: ' + (empresa || 'No indicada'),
        'Necesidad: ' + (necesidad || 'No indicada'),
        '',
        'Mensaje:',
        mensaje || '(sin detalle)'
      ];
      if (formStatus) {
        formStatus.hidden = false;
        formStatus.textContent = '¡Gracias, ' + nombre + '! Se abrió tu cliente de correo con el mensaje listo para enviar a gussiciliano@gmail.com.';
      }
      window.location.href = 'mailto:gussiciliano@gmail.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(lines.join('\r\n'));
    });
  }

})();
