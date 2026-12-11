MASTER PROMPT: Build VC-Dashboard Maker
1. Project Overview

Act as a senior software architect, UI/UX designer, full-stack developer, data visualization specialist, and desktop application engineer.

Build a complete, production-ready Windows desktop application named VC-Dashboard Maker.

The application must be a powerful, modern, professional, self-contained dashboard creation platform that allows users to import data from different sources, analyze it, create interactive dashboards using drag-and-drop components, customize layouts, and export dashboards into multiple formats.

The application must work 100% offline without requiring internet access, user registration, login, cloud services, subscriptions, license activation, or external APIs.

This must be a fully functional application, not just a UI prototype or demonstration.

2. Core Product Principles
Windows 10 and Windows 11 compatibility.
Fully offline operation after installation.
No signup, login, or registration.
No subscription or recurring charges.
No cloud dependency.
No telemetry or mandatory external communication.
Local-first data processing.
No artificial restrictions on dashboard creation or chart usage.
Professional, intuitive, responsive desktop interface.
Fast performance with large datasets.
User owns and controls all imported data and dashboard projects.
3. Recommended Technology Stack

Use the following technology stack unless a compelling technical reason requires an alternative:

Desktop Framework: Electron.
Frontend: React + TypeScript.
UI Styling: Tailwind CSS.
UI Components: Shadcn/UI or an equivalent modern component library.
Charts: Apache ECharts.
Maps: Leaflet with locally stored map assets.
Data Processing: DuckDB-WASM or a suitable local DuckDB implementation.
Data Transformation: Python/Pandas or equivalent local processing engine where needed.
Local Database: SQLite.
File Processing: SheetJS, Papa Parse, JSON parsers and appropriate local file readers.
Dashboard Export: HTML, CSS and JavaScript bundle generation.
Windows Packaging: Electron Builder.

All dependencies, libraries, assets, fonts, icons, and required runtimes must be packaged with the application.

Do not load scripts, fonts, stylesheets, map tiles, or libraries from CDNs.

The application must never depend on an internet connection for its core functionality.

4. Dashboard Builder – Drag & Drop

Build a powerful visual dashboard designer.

Users must be able to:

Drag and drop widgets onto a dashboard canvas.
Resize widgets freely.
Move widgets between positions.
Align widgets automatically.
Snap widgets to a configurable grid.
Duplicate widgets.
Delete widgets.
Copy and paste widgets.
Group and ungroup widgets.
Lock and unlock widgets.
Bring widgets forward or send them backward.
Undo and redo operations.
Configure widget properties through a side panel.
Add multiple dashboard pages or tabs.
Save and reopen dashboard projects.

Provide a flexible canvas supporting:

Freeform layouts.
Grid layouts.
Responsive layouts.
Fixed-size layouts.
Auto-arranged layouts.
Multi-column layouts.
Full-screen presentation mode.
5. Advanced Analytics & Visualization Library

Include a comprehensive library of modern, interactive visualizations.

Basic Charts
Bar Chart.
Horizontal Bar Chart.
Stacked Bar Chart.
Grouped Bar Chart.
Line Chart.
Area Chart.
Stacked Area Chart.
Pie Chart.
Donut Chart.
Scatter Plot.
Bubble Chart.
Radar Chart.
Funnel Chart.
Gauge Chart.
Waterfall Chart.
Treemap.
Sunburst Chart.
Advanced Analytics
Heatmap.
Calendar Heatmap.
Box Plot.
Violin Plot.
Candlestick Chart.
Histogram.
Pareto Chart.
Sankey Diagram.
Chord Diagram.
Network Graph.
Tree Diagram.
Parallel Coordinates.
Correlation Matrix.
Regression Analysis.
Trend Analysis.
Forecasting Visualization.
Statistical Distribution Charts.
Business & KPI Visualizations
KPI Cards.
Metric Cards.
Progress Indicators.
Target vs Actual.
Bullet Charts.
Scorecards.
Variance Analysis.
Year-over-Year Comparison.
Month-over-Month Comparison.
Period-over-Period Analysis.
Tables
Standard Tables.
Pivot Tables.
Cross-tabulation.
Grouped Tables.
Conditional Formatting Tables.
Summary Tables.
Searchable Tables.
Sortable Tables.
Paginated Tables.
Editable Data Tables.

