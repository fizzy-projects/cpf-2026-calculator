# 2026 CPF & Monthly Job Income Calculator

A web application for bidirectional **2026 Singapore CPF** and **monthly gross job income** calculations across three consecutive months (defaulting to **Dec, Nov, and Oct 2026**). Built with vanilla HTML, CSS, and modular JavaScript—zero build steps or external frameworks required.

---

## Key Features

- **Bidirectional Calculation Tabs:**
  - **Income from CPF (Reverse):** Estimate monthly gross income from `OA + SA + MA + RA`, `Total CPF`, `Employee / Worker Share`, or `Employer / Operator Share`.
  - **CPF from Income (Forward):** Calculate `Employee Share`, `Employer Share`, `Total CPF`, `Take-Home Pay`, and age-based `OA / SA / MA / RA` allocations.
- **2026 CPF Rules & Cohorts:**
  - Supports **Normal Employees (SC & 3rd+ Year PR)**, **1st & 2nd Year PRs (Graduated Rates)**, and **Platform Workers** (Car 60% FEDA, Motorcycle 35% FEDA, Bicycle 20% FEDA across Cohort A and Cohort B).
  - Handles the **\$8,000 Ordinary Wage (OW) ceiling**, **≤\$50 exempt tier**, **\$50.01–\$500 employer-only tier**, and **\$500.01–\$750 phased-in transition bridge**.
- **Automatic CPF Age Calculation:** Enter a **Date of Birth** once at the top to automatically compute exact CPF age for each month's selected Month & Year.
- **Spreadsheet & CPF PDF Copy-Paste:**
  - Drag or `Shift + Click` / `Shift + Arrow` to multi-select `OA`, `SA`, `MA`, and `RA` cells and copy/paste directly with Excel, Google Sheets, or other rows.
  - Paste copied transaction rows directly from **CPF Contribution History PDF statements**.
- **Interactive 5-Tab 2026 CPF Guide:** Includes a variable legend, an interactive age-selectable wage-tier SVG graph, collapsible algebraic formula derivations, worked case studies, and a formula cheatsheet.

---

## Project Structure & File Responsibilities

```text
project-root/
├── index.html
├── README.md
├── templates/
│   ├── monthCard.html
│   └── guideModal.html
├── css/
│   ├── tokens.css
│   ├── controls.css
│   ├── spreadsheet.css
│   ├── drawer.css
│   └── modal.css
└── js/
    ├── cpfConstants.js
    ├── dateUtils.js
    ├── cpfReverseEngine.js
    ├── cpfForwardEngine.js
    ├── state.js
    ├── templateLoader.js
    ├── renderer.js
    ├── guideModal.js
    ├── clipboard.js
    └── events.js
```

---

### 1. Root & HTML Templates

| File | Responsibility |
| :--- | :--- |
| **`index.html`** | Main entry point and semantic page shell. Renders the header toolbar, primary mode tabs (`Income from CPF` vs. `CPF from Income`), Date of Birth bar, empty containers for the 3 monthly cards, summary card, floating Bulk Edit drawer, and modal backdrop. Links all CSS and JS modules in dependency order. |
| **`templates/monthCard.html`** | Pure HTML `<template>` definitions for month cards, reverse/forward table headers, spreadsheet rows, inline step-by-step workings rows, and the bottom 3-month average summary card. Keeps HTML markup clean and syntax-highlighted outside of JavaScript. |
| **`templates/guideModal.html`** | Pure HTML content for the 5-tab **2026 CPF & Income Calculation Guide** modal (`1. Concepts & Graph`, `2. Income → CPF`, `3. CPF → Income`, `4. Case Studies`, and `5. Formula Cheatsheet`), including the collapsible phased-in formula derivation. |

---

### 2. Stylesheets (`css/`)

