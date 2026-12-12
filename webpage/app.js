const WORKFLOW_STEPS = [
  {
    img: 'screenshots/01-home-hub.png',
    caption: 'Start from the unified Home Hub: inspect loaded local datasets, quality scores, and recent .vcdash projects — zero login required.',
  },
  {
    img: 'screenshots/04-data-studio.png',
    caption: 'Clean, merge, pivot, and compute calculated columns using the safe AST Formula Engine and Data Transformation Studio.',
  },
  {
    img: 'screenshots/05-sql-studio.png',
    caption: 'Query any imported dataset locally using bundled SQLite WASM (sql.js) with schema exploration, history, and instant CSV export.',
  },
  {
    img: 'screenshots/02-dashboard-designer.png',
    caption: 'Drag, drop, resize, snap-to-grid, and cross-filter across 60+ ECharts, KPIs, tables, and offline vector maps.',
  },
  {
    img: 'screenshots/08-floating-panels.png',
    caption: 'Undock & drag the Widget Library and Control Panel anywhere over the canvas, collapse the side rail, and align with live smart rulers.',
  },
  {
    img: 'screenshots/06-templates-smart-gen.png',
    caption: 'Use the AI-Free Smart Dashboard Generator or 15 industry templates to auto-build executive dashboards in one click.',
  },
  {
    img: 'screenshots/07-export-center.png',
    caption: 'Publish standalone self-contained HTML5 dashboards, PDFs, high-DPI PNGs, PowerPoint decks, or .vcdash project files.',
  },
];

document.addEventListener('DOMContentLoaded', () => {
  // Scroll reveal animations (safe progressive enhancement)
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js-anim');
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -20px 0px' }
    );
    reveals.forEach((el) => obs.observe(el));
    // Ensure above-the-fold elements are immediately visible
    setTimeout(() => {
      reveals.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 100) {
          el.classList.add('visible');
        }
      });
    }, 100);
  }

  // Interactive Walkthrough Stepper
  const stepButtons = document.querySelectorAll('.step-btn');
  const previewImg = document.getElementById('step-preview-img');
  const previewCaption = document.getElementById('step-preview-caption');

  stepButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-step'));
      stepButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const data = WORKFLOW_STEPS[idx];
      if (data && previewImg && previewCaption) {
        previewImg.style.opacity = '0.35';
        setTimeout(() => {
          previewImg.src = data.img;
          previewCaption.textContent = data.caption;
          previewImg.style.opacity = '1';
        }, 120);
      }
    });
  });

  // Gallery Category Filtering
  const filterPills = document.querySelectorAll('.filter-pill');
  const galleryCards = Array.from(document.querySelectorAll('.gallery-card'));

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      filterPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      const cat = pill.getAttribute('data-filter');
      galleryCards.forEach((card) => {
        const cardCat = card.getAttribute('data-category');
        if (cat === 'all' || cardCat === cat) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });

  // Lightbox with Prev / Next Navigation
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCap = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  let currentGalleryIdx = 0;

  const getVisibleCards = () => galleryCards.filter((c) => !c.classList.contains('hidden'));

  const showLightboxAt = (idx) => {
    const visible = getVisibleCards();
    if (visible.length === 0) return;
    currentGalleryIdx = (idx + visible.length) % visible.length;
    const card = visible[currentGalleryIdx];
    const img = card.querySelector('img');
    const title = card.querySelector('h4')?.textContent || '';
    const desc = card.querySelector('p')?.textContent || '';
    if (img && lightbox && lbImg && lbCap) {
      lbImg.src = img.src;
      lbCap.textContent = `${title} — ${desc}`;
      lightbox.classList.add('open');
    }
  };

  galleryCards.forEach((card) => {
    card.addEventListener('click', () => {
      const visible = getVisibleCards();
      const idx = visible.indexOf(card);
      showLightboxAt(idx >= 0 ? idx : 0);
    });
  });

  const closeLb = () => lightbox?.classList.remove('open');
  lbClose?.addEventListener('click', closeLb);
  lbPrev?.addEventListener('click', (e) => {
    e.stopPropagation();
    showLightboxAt(currentGalleryIdx - 1);
  });
  lbNext?.addEventListener('click', (e) => {
    e.stopPropagation();
    showLightboxAt(currentGalleryIdx + 1);
  });
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLb();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') showLightboxAt(currentGalleryIdx - 1);
    if (e.key === 'ArrowRight') showLightboxAt(currentGalleryIdx + 1);
  });
});