Every visualization must have configurable properties, colors, labels, legends, titles, axes, tooltips, formatting, and interactive options wherever applicable.

6. Maps & Geographic Analytics

Include a dedicated mapping and geospatial analytics section.

Support:

Interactive geographic maps.
World maps.
Country maps.
State and regional maps.
City-level maps.
Choropleth maps.
Bubble maps.
Heat maps.
Marker maps.
Point clustering.
Route visualization.
Geographic comparison.
Latitude/longitude-based plotting.
GeoJSON import.
Shapefile import where technically feasible.

Important: Package the required map assets locally. Maps must not depend on online tile providers or external APIs.

Allow users to import their own geographic boundary files and map datasets.

7. Data Import & Universal Data Processing

Create a dedicated Data Import Center.

Support importing:

CSV.
JSON.
Excel XLSX.
Excel XLS.
TSV.
TXT.
XML.
SQLite databases.
Parquet.
NDJSON.
GeoJSON.
Multiple files simultaneously.

Design the import process with:

File selection.
Automatic format detection.
Data preview.
Header detection.
Column identification.
Data type detection.
Date and time recognition.
Missing value identification.
Duplicate record identification.
Data quality assessment.
Column renaming.
Data transformation.
Import confirmation.

For additional formats, provide a modular connector architecture so future versions can support more formats.

Data Transformation Studio

Include:

Column selection.
Column renaming.
Column deletion.
Data type conversion.
Date formatting.
Text transformations.
Number formatting.
Null value handling.
Duplicate removal.
Filtering.
Sorting.
Grouping.
Aggregation.
Calculated columns.
Custom formulas.
Conditional columns.
Data merging.
Data joining.
Append multiple datasets.
Pivot and unpivot operations.

Users must be able to combine multiple files and create dashboards using data from multiple datasets.

8. AI-Free Smart Dashboard Generator

Create an intelligent rule-based dashboard generation engine that works completely offline.

After importing a dataset, the application should analyze its structure and recommend suitable dashboards automatically.

For example:

Sales data → Sales Performance Dashboard.
Financial data → Financial Analytics Dashboard.
Employee data → HR Analytics Dashboard.
Inventory data → Inventory Dashboard.
Customer data → Customer Insights Dashboard.
Marketing data → Marketing Performance Dashboard.
Operations data → Operational Analytics Dashboard.

The application should automatically identify:

Dimensions.
Measures.
Dates.
Categories.
Geographic columns.
Numeric columns.
Possible KPI metrics.
Potential relationships.

Generate a suggested dashboard with appropriate charts, KPI cards, tables, and filters.

Allow users to accept, modify, or reject suggested visualizations.

This intelligent functionality must not require online AI services.

9. Dashboard Interactivity

Provide interactive analytical features:

Global filters.
Individual chart filters.
Date range filters.
Dropdown filters.
Search filters.
Multi-select filters.
Cross-filtering.
Chart-to-chart interactions.
Drill-down analysis.
Drill-through navigation.
Interactive legends.
Dynamic sorting.
Data tooltips.
Click-to-filter.
Reset all filters.
Dashboard-level parameters.

When a user selects a chart segment, related charts and tables should update dynamically where configured.

10. Layout & Design Customization

Provide a professional dashboard styling studio.

Allow users to customize:

Dashboard background.
Widget background.
Widget borders.
Border radius.
Shadows.
Font family.
Font size.
Font color.
Chart colors.
Theme colors.
Grid spacing.
Widget spacing.
Margins.
Padding.
Titles.
Subtitles.
Headers.
Footers.
Logos.
Watermarks.
Custom images.

Include built-in themes:

