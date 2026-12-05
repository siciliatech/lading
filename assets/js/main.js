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

  function setMobileMenuOpen(open) {
    if (!hamburger || !mobileMenu) return;
    mobileMenu.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
  }

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () {
      setMobileMenuOpen(!mobileMenu.classList.contains('open'));
    });
  }

  /* ── Close mobile menu on nav link click ── */
  if (mobileMenu && hamburger) {
    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setMobileMenuOpen(false);
      });
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && mobileMenu && mobileMenu.classList.contains('open')) {
      setMobileMenuOpen(false);
      if (hamburger) hamburger.focus();
    }
  });

  /* ── Close mobile menu on resize ── */
  window.addEventListener('resize', debounce(function () {
    if (window.innerWidth > 960) {
      setMobileMenuOpen(false);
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
    },
    {
      category: 'Educación · Universidades y colegios',
      title: 'Cognibookia — Plataforma Educativa con IA',
      problem: 'Las instituciones educativas y equipos docentes necesitan herramientas digitales claras para estructurar material de estudio y acompañar a los alumnos sin fricción técnica.',
      solution: 'Desarrollamos una plataforma web intuitiva enfocada en la experiencia de docentes y estudiantes, integrando asistencia inteligente sobre los contenidos de cada materia.',
      features: [
        'Acceso web directo sin instalaciones complejas',
        'Organización por materias, contenidos y seguimiento',
        'Pensada para universidades, institutos y colegios privados'
      ],
      ctaLabel: 'Visitar cognibookia.tech ↗',
      ctaHref: 'https://cognibookia.tech',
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
  /* ── Contact form (web3forms o fallback mailto) ── */
  var WEB3FORMS_KEY = '8538966d-1181-4d7b-873d-0ebf8e95ded1';
  var contactForm = document.getElementById('contact-form');
  if (contactForm) {
    var formStatus = document.getElementById('form-status');
    var submitBtn = contactForm.querySelector('.contact-submit');

    function showStatus(html) {
      if (!formStatus) return;
      formStatus.hidden = false;
      formStatus.innerHTML = html;
    }

    function copyToClipboard(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else {
        var tmp = document.createElement('textarea');
        tmp.value = text;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(tmp);
      }
    }

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      var nombre = (contactForm.elements.nombre.value || '').trim();
      var email = (contactForm.elements.email.value || '').trim();
      var empresa = (contactForm.elements.empresa.value || '').trim();
      var necesidad = (contactForm.elements.necesidad.value || '').trim();
      var mensaje = (contactForm.elements.mensaje.value || '').trim();
      var subject = 'Consulta web — ' + nombre + (empresa ? ' (' + empresa + ')' : '');
      var lines = [
        'Nombre: ' + nombre,
        'Email: ' + email,
        'Empresa o rubro: ' + (empresa || 'No indicada'),
        'Necesidad: ' + (necesidad || 'No indicada'),
        '',
        'Mensaje:',
        mensaje || '(sin detalle)'
      ];
      var consultaText = subject + '\r\n\r\n' + lines.join('\r\n');

      if (WEB3FORMS_KEY) {
        if (submitBtn) submitBtn.disabled = true;
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: subject,
            from_name: nombre,
            email: email,
            empresa: empresa,
            necesidad: necesidad,
            message: lines.join('\r\n')
          })
        })
          .then(function (res) { return res.json(); })
          .then(function (data) {
            if (data && data.success) {
              contactForm.reset();
              showStatus('¡Consulta recibida! Te respondemos por correo a la brevedad.');
            } else {
              throw new Error(data && data.message ? data.message : 'send failed');
            }
          })
          .catch(function () {
            showStatus('No pudimos enviar la consulta. Escribinos a <a href="mailto:gussiciliano@gmail.com">gussiciliano@gmail.com</a>.');
          })
          .then(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
        return;
      }

      showStatus(
        '¡Gracias, ' + nombre + '! Se abrió tu cliente de correo con el mensaje listo para enviar a gussiciliano@gmail.com. ' +
        '<button type="button" class="form-copy">Copiar texto de la consulta</button>'
      );
      var copyBtn = formStatus ? formStatus.querySelector('.form-copy') : null;
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          copyToClipboard(consultaText);
          copyBtn.textContent = 'Copiado ✓';
        });
      }
      window.location.href = 'mailto:gussiciliano@gmail.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(lines.join('\r\n'));
    });
  }

  /* ── Copy email direct button ── */
  var copyEmailBtn = document.getElementById('copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      var email = copyEmailBtn.getAttribute('data-email') || '';
      var actionEl = copyEmailBtn.querySelector('.contact-quick-action');
      var original = actionEl ? actionEl.textContent : '';
      var resetTimer = null;
      function showCopied() {
        if (!actionEl) return;
        actionEl.textContent = 'Copiado ✓';
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          actionEl.textContent = original;
        }, 2000);
      }
      function fallbackCopy() {
        var tmp = document.createElement('textarea');
        tmp.value = email;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(tmp);
        showCopied();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(showCopied, fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  }


  /* ── Detalle de proyecto: recorrido de pantallas (ERP y CRM) ── */
  var erpChapters = document.querySelectorAll('.erp-chapter');
  if (erpChapters.length) {
    var SHOWCASE_SLIDES = {
      erp: [
      { img: 'assets/img/erp/tablero.webp', yt: 'https://www.youtube.com/watch?v=tnYtgknqxeQ&t=9s', title: 'Resumen operativo',
        summary: 'Ventas del día, la semana y el mes, pedidos pendientes, deuda de clientes, stock crítico y cheques por vencer en un solo tablero.',
        alt: 'Pantalla de resumen operativo del sistema de gestión' },
      { img: 'assets/img/erp/pedidos.png', yt: 'https://www.youtube.com/watch?v=tnYtgknqxeQ&t=125s', title: 'Gestión de pedidos',
        summary: 'Carga rápida de pedidos, seguimiento desde pendiente hasta entregado y control claro de pagos parciales o saldados.',
        alt: 'Pantalla de gestión de pedidos del sistema de gestión' },
      { img: 'assets/img/erp/stock.png', yt: 'https://www.youtube.com/watch?v=tnYtgknqxeQ&t=233s', title: 'Control de stock e inventario',
        summary: 'Stock disponible versus reservado, stock real en depósito, filtro de productos críticos y puntos de reposición.',
        alt: 'Pantalla de control de stock del sistema de gestión' },
      { img: 'assets/img/erp/gastos-fijos.webp', yt: 'https://www.youtube.com/watch?v=tnYtgknqxeQ&t=293s', title: 'Finanzas y gastos fijos',
        summary: 'Compromisos recurrentes por fecha de vencimiento, cheques en cartera, tesorería, conciliación bancaria y contabilidad.',
        alt: 'Pantalla de gastos fijos del sistema de gestión' }
      ],
      crm: [
        { img: 'assets/img/crm/contactos.webp', yt: 'https://www.youtube.com/watch?v=f2tTnBGDQjQ&t=28s', title: 'Gestión de contactos y leads',
          summary: 'Todos los contactos entrantes desde WhatsApp e Instagram centralizados, con origen, etapa comercial, etiquetas y vendedor asignado.',
          alt: 'Pantalla de gestión de contactos y leads del CRM' },
        { img: 'assets/img/crm/oportunidades.png', yt: 'https://www.youtube.com/watch?v=f2tTnBGDQjQ&t=72s', title: 'Embudo de oportunidades',
          summary: 'Tablero visual por etapas (prospección, calificación, propuesta y negociación) para seguir cada venta activa sin perder oportunidades.',
          alt: 'Pantalla de embudo de oportunidades del CRM' },
        { img: 'assets/img/crm/clasificador.png', yt: 'https://www.youtube.com/watch?v=f2tTnBGDQjQ&t=159s', title: 'Clasificador automático de consultas',
          summary: 'Identificación automática de intención, producto consultado y reparto inteligente de leads entre los vendedores según disponibilidad.',
          alt: 'Pantalla de clasificador automático de consultas del CRM' },
        { img: 'assets/img/crm/automaticos.webp', yt: 'https://www.youtube.com/watch?v=f2tTnBGDQjQ&t=255s', title: 'Mensajes automáticos de respuesta',
          summary: 'Reglas configurables para responder al instante según el producto o campaña de origen y derivar la charla sin demoras.',
          alt: 'Pantalla de mensajes automáticos de respuesta del CRM' }
      ]
    };
    var showcaseKeyEl = document.querySelector('.erp-chapters[data-showcase]');
    var showcaseKey = showcaseKeyEl ? showcaseKeyEl.getAttribute('data-showcase') : 'erp';
    var slides = SHOWCASE_SLIDES[showcaseKey] || SHOWCASE_SLIDES.erp;
    var erpViewerImg = document.getElementById('erp-viewer-img');
    var erpViewerTitle = document.getElementById('erp-viewer-title');
    var erpYtLink = document.getElementById('erp-yt-link');
    var erpCounter = document.getElementById('erp-counter');
    var erpSummary = document.getElementById('erp-summary');
    var erpCurrent = 0;

    function erpShowSlide(index) {
      var slide = slides[index];
      if (!slide) return;
      erpCurrent = index;
      if (erpViewerImg) { erpViewerImg.src = slide.img; erpViewerImg.alt = slide.alt; }
      if (erpViewerTitle) erpViewerTitle.textContent = slide.title;
      if (erpYtLink) erpYtLink.href = slide.yt;
      if (erpCounter) erpCounter.textContent = (index + 1) + ' / ' + slides.length;
      if (erpSummary) erpSummary.textContent = slide.summary;
      for (var i = 0; i < erpChapters.length; i++) {
        var active = i === index;
        erpChapters[i].classList.toggle('is-active', active);
        erpChapters[i].setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }

    for (var erpI = 0; erpI < erpChapters.length; erpI++) {
      (function (idx) {
        erpChapters[idx].addEventListener('click', function () { erpShowSlide(idx); });
      })(erpI);
    }

    /* Lightbox de captura ampliada (zoom libre + controles) */
    var erpLightbox = document.getElementById('erp-lightbox');
    var erpLightboxImg = document.getElementById('erp-lightbox-img');
    var erpZoomBtn = document.getElementById('erp-zoom-btn');
    var erpLightboxClose = document.getElementById('erp-lightbox-close');
    var erpLightboxControls = erpLightbox ? erpLightbox.querySelector('.erp-lightbox-controls') : null;
    var erpWasDragged = false;
    var erpZoomScale = 1;
    var erpBaseW = 0;
    var erpBaseH = 0;
    var erpLastTouchEnd = 0;
    var erpSuppressDblclick = 0;

    function erpUpdateResetLabel() {
      var resetBtn = document.getElementById('erp-zoom-reset');
      if (resetBtn) resetBtn.textContent = Math.round(erpZoomScale * 100) + '%';
    }

    function erpClearInlineZoom() {
      if (!erpLightboxImg) return;
      erpLightboxImg.style.width = '';
      erpLightboxImg.style.height = '';
      erpLightboxImg.style.maxWidth = '';
      erpLightboxImg.style.maxHeight = '';
      erpLightboxImg.style.margin = '';
    }

    function erpResetZoom() {
      if (!erpLightbox) return;
      erpZoomScale = 1;
      erpBaseW = 0;
      erpBaseH = 0;
      erpClearInlineZoom();
      erpLightbox.classList.remove('is-zoomed', 'is-dragging');
      erpLightbox.scrollLeft = 0;
      erpLightbox.scrollTop = 0;
      erpWasDragged = false;
      erpUpdateResetLabel();
    }

    function erpApplyZoom(newScale, originX, originY) {
      if (!erpLightbox || !erpLightboxImg) return;
      var scale = Math.min(3, Math.max(1, newScale));
      if (scale === 1 && erpZoomScale === 1) { erpClearInlineZoom(); erpUpdateResetLabel(); return; }
      var hasOrigin = typeof originX === 'number' && typeof originY === 'number';
      var r0 = erpLightboxImg.getBoundingClientRect();
      var relX = 0.5, relY = 0.5;
      if (hasOrigin && r0.width && r0.height) {
        relX = (originX - r0.left) / r0.width;
        relY = (originY - r0.top) / r0.height;
      } else if (r0.width && r0.height) {
        relX = (erpLightbox.scrollLeft + erpLightbox.clientWidth / 2) / r0.width;
        relY = (erpLightbox.scrollTop + erpLightbox.clientHeight / 2) / r0.height;
      }
      if (scale === 1) {
        erpZoomScale = 1;
        erpClearInlineZoom();
        erpLightbox.classList.remove('is-zoomed');
        erpLightbox.scrollLeft = 0;
        erpLightbox.scrollTop = 0;
        erpUpdateResetLabel();
        return;
      }
      /* tamaño base renderido a 1x (se recalcula tras cada erpResetZoom) */
      if (erpBaseW === 0 || erpBaseH === 0) {
        var rBase = erpLightboxImg.getBoundingClientRect();
        erpBaseW = rBase.width || 0;
        erpBaseH = rBase.height || 0;
      }
      if (!erpBaseW || !erpBaseH) return;
      erpZoomScale = scale;
      erpLightbox.classList.add('is-zoomed');
      erpLightboxImg.style.maxWidth = 'none';
      erpLightboxImg.style.maxHeight = 'none';
      erpLightboxImg.style.margin = 'auto';
      erpLightboxImg.style.width = Math.round(erpBaseW * scale) + 'px';
      erpLightboxImg.style.height = Math.round(erpBaseH * scale) + 'px';
      erpUpdateResetLabel();
      requestAnimationFrame(function () {
        var r1 = erpLightboxImg.getBoundingClientRect();
        if (!r1.width || !r1.height) return;
        erpLightbox.scrollLeft = Math.max(0, relX * r1.width - erpLightbox.clientWidth / 2);
        erpLightbox.scrollTop = Math.max(0, relY * r1.height - erpLightbox.clientHeight / 2);
      });
    }

    function erpOpenLightbox() {
      if (!erpLightbox) return;
      var slide = slides[erpCurrent];
      if (erpLightboxImg && slide) { erpLightboxImg.src = slide.img; erpLightboxImg.alt = slide.alt; }
      erpResetZoom();
      erpLightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
    function erpCloseLightbox() {
      if (!erpLightbox) return;
      erpResetZoom();
      erpLightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    }
    if (erpZoomBtn) erpZoomBtn.addEventListener('click', erpOpenLightbox);
    if (erpLightboxClose) erpLightboxClose.addEventListener('click', erpCloseLightbox);

    if (erpLightbox) {
      var erpBackdrop = erpLightbox.querySelector('.erp-lightbox-backdrop');
      if (erpBackdrop) {
        erpBackdrop.addEventListener('click', function () {
          /* si el click viene de soltar un arrastre (>4px), no cierro */
          if (erpWasDragged) { erpWasDragged = false; return; }
          erpCloseLightbox();
        });
      }
      /* los clics dentro de la barra de controles nunca cierran el lightbox */
      if (erpLightboxControls) {
        erpLightboxControls.addEventListener('click', function (e) {
          e.stopPropagation();
        });
      }
      /* rueda del mouse: zoom progresivo (pasos de 0.25) */
      erpLightbox.addEventListener('wheel', function (e) {
        if (!erpLightbox.classList.contains('is-open')) return;
        e.preventDefault();
        var step = e.deltaY < 0 ? 0.25 : -0.25;
        erpApplyZoom(erpZoomScale + step);
      }, { passive: false });
    }

    if (erpLightboxImg) {
      erpLightboxImg.addEventListener('dblclick', function (e) {
        if (!erpLightbox) return;
        if (Date.now() - erpSuppressDblclick < 600) return;
        var next = erpZoomScale > 1 ? 1 : 2;
        erpApplyZoom(next, e.clientX, e.clientY);
        e.preventDefault();
      });
      erpLightboxImg.addEventListener('touchend', function (e) {
        if (!erpLightbox) return;
        var now = Date.now();
        if (now - erpLastTouchEnd < 300) {
          erpSuppressDblclick = now;
          var next = erpZoomScale > 1 ? 1 : 2;
          var t = (e.changedTouches && e.changedTouches[0]) || null;
          erpApplyZoom(next, t ? t.clientX : undefined, t ? t.clientY : undefined);
          if (e.cancelable) e.preventDefault();
        }
        erpLastTouchEnd = now;
      }, { passive: false });
    }

    var erpZoomInBtn = document.getElementById('erp-zoom-in');
    var erpZoomOutBtn = document.getElementById('erp-zoom-out');
    var erpZoomResetBtn = document.getElementById('erp-zoom-reset');
    if (erpZoomInBtn) erpZoomInBtn.addEventListener('click', function () { erpApplyZoom(erpZoomScale + 0.5); });
    if (erpZoomOutBtn) erpZoomOutBtn.addEventListener('click', function () { erpApplyZoom(erpZoomScale - 0.5); });
    if (erpZoomResetBtn) erpZoomResetBtn.addEventListener('click', function () { erpApplyZoom(1); });

    /* Arrastre con mouse sobre la imagen ampliada (desktop) */
    if (erpLightbox) {
      var erpDragging = false, erpDragX = 0, erpDragY = 0, erpDragL = 0, erpDragT = 0;
      erpLightbox.addEventListener('mousedown', function (e) {
        if (!erpLightbox.classList.contains('is-zoomed')) return;
        if (erpLightboxClose && erpLightboxClose.contains(e.target)) return;
        if (erpLightboxControls && erpLightboxControls.contains(e.target)) return;
        if (e.button !== 0) return;
        erpDragging = true;
        erpWasDragged = false;
        erpDragX = e.clientX; erpDragY = e.clientY;
        erpDragL = erpLightbox.scrollLeft; erpDragT = erpLightbox.scrollTop;
        erpLightbox.classList.add('is-dragging');
        e.preventDefault();
      });
      erpLightbox.addEventListener('mousemove', function (e) {
        if (!erpDragging) return;
        var dx = e.clientX - erpDragX, dy = e.clientY - erpDragY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) erpWasDragged = true;
        erpLightbox.scrollLeft = erpDragL - dx;
        erpLightbox.scrollTop = erpDragT - dy;
      });
      function erpEndDrag() {
        if (!erpDragging) return;
        erpDragging = false;
        erpLightbox.classList.remove('is-dragging');
      }
      erpLightbox.addEventListener('mouseup', erpEndDrag);
      erpLightbox.addEventListener('mouseleave', erpEndDrag);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && erpLightbox && erpLightbox.classList.contains('is-open')) erpCloseLightbox();
    });
  }

})();
