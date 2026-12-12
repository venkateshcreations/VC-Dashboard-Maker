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
    caption: 'Undock & drag the Widget Library and Control Panel anywhere over the canvas, collapse the side rail, and align with live smart rulers & magnetic snap guides.',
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
        previewImg.src = data.img;
        previewCaption.textContent = data.caption;
      }
    });
  });

  // Lightbox for screenshots
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCap = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');

  document.querySelectorAll('.gallery-card').forEach((card) => {
    card.addEventListener('click', () => {
      const img = card.querySelector('img');
      const title = card.querySelector('h4')?.textContent || '';
      const desc = card.querySelector('p')?.textContent || '';
      if (img && lightbox && lbImg && lbCap) {
        lbImg.src = img.src;
        lbCap.textContent = `${title} — ${desc}`;
        lightbox.classList.add('open');
      }
    });
  });

  const closeLb = () => lightbox?.classList.remove('open');
  lbClose?.addEventListener('click', closeLb);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLb();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLb();
  });
});
