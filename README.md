# VC-Dashboard Maker

**100% Offline-First Business Intelligence & Dashboard Design Studio for Windows 10 & Windows 11**

> **Creator & Design Architect:** **Venkatesh Ammireddy** (Creative UX Director · AI-Native UX Architect · Design Director)  
> **Portfolio:** https://venkateshcreations.github.io/portfolio/

---

## Core Principles
- **100% Offline Operation:** Zero internet connection required after installation. No CDNs, no external map tiles, no cloud APIs.
- **Zero Account / Zero Telemetry:** No login, no signup, no subscriptions, no tracking.
- **Local-First Processing:** All data imports, SQLite WASM queries, formulas, and exports execute locally on your workstation.

## Supported Features
- **Animated Splash Screen & Unified Branding:** Custom geometric VC-Dashboard logo across the splash screen, window icon, and Windows NSIS installer.
- **Universal Data Import Center:** CSV, TSV, TXT, JSON, NDJSON, Excel (`.xlsx`/`.xls`), XML, SQLite (`.db`/`.sqlite`), Parquet (`.parquet`), GeoJSON, and Shapefile (`.zip`/`.shp`) with automatic type/date/geo detection and quality scoring.
- **Three-Panel Drag-and-Drop Dashboard Designer:** Snap-to-grid, resize handles, multi-page tabs, undo/redo, copy/paste/duplicate, group/ungroup, lock/unlock, z-index layering, alignment, zoom, and full-screen Presentation Mode.
- **60+ Visualizations:** 17 Basic Charts, 17 Advanced Analytics (Heatmap, Boxplot, Violin, Candlestick, Sankey, Chord, Network, Regression, Forecast, etc.), 10 Business & KPI Cards, 7 Interactive/Pivot/Editable Tables, and 6 Offline Vector Map modes (Leaflet + bundled `countries-110m.json`).
- **Data Transformation Studio & Formula Engine:** Column operations, null handling, deduplication, merge/join/append, pivot/unpivot, Pivot Table Builder, and a safe AST-based Formula Editor (`RUNNING_TOTAL`, `MOVING_AVG`, `PCT_OF_TOTAL`, `YOY_GROWTH`, etc.).
- **Local SQL Query Studio:** Execute SQL queries locally via bundled SQLite WASM (`sql.js`).
- **AI-Free Smart Dashboard Generator & 15 Templates:** Rule-based offline intelligence + 15 industry templates + 8 built-in themes + custom theme builder.
- **Export & Publishing Center:** Self-contained offline HTML5, PDF, PNG, JPEG, PowerPoint (`.pptx`), Excel (`.xlsx`), CSV, JSON, and `.vcdash` project files.

---

## Windows Installation
1. Run `VC-Dashboard Maker-1.0.0-x64-nsis.exe` from the `release/` folder (or use the portable executable `VC-Dashboard Maker-1.0.0-portable-x64.exe`).
2. Follow the offline installer wizard (creates Desktop and Start Menu shortcuts).
3. Launch **VC-Dashboard Maker** — works immediately with built-in sample datasets and zero internet access.

## Developer Commands
```bash
npm install
npm test
npm run build
npm run package:win
```