Modern Light.
Modern Dark.
Corporate Blue.
Executive.
Minimal.
Material.
Midnight.
High Contrast.
Custom Theme.

Support importing and exporting custom themes.

11. Dashboard Templates

Provide a built-in template library.

Include ready-made templates for:

Executive Dashboard.
Sales Dashboard.
Financial Dashboard.
HR Dashboard.
Marketing Dashboard.
Inventory Dashboard.
Customer Analytics.
Project Management.
Manufacturing Dashboard.
Supply Chain Dashboard.
Operations Dashboard.
Business Intelligence Dashboard.
Healthcare Analytics.
Education Analytics.
Real Estate Analytics.

Users should also be able to save their own dashboards as reusable templates.

12. Export & Publishing Center

Create a comprehensive export module.

Dashboard Export

Support:

Standalone HTML.
HTML with embedded CSS and JavaScript.
Self-contained offline HTML dashboard.
PDF.
PNG.
JPEG.
SVG.
PowerPoint (PPTX).
Excel (XLSX).
CSV.
JSON.
Dashboard project format.
Export Requirements
Exported HTML must work independently in a browser.
No internet connection should be required.
Include chart interactivity wherever technically supported.
Preserve dashboard layout and styling.
Preserve filters and interactions where supported.
Include all required local assets.
Provide export resolution settings.
Provide page-size options for PDF.
Support landscape and portrait layouts.
Allow selected dashboard pages to be exported.

Create an export preview before generating the final output.

13. Dashboard Project Management

Create a local project management system.

Features:

New Dashboard.
Open Dashboard.
Save Dashboard.
Save As.
Recent Projects.
Project Rename.
Project Duplicate.
Project Delete.
Project Search.
Project Categories.
Project Tags.
Automatic Recovery.
Autosave.
Backup and Restore.

Use a dedicated project format such as .vcdash.

The project should contain its dashboard configuration, layout, data references or embedded data, theme, filters, and visualization settings.

Provide options to package data within the project or link to external local files.

14. Advanced Features

Add these capabilities to make the application more powerful:

Formula Editor

Support custom calculated metrics and expressions.

Examples:

Revenue = Quantity * Price.
Profit = Revenue - Cost.
Profit Margin = Profit / Revenue * 100.
Year-over-Year Growth.
Running Total.
Moving Average.
Percentage of Total.

Provide a formula editor with validation and useful error messages.

Pivot Table Builder

Allow users to drag dimensions and measures into:

Rows.
Columns.
Values.
Filters.

Support Sum, Average, Count, Minimum, Maximum, Median, and other useful aggregations.

SQL Query Studio

Provide a local SQL editor for advanced users to query imported datasets.

Include:

Query execution.
Result preview.
Query history.
Save queries.
Export query results.

All queries must execute locally.

Presentation Mode

Include:

Full-screen dashboard viewing.
Automatic page rotation.
Presentation-friendly layouts.
Hide editing controls.
Keyboard navigation.
Data Refresh

Support manually refreshing linked local datasets and detecting changes in source files.

Never refresh data through an internet connection.

15. Application Interface & Navigation

Design a premium desktop experience.

Main navigation:

Home.
My Dashboards.
Create Dashboard.
Data Import.
Data Studio.
Chart Library.
Templates.
SQL Studio.
Themes.
Export Center.
Settings.
Help & Documentation.
Dashboard Editor Layout

Use a three-panel editor:

Left Sidebar:

Widgets.
Charts.
Maps.
Tables.
KPIs.
Filters.
Images.
Shapes.
Text.

Center Workspace:

Dashboard canvas.
Drag-and-drop area.
Grid system.
Page tabs.
Zoom controls.

Right Sidebar:

Widget properties.
Data configuration.
Styling.
Formatting.
Interactions.
Advanced settings.

Use a clean, modern, professional interface inspired by premium business intelligence applications.

16. Performance Requirements

The application must be optimized for real-world datasets.