| File | Responsibility |
| :--- | :--- |
| **`css/tokens.css`** | Central design system defining CSS custom properties (`--royal`, `--surface`, `--border`, `--text`, `--teal-text`), standardized typography (`Inter` / system sans-serif), tabular numbers, overall container layout, and the bottom summary card styling. |
| **`css/controls.css`** | Styles for shared buttons, the primary 2-column mode switcher tabs, the Date of Birth toolbar, and the **Load Example** dropdown menu. |
| **`css/spreadsheet.css`** | Styles for monthly spreadsheet cards, month/year dropdowns, flush numeric inputs, custom CPF case dropdown menus, Employee/Employer split pills, multi-cell range selection highlights, and expandable inline workings panels. |
| **`css/drawer.css`** | Styles for the floating bottom-right **Bulk Edit** action button (FAB) and slide-up drawer panel used to update multiple checked rows at once. |
| **`css/modal.css`** | Styles for the **2026 CPF Guide** overlay backdrop, scrollable modal card, tab navigation bar, reference tables, formula callout boxes, collapsible `<details>` derivation accordion, and interactive SVG graph controls. |

---

### 3. JavaScript Modules (`js/`)

| File | Responsibility |
| :--- | :--- |
| **`js/cpfConstants.js`** | Single source of truth for 2026 CPF constants (`\$8,000` OW ceiling), case metadata (FEDA percentages), reverse basis labels, 2026 rate tables (SC, 1st/2nd Yr PR, Platform Cohort A & B), `OA/SA/MA/RA` age allocation ratios, and shared rounding/share helper functions. |
| **`js/dateUtils.js`** | Manages default months (`Month 1 = Dec 2026`, `Month 2 = Nov 2026`, `Month 3 = Oct 2026`), month/year dropdown options, and exact CPF age calculation from Date of Birth (applying CPF's rule that age-band changes take effect the month after a birthday). |
| **`js/cpfReverseEngine.js`** | **Reverse calculation engine (`CPF → Monthly Job Income`)**. Computes estimated gross income from `OA+SA+MA+RA`, `Total CPF`, `Employee Share`, or `Employer Share`, automatically detecting `≤\$500` employer-only, `\$500–\$750` phased-in, and `>\$750` standard tiers as well as FEDA gross-ups. |
| **`js/cpfForwardEngine.js`** | **Forward calculation engine (`Monthly Job Income → CPF`)**. Applies the `\$8,000` OW ceiling, wage tiers, official CPF rounding rules, and age-based `OA`, `SA`, `MA`, and `RA` account allocations, generating step-by-step workings. |
| **`js/state.js`** | Holds centralized application state (`appState`, `monthsState`, `cellSelection`), row factory helpers, age resolution wrappers, multi-cell range normalization/highlighting helpers, and all built-in **Load Example** presets (prioritizing low-income Singapore Citizen scenarios). |
| **`js/templateLoader.js`** | Asynchronously fetches `templates/monthCard.html` and `templates/guideModal.html` on startup, registers `<template>` elements in the DOM, and exposes `TEMPLATE_LOADER.clone()` for clean DOM cloning. |
| **`js/renderer.js`** | Pure DOM rendering layer. Clones HTML templates to render the header state, 3 monthly spreadsheet tables, Employee/Employer split pills, inline workings, and the 3-month average summary card, plus fast in-place cell updates while typing. |
| **`js/guideModal.js`** | Controls the **2026 CPF Guide** modal open/close behavior, tab switching, and renders the interactive SVG wage-tier chart with age-group selection (`≤55` to `>70`) and `Total CPF` vs. `Employee vs. Employer` curve toggling. |
| **`js/clipboard.js`** | Handles spreadsheet-style multi-cell mouse drag / `Shift + Click` range selection, tab-separated copy (`Ctrl/Cmd + C`), multi-cell paste (`Ctrl/Cmd + V`), and regex parsing for rows copied directly from CPF Contribution History PDF statements. |
| **`js/events.js`** | Main event coordinator and application bootstrapper. Wires up mode tabs, Date of Birth inputs, keyboard arrow/delete navigation, row actions (`+ Add Job`, `Workings`, `Delete`), Bulk Edit drawer actions, and initializes the app on page load. |

---

## Local Development & Deployment

- **Local Testing:** Open the project folder in **VS Code** and launch `index.html` with the **Live Server** extension (an HTTP server is required so `fetch()` can load files from `templates/`).
- **Production Deployment:** Push changes to **GitHub**; **Vercel** automatically deploys the static site with zero build configuration required.
