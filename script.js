/* =========================================================
   3lam Smart Classroom — Academic Web Presentation Controller (v2)
   - Auto-scales fixed 1440x810 16:9 stage identically on ANY laptop/projector
   - Keyboard: ←/→ or Space (Navigate) | F (Fullscreen) | G (Overview) | Esc (Close)
   ========================================================= */

(() => {
  const STAGE_W = 1440;
  const STAGE_H = 810;

  const stage = document.getElementById('stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('prevSlideBtn');
  const nextBtn = document.getElementById('nextSlideBtn');
  const overviewBtn = document.getElementById('overviewBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const overviewModal = document.getElementById('overviewModal');
  const overviewGrid = document.getElementById('overviewGrid');
  const closeOverviewBtn = document.getElementById('closeOverviewBtn');

  // Lightbox elements
  const lightbox = document.getElementById('lightbox');
  const lbViewport = document.getElementById('lbViewport');
  const lbImg = document.getElementById('lbImg');
  const lbTitle = document.getElementById('lbTitle');
  const lbZoomIn = document.getElementById('lbZoomIn');
  const lbZoomOut = document.getElementById('lbZoomOut');
  const lbReset = document.getElementById('lbReset');
  const lbClose = document.getElementById('lbClose');
  const lbScaleLabel = document.getElementById('lbScaleLabel');

  let current = 0;

  // =========================================================
  // 1. RESPONSIVE FIXED-ASPECT STAGE SCALER (Consistent on Every Screen!)
  // =========================================================
  function resizeStage() {
    if (!stage) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / STAGE_W, vh / STAGE_H);
    stage.style.transform = `scale(${scale})`;
  }

  window.addEventListener('resize', resizeStage);
  document.addEventListener('fullscreenchange', () => setTimeout(resizeStage, 60));
  resizeStage();

  // =========================================================
  // 2. SLIDE NAVIGATION ENGINE
  // =========================================================
  function updateSlides(index) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    current = target;

    slides.forEach((slide, i) => {
      slide.classList.remove('is-active', 'is-prev');
      if (i === current) {
        slide.classList.add('is-active');
      } else if (i < current) {
        slide.classList.add('is-prev');
      }
    });

    // Toggle fixed top-right logo on cover & closing slides
    const hideLogo = slides[current].dataset.hideLogo === 'true';
    document.body.classList.toggle('hide-corner-logo', hideLogo);

    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === slides.length - 1;

    if (history.replaceState) {
      history.replaceState(null, '', `#slide-${current + 1}`);
    }

    document.querySelectorAll('.ov-card').forEach((card, i) => {
      card.classList.toggle('current', i === current);
    });
  }

  function nextSlide() {
    if (current < slides.length - 1) updateSlides(current + 1);
  }

  function prevSlide() {
    if (current > 0) updateSlides(current - 1);
  }

  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.goto, 10);
      if (!Number.isNaN(idx)) updateSlides(idx);
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', prevSlide);
  if (nextBtn) nextBtn.addEventListener('click', nextSlide);

  // =========================================================
  // 3. BORDERLESS LOGO FALLBACK & DIAGRAM IMAGE HANDLERS
  // =========================================================
  document.querySelectorAll('.bare-logo-slot').forEach((slot) => {
    const img = slot.querySelector('img');
    const fb = slot.querySelector('.bare-logo-fallback');
    if (!img) return;
    const onOk = () => {
      img.style.display = 'block';
      if (fb) fb.style.display = 'none';
    };
    const onErr = () => {
      img.style.display = 'none';
      if (fb) fb.style.display = 'inline';
    };
    img.addEventListener('load', onOk);
    img.addEventListener('error', onErr);
    if (img.complete) {
      if (img.naturalWidth > 0) onOk();
      else onErr();
    }
  });

  function bindDiagramImage(imgEl, fallbackEl, fileNameEl) {
    if (!imgEl || !fallbackEl) return;

    const showLoaded = () => {
      imgEl.style.display = 'block';
      imgEl.dataset.loaded = 'true';
      fallbackEl.classList.remove('show');
    };

    const showMissing = () => {
      imgEl.style.display = 'none';
      imgEl.dataset.loaded = 'false';
      fallbackEl.classList.add('show');
      if (fileNameEl) fileNameEl.textContent = imgEl.getAttribute('src');
    };

    imgEl.addEventListener('load', showLoaded);
    imgEl.addEventListener('error', showMissing);

    if (imgEl.complete) {
      if (imgEl.naturalWidth > 0) showLoaded();
      else showMissing();
    }
  }

  document.querySelectorAll('.diagram-stage').forEach((diagStage) => {
    const img = diagStage.querySelector('img');
    const fb = diagStage.querySelector('.diagram-fallback');
    const code = fb ? fb.querySelector('code') : null;
    bindDiagramImage(img, fb, code);

    diagStage.addEventListener('click', () => {
      if (img && img.dataset.loaded === 'true') {
        openLightbox(img.src, img.dataset.title || img.alt || 'Diagram Preview');
      }
    });
  });


  // =========================================================
  // 3B. CHARACTER IMAGE SLOTS (PNG Pose with SVG Fallback)
  // =========================================================
  document.querySelectorAll('.char-img-slot').forEach((slot) => {
    const img = slot.querySelector('img');
    const fb = slot.querySelector('.char-svg-fallback');
    if (!img) return;
    const onOk = () => {
      img.style.display = 'block';
      if (fb) fb.style.display = 'none';
    };
    const onErr = () => {
      img.style.display = 'none';
      if (fb) fb.style.display = 'flex';
    };
    img.addEventListener('load', onOk);
    img.addEventListener('error', onErr);
    if (img.complete) {
      if (img.naturalWidth > 0) onOk();
      else onErr();
    }
  });

  // =========================================================
  // 4. TAB SWITCHERS & SIDEBAR GALLERIES
  // =========================================================
  function switchStageImage(imgEl, newSrc, newTitle, fallbackEl) {
    if (!imgEl) return;
    imgEl.classList.add('switching');
    const code = fallbackEl ? fallbackEl.querySelector('code') : null;
    setTimeout(() => {
      imgEl.dataset.title = newTitle;
      imgEl.alt = newTitle;
      if (code) code.textContent = newSrc;
      imgEl.src = newSrc;
      requestAnimationFrame(() => imgEl.classList.remove('switching'));
    }, 120);
  }

  document.querySelectorAll('[data-switcher]').forEach((container) => {
    const targetStage = document.getElementById(container.dataset.switcher);
    if (!targetStage) return;
    const img = targetStage.querySelector('img');
    const fb = targetStage.querySelector('.diagram-fallback');
    const buttons = container.querySelectorAll('.tab-btn');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        switchStageImage(img, btn.dataset.src, btn.dataset.title, fb);
      });
    });
  });

  document.querySelectorAll('[data-gallery]').forEach((sidebar) => {
    const targetStage = document.getElementById(sidebar.dataset.gallery);
    const titleEl = document.getElementById(sidebar.dataset.titleTarget);
    if (!targetStage) return;
    const img = targetStage.querySelector('img');
    const fb = targetStage.querySelector('.diagram-fallback');
    const items = sidebar.querySelectorAll('.gallery-item');

    items.forEach((item) => {
      item.addEventListener('click', () => {
        items.forEach((el) => el.classList.remove('active'));
        item.classList.add('active');
        if (titleEl) titleEl.textContent = item.dataset.title;
        switchStageImage(img, item.dataset.src, item.dataset.title, fb);
      });
    });
  });

  document.querySelectorAll('[data-zoom-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetStage = document.getElementById(btn.dataset.zoomTarget);
      if (!targetStage) return;
      const img = targetStage.querySelector('img');
      if (img && img.dataset.loaded === 'true') {
        openLightbox(img.src, img.dataset.title || img.alt || 'Diagram');
      }
    });
  });

  // =========================================================
  // 5. LIGHTBOX ZOOM & PAN ENGINE
  // =========================================================
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  function applyTransform() {
    lbImg.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
    lbScaleLabel.textContent = `${Math.round(scale * 100)}%`;
  }

  function resetLightboxView() {
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  function openLightbox(src, title) {
    lbImg.src = src;
    lbTitle.textContent = title;
    resetLightboxView();
    lightbox.classList.add('open');
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
  }

  lbZoomIn.addEventListener('click', () => {
    scale = Math.min(3.5, +(scale + 0.3).toFixed(2));
    applyTransform();
  });

  lbZoomOut.addEventListener('click', () => {
    scale = Math.max(0.6, +(scale - 0.3).toFixed(2));
    if (scale <= 1) { panX = 0; panY = 0; }
    applyTransform();
  });

  lbReset.addEventListener('click', resetLightboxView);
  lbClose.addEventListener('click', closeLightbox);

  lbViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.18 : -0.18;
    scale = Math.min(3.5, Math.max(0.6, +(scale + delta).toFixed(2)));
    if (scale <= 1) { panX = 0; panY = 0; }
    applyTransform();
  }, { passive: false });

  lbViewport.addEventListener('mousedown', (e) => {
    isDragging = true;
    lbViewport.classList.add('dragging');
    dragStartX = e.clientX - panX;
    dragStartY = e.clientY - panY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    panX = e.clientX - dragStartX;
    panY = e.clientY - dragStartY;
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    lbViewport.classList.remove('dragging');
  });

  // =========================================================
  // 6. OVERVIEW GRID MODAL (Press G)
  // =========================================================
  function buildOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((slide, i) => {
      const title = slide.dataset.slideTitle || `Slide ${i + 1}`;
      const tag = slide.dataset.slideTag || 'Section';
      const card = document.createElement('div');
      card.className = 'ov-card' + (i === current ? ' current' : '');
      card.innerHTML = `
        <span class="ov-num">SLIDE ${String(i + 1).padStart(2, '0')}</span>
        <span class="ov-title">${title}</span>
        <span class="ov-tag">${tag}</span>
      `;
      card.addEventListener('click', () => {
        updateSlides(i);
        overviewModal.classList.remove('open');
      });
      overviewGrid.appendChild(card);
    });
  }

  overviewBtn.addEventListener('click', () => overviewModal.classList.toggle('open'));
  closeOverviewBtn.addEventListener('click', () => overviewModal.classList.remove('open'));

  // =========================================================
  // 7. FULLSCREEN & KEYBOARD SHORTCUTS
  // =========================================================
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  fullscreenBtn.addEventListener('click', toggleFullscreen);

  document.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('open')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === '+' || e.key === '=') lbZoomIn.click();
      if (e.key === '-') lbZoomOut.click();
      if (e.key === '0') resetLightboxView();
      return;
    }

    if (overviewModal.classList.contains('open')) {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'g') {
        overviewModal.classList.remove('open');
      }
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        e.preventDefault();
        nextSlide();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        prevSlide();
        break;
      case 'Home':
        updateSlides(0);
        break;
      case 'End':
        updateSlides(slides.length - 1);
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
      case 'g':
      case 'G':
        overviewModal.classList.toggle('open');
        break;
    }
  });

  buildOverview();
  const hashMatch = window.location.hash.match(/^#slide-(\d+)$/);
  const startIdx = hashMatch ? parseInt(hashMatch[1], 10) - 1 : 0;
  updateSlides(startIdx);
})();