Efficient memory management.
Background data processing.
Virtualized large tables.
Lazy rendering where appropriate.
Efficient chart updates.
Non-blocking UI operations.
Large file handling.
Progress indicators.
Cancelable import operations.
Error recovery.
Efficient caching.

Provide configurable dataset size limits based on available system resources rather than arbitrary low restrictions.

Clearly communicate when a dataset is too large for available memory or processing resources.

17. Security & Privacy
All data must remain on the user's computer.
No cloud uploads.
No external analytics.
No telemetry.
No mandatory license checks.
No account creation.
No external API calls.
Secure local file handling.
Validate imported files.
Sanitize HTML and SVG content.
Protect against malicious formulas and scripts.
Use a secure Electron configuration.
Keep renderer access to privileged operating system APIs restricted.
18. Windows Installation & Distribution

Deliver a professional Windows installer.

Requirements:

Windows 10 and Windows 11.
64-bit support.
.exe installer.
Optional portable version.
Desktop shortcut.
Start Menu shortcut.
Application icon.
Uninstaller.
Offline installation.
No internet dependency during installation.
No additional runtime downloads.

Package all required application dependencies.

19. Quality Assurance & Testing

Before release, verify:

Every chart renders correctly.
Drag-and-drop works.
Resize and positioning work.
All supported file imports work.
Data transformations work.
Filters work.
Cross-filtering works.
Dashboard saving works.
Dashboard reopening works.
Autosave works.
HTML exports work offline.
PDF exports work.
Maps render from local assets.
Large datasets do not freeze the interface.
Application works without internet access.
No login or registration is required.

Do not leave placeholder buttons, nonfunctional menus, fake charts, or unfinished modules.

20. Development & Delivery Strategy

Develop the application in clearly defined phases.

Phase 1: Desktop application foundation and UI architecture.

Phase 2: Data import engine and data preview.

Phase 3: Drag-and-drop dashboard designer.

Phase 4: Complete chart and visualization library.

Phase 5: Interactive maps and geographic analytics.

Phase 6: Data transformation and formula engine.

Phase 7: Dashboard templates and smart dashboard generation.

Phase 8: Advanced interactions, filters, and drill-down.

Phase 9: Export and publishing engine.

Phase 10: Project management and autosave.

Phase 11: Performance optimization and security testing.

Phase 12: Windows installer and final QA.

Each phase must produce working functionality that integrates with the previous phases.

Do not build everything as a single oversized component. Use modular architecture, reusable components, clean services, and maintainable code.

21. Final Deliverables

Deliver:

Complete Windows desktop application source code.
Fully functional React frontend.
Desktop application backend.
Data processing engine.
Chart and visualization engine.
Map visualization engine.
Dashboard builder.
Data transformation studio.
Template library.
Export engine.
Sample datasets.
Sample dashboards.
Offline documentation.
Windows .exe installer.
Portable Windows build.
Installation instructions.
User manual.
Developer documentation.
22. Final Acceptance Criteria

The project is considered complete only when a user can:

Install VC-Dashboard Maker on Windows without an internet connection.
Open it without creating an account.
Import CSV, JSON, Excel, and other supported data files.
Preview and transform imported data.
Automatically generate a suggested dashboard.
Create a dashboard from scratch.
Drag, drop, resize, and configure widgets.
Create modern charts, KPIs, tables, and maps.
Combine multiple datasets.
Apply filters and interactive analysis.
Save and reopen dashboard projects.
Export dashboards as standalone HTML files.
Open the exported HTML dashboard on another computer without internet access.
Export reports as PDF and other supported formats.
Perform all essential operations without any internet connection.

MOST IMPORTANT INSTRUCTION:

Build VC-Dashboard Maker as a genuinely usable, professional, offline-first Business Intelligence and Dashboard Design Studio.

Prioritize functionality, data accuracy, usability, performance, and a polished desktop experience.

Do not compromise the 100% offline requirement.

Do not deliver merely a visual prototype. Build the actual working application, test every major feature, and deliver a production-ready Windows installer.