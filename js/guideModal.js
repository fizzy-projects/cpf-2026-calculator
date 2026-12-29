/* =========================================================================
   2026 CPF & INCOME CALCULATION GUIDE MODAL + AGE-SELECTABLE WAGE-TIER GRAPH
   ========================================================================= */
const GUIDE_GRAPH_AGE_BANDS = [
  { label: "Age ≤ 55",        er: 0.17,  ee: 0.20,  tot: 0.37,  k: 0.60  },
  { label: "Above 55 to 60",  er: 0.16,  ee: 0.18,  tot: 0.34,  k: 0.54  },
  { label: "Above 60 to 65",  er: 0.125, ee: 0.125, tot: 0.25,  k: 0.375 },
  { label: "Above 65 to 70",  er: 0.09,  ee: 0.075, tot: 0.165, k: 0.225 },
  { label: "Above 70",        er: 0.075, ee: 0.05,  tot: 0.125, k: 0.15  }
];

function fmtGuideDollar(num) {
  return Number.isInteger(num) ? `$${num}` : `$${num.toFixed(2)}`;
}

function fmtGuidePct(dec) {
  const pct = dec * 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

function renderGuideTierGraph(mode = "total", bandIndex = 0) {
  const container = document.getElementById("guideGraphContainer");
  const caption = document.getElementById("guideGraphCaption");
  if (!container) return;

  const band = GUIDE_GRAPH_AGE_BANDS[bandIndex] || GUIDE_GRAPH_AGE_BANDS[0];
  const c50 = 50 * band.er;
  const c500 = 500 * band.er;
  const er750 = 750 * band.er;
  const ee750 = 750 * band.ee;
  const c750 = 750 * band.tot;
  const er1000 = 1000 * band.er;
  const ee1000 = 1000 * band.ee;
  const c1000 = 1000 * band.tot;

  if (caption) {
    caption.textContent = mode === "total"
      ? `${band.label}: Total CPF Contribution C (${fmtGuidePct(band.tot)} above $750) vs. Monthly Wage`
      : `${band.label}: Employee Deduction (${fmtGuidePct(band.ee)}) vs. Employer Contribution (${fmtGuidePct(band.er)})`;
  }

  // Keep fixed Y-axis scale ($0..$400) so switching age groups visually shows the curve flattening!
  const xForWage = (w) => 64 + (w / 1000) * 600;
  const yForCpf = (c) => 210 - (c / 400) * 184;

  const totalPoints = [
    [0, 0], [50, 0], [50, c50], [500, c500], [750, c750], [1000, c1000]
  ].map(([w, c]) => `${xForWage(w).toFixed(1)},${yForCpf(c).toFixed(1)}`).join(" ");

  const employerPoints = [
    [0, 0], [50, 0], [50, c50], [500, c500], [750, er750], [1000, er1000]
  ].map(([w, c]) => `${xForWage(w).toFixed(1)},${yForCpf(c).toFixed(1)}`).join(" ");

  const employeePoints = [
    [0, 0], [500, 0], [750, ee750], [1000, ee1000]
  ].map(([w, c]) => `${xForWage(w).toFixed(1)},${yForCpf(c).toFixed(1)}`).join(" ");

  const x50 = xForWage(50).toFixed(1);
  const x500 = xForWage(500).toFixed(1);
  const x750 = xForWage(750).toFixed(1);
  const x1000 = xForWage(1000).toFixed(1);

  const curveMarkup = mode === "total"
    ? `
      <polyline fill="none" stroke="#1e3a8a" stroke-width="3" points="${totalPoints}" />
      <circle cx="${x500}" cy="${yForCpf(c500).toFixed(1)}" r="4.5" fill="#1e3a8a" />
      <text x="${Number(x500) - 8}" y="${yForCpf(c500) - 10}" text-anchor="end" font-size="11" font-weight="600" fill="#1e3a8a">C₅₀₀ = ${fmtGuideDollar(c500)}</text>
      <circle cx="${x750}" cy="${yForCpf(c750).toFixed(1)}" r="4.5" fill="#1e3a8a" />
      <text x="${Number(x750) - 8}" y="${yForCpf(c750) - 10}" text-anchor="end" font-size="11" font-weight="600" fill="#1e3a8a">C₇₅₀ = ${fmtGuideDollar(c750)}</text>
      <circle cx="${x1000}" cy="${yForCpf(c1000).toFixed(1)}" r="4.5" fill="#1e3a8a" />
      <text x="${Number(x1000) - 6}" y="${yForCpf(c1000) - 10}" text-anchor="end" font-size="11" font-weight="600" fill="#1e3a8a">${fmtGuideDollar(c1000)} (${fmtGuidePct(band.tot)})</text>
    `
    : `
      <polyline fill="none" stroke="#1e3a8a" stroke-width="2.8" points="${employerPoints}" />
      <polyline fill="none" stroke="#0f766e" stroke-width="2.8" points="${employeePoints}" />
      <circle cx="${x500}" cy="${yForCpf(c500).toFixed(1)}" r="4" fill="#1e3a8a" />
      <text x="${Number(x500) - 8}" y="${yForCpf(c500) - 9}" text-anchor="end" font-size="11" font-weight="600" fill="#1e3a8a">Er: ${fmtGuideDollar(c500)} (${fmtGuidePct(band.er)})</text>
      <circle cx="${x500}" cy="${yForCpf(0).toFixed(1)}" r="4" fill="#0f766e" />
      <text x="${Number(x500) - 8}" y="${yForCpf(0) - 8}" text-anchor="end" font-size="11" font-weight="600" fill="#0f766e">Emp: $0 (0%)</text>
      <circle cx="${x750}" cy="${yForCpf(ee750).toFixed(1)}" r="4" fill="#0f766e" />
      <text x="${Number(x750) + 6}" y="${yForCpf(ee750) - 8}" font-size="11" font-weight="600" fill="#0f766e">Emp: ${fmtGuideDollar(ee750)} (${fmtGuidePct(band.ee)})</text>
      <circle cx="${x750}" cy="${yForCpf(er750).toFixed(1)}" r="4" fill="#1e3a8a" />
      <text x="${Number(x750) + 6}" y="${yForCpf(er750) + 15}" font-size="11" font-weight="600" fill="#1e3a8a">Er: ${fmtGuideDollar(er750)} (${fmtGuidePct(band.er)})</text>
    `;

  container.innerHTML = `
    <svg viewBox="0 0 700 250" width="100%" height="auto" role="img" aria-label="2026 CPF Monthly Wage Tiers Chart">
      <!-- Shaded Tier Regions -->
      <rect x="${x50}" y="26" width="${x500 - x50}" height="184" fill="#f8fafc" />
      <rect x="${x500}" y="26" width="${x750 - x500}" height="184" fill="#eef3fb" />
      <rect x="${x750}" y="26" width="${x1000 - x750}" height="184" fill="#ffffff" />

      <!-- Horizontal Gridlines -->
      <line x1="64" y1="210" x2="664" y2="210" stroke="#cbd5e1" stroke-width="1.2" />
      <line x1="64" y1="${yForCpf(100).toFixed(1)}" x2="664" y2="${yForCpf(100).toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3,3" />
      <line x1="64" y1="${yForCpf(200).toFixed(1)}" x2="664" y2="${yForCpf(200).toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3,3" />
      <line x1="64" y1="${yForCpf(300).toFixed(1)}" x2="664" y2="${yForCpf(300).toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="3,3" />

      <!-- Vertical Tier Cutoffs -->
      <line x1="${x50}" y1="26" x2="${x50}" y2="210" stroke="#94a3b8" stroke-dasharray="3,3" />
      <line x1="${x500}" y1="26" x2="${x500}" y2="210" stroke="#1e3a8a" stroke-dasharray="4,3" />
      <line x1="${x750}" y1="26" x2="${x750}" y2="210" stroke="#1e3a8a" stroke-dasharray="4,3" />

      <!-- Region Headers -->
      <text x="${(Number(x50) + Number(x500)) / 2}" y="42" text-anchor="middle" font-size="10.5" font-weight="600" fill="#64748b">Employer-Only (${fmtGuidePct(band.er)})</text>
      <text x="${(Number(x500) + Number(x750)) / 2}" y="42" text-anchor="middle" font-size="10.5" font-weight="600" fill="#1e3a8a">Phased-In (k = ${band.k})</text>
      <text x="${(Number(x750) + Number(x1000)) / 2}" y="42" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">Full Rate (${fmtGuidePct(band.tot)})</text>

      <!-- Y-Axis Labels -->
      <text x="56" y="214" text-anchor="end" font-size="10.5" fill="#64748b">$0</text>
      <text x="56" y="${yForCpf(100) + 4}" text-anchor="end" font-size="10.5" fill="#64748b">$100</text>
      <text x="56" y="${yForCpf(200) + 4}" text-anchor="end" font-size="10.5" fill="#64748b">$200</text>
      <text x="56" y="${yForCpf(300) + 4}" text-anchor="end" font-size="10.5" fill="#64748b">$300</text>

      <!-- X-Axis Labels -->
      <text x="64" y="228" text-anchor="middle" font-size="10.5" fill="#64748b">$0</text>
      <text x="${x50}" y="228" text-anchor="middle" font-size="10.5" fill="#64748b">$50</text>
      <text x="${x500}" y="228" text-anchor="middle" font-size="11" font-weight="600" fill="#1e3a8a">$500</text>
      <text x="${x750}" y="228" text-anchor="middle" font-size="11" font-weight="600" fill="#1e3a8a">$750</text>
      <text x="${x1000}" y="228" text-anchor="middle" font-size="10.5" fill="#64748b">$1,000 Wage</text>

      ${curveMarkup}
    </svg>
  `;
}

function initGuideModal() {
  const guideModal = document.getElementById("guideModal");
  if (!guideModal) return;

  let currentGraphMode = "total";
  let currentAgeBandIdx = 0;

  renderGuideTierGraph(currentGraphMode, currentAgeBandIdx);

  document.getElementById("openGuideBtn").addEventListener("click", () => {
    guideModal.classList.add("open");
  });

  const closeBtn = document.getElementById("closeGuideBtn");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      guideModal.classList.remove("open");
    });
  }

  guideModal.addEventListener("click", (e) => {
    if (e.target === guideModal) guideModal.classList.remove("open");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && guideModal.classList.contains("open")) {
      guideModal.classList.remove("open");
    }
  });

  // Tab switching
  guideModal.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      guideModal.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      guideModal.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const targetPanel = document.getElementById(btn.dataset.tab);
      if (targetPanel) targetPanel.classList.add("active");
    });
  });

  // Graph Age Group Selector
  const ageSelect = document.getElementById("guideGraphAgeSelect");
  if (ageSelect) {
    ageSelect.addEventListener("change", (e) => {
      currentAgeBandIdx = Number(e.target.value) || 0;
      renderGuideTierGraph(currentGraphMode, currentAgeBandIdx);
    });
  }

  // Graph Metric Toggle Buttons (Total CPF vs Employee/Employer Split)
  guideModal.querySelectorAll(".graph-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      guideModal.querySelectorAll(".graph-toggle-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentGraphMode = btn.dataset.graphMode;
      renderGuideTierGraph(currentGraphMode, currentAgeBandIdx);
    });
  });
}
