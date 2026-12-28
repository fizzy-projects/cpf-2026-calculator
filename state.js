/* =========================================================================
   STATE, SAMPLE PRESETS, JOB COLORS & SPREADSHEET RANGE HELPERS
   ========================================================================= */
const JOB_PALETTE = [
  "#2563eb", "#0d9488", "#d97706", "#7c3aed",
  "#db2777", "#059669", "#ea580c", "#4f46e5"
];

const ACCOUNT_COLS = ["oa", "sa", "ma", "ra"];

function getJobColor(label) {
  const key = (label || "JOB").trim().toUpperCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = key.charCodeAt(i) + ((hash << 5) - hash);
  }
  return JOB_PALETTE[Math.abs(hash) % JOB_PALETTE.length];
}

function nextAutoLabel(monthRows) {
  const used = new Set(monthRows.map(r => (r.label || "").trim().toUpperCase()));
  for (let i = 0; i < 26; i++) {
    const candidate = `Job ${String.fromCharCode(65 + i)}`;
    if (!used.has(candidate.toUpperCase())) return candidate;
  }
  return `Job ${monthRows.length + 1}`;
}

let uidCounter = 1;
function createRow(overrides = {}) {
  return {
    id: `row_${uidCounter++}`,
    selected: false,
    showWorkings: false,
    label: "Job A",
    caseType: "employee",
    age: 30,
    optedIn: true,
    oa: "",
    sa: "",
    ma: "",
    ra: "",
    ...overrides
  };
}

function createBlankState() {
  uidCounter = 1;
  return [
    { name: "Month 1", rows: [createRow({ label: "Job A" })] },
    { name: "Month 2", rows: [createRow({ label: "Job A" })] },
    { name: "Month 3", rows: [createRow({ label: "Job A" })] }
  ];
}

const SAMPLE_PRESETS = {
  hybrid: {
    title: "Multi-Job Hybrid (Normal + Grab Car)",
    desc: "Age 29 · Full-time employee ($4,000) + part-time Grab Car",
    build: () => [
      {
        name: "Month 1",
        rows: [
          createRow({ label: "Office Job", caseType: "employee", age: 29, oa: "920", sa: "240", ma: "320", ra: "" }),
          createRow({ label: "Grab Car", caseType: "platform_car", age: 29, oa: "114", sa: "30", ma: "96", ra: "" })
        ]
      },
      {
        name: "Month 2",
        rows: [
          createRow({ label: "Office Job", caseType: "employee", age: 29, oa: "920", sa: "240", ma: "320", ra: "" }),
          createRow({ label: "Grab Car", caseType: "platform_car", age: 29, oa: "133", sa: "35", ma: "112", ra: "" })
        ]
      },
      {
        name: "Month 3",
        rows: [
          createRow({ label: "Office Job", caseType: "employee", age: 29, oa: "966", sa: "252", ma: "336", ra: "" })
        ]
      }
    ]
  },
  platform_post95: {
    title: "Platform: Born ≥1995 (Cohort A)",
    desc: "Age 28 (Born 1998) · Motorcycle (35% FEDA) · OA/SA/MA",
    build: () => [
      { name: "Month 1", rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", age: 28, oa: "161", sa: "42", ma: "57", ra: "" })] },
      { name: "Month 2", rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", age: 28, oa: "194", sa: "50", ma: "68", ra: "" })] },
      { name: "Month 3", rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", age: 28, oa: "178", sa: "46", ma: "62", ra: "" })] }
    ]
  },
  platform_pre95_optin: {
    title: "Platform: Born <1995 Opted In",
    desc: "Age 42 (Born 1984) · Car (60% FEDA) · Cohort A 21% rate",
    build: () => [
      { name: "Month 1", rows: [createRow({ label: "Grab Car", caseType: "platform_car", age: 42, optedIn: true, oa: "143", sa: "48", ma: "61", ra: "" })] },
      { name: "Month 2", rows: [createRow({ label: "Grab Car", caseType: "platform_car", age: 42, optedIn: true, oa: "167", sa: "55", ma: "72", ra: "" })] },
      { name: "Month 3", rows: [createRow({ label: "Grab Car", caseType: "platform_car", age: 42, optedIn: true, oa: "155", sa: "52", ma: "66", ra: "" })] }
    ]
  },
  platform_pre95_no_optin: {
    title: "Platform: Born <1995 Not Opted In",
    desc: "Age 42 (Born 1984) · Moto (35% FEDA) · Cohort B 9% MA-only",
    build: () => [
      { name: "Month 1", rows: [createRow({ label: "Deliveroo", caseType: "platform_moto", age: 42, optedIn: false, oa: "", sa: "", ma: "117", ra: "" })] },
      { name: "Month 2", rows: [createRow({ label: "Deliveroo", caseType: "platform_moto", age: 42, optedIn: false, oa: "", sa: "", ma: "140.40", ra: "" })] },
      { name: "Month 3", rows: [createRow({ label: "Deliveroo", caseType: "platform_moto", age: 42, optedIn: false, oa: "", sa: "", ma: "128.70", ra: "" })] }
    ]
  },
  pr_graduated: {
    title: "1st & 2nd Year PR Graduated Rates",
    desc: "Age 34 · Transitioning from 1st Yr PR (9%) to 2nd Yr PR (24%)",
    build: () => [
      { name: "Month 1", rows: [createRow({ label: "Tech Role (Yr 1)", caseType: "pr_yr1", age: 34, oa: "280", sa: "73", ma: "97", ra: "" })] },
      { name: "Month 2", rows: [createRow({ label: "Tech Role (Yr 1)", caseType: "pr_yr1", age: 34, oa: "280", sa: "73", ma: "97", ra: "" })] },
      { name: "Month 3", rows: [createRow({ label: "Tech Role (Yr 2)", caseType: "pr_yr2", age: 34, oa: "746", sa: "195", ma: "259", ra: "" })] }
    ]
  },
  phased_low_income: {
    title: "Low-Income Wage Tiers (≤$500 & $500–$750)",
    desc: "Age 40 · Demonstrates $85.00 employer-only & $85–$277.50 phased-in bridge",
    build: () => [
      { name: "Month 1", rows: [createRow({ label: "Part-Time ($450)", caseType: "employee", age: 40, oa: "43.47", sa: "14.48", ma: "18.55", ra: "" })] },
      { name: "Month 2", rows: [createRow({ label: "Part-Time ($600)", caseType: "employee", age: 40, oa: "91.97", sa: "30.63", ma: "39.40", ra: "" })] },
      { name: "Month 3", rows: [createRow({ label: "Part-Time ($700)", caseType: "employee", age: 40, oa: "135.68", sa: "45.19", ma: "58.13", ra: "" })] }
    ]
  }
};

function loadSamplePreset(presetKey) {
  uidCounter = 1;
  const preset = SAMPLE_PRESETS[presetKey] || SAMPLE_PRESETS.hybrid;
  return preset.build();
}

let monthsState = createBlankState();
let globalShowWorkings = false;

let cellSelection = {
  active: false,
  isDragging: false,
  mIdx: null,
  startRow: 0,
  startCol: 0,
  endRow: 0,
  endCol: 0
};

function getNormalizedRange() {
  if (!cellSelection.active) return null;
  return {
    mIdx: cellSelection.mIdx,
    rMin: Math.min(cellSelection.startRow, cellSelection.endRow),
    rMax: Math.max(cellSelection.startRow, cellSelection.endRow),
    cMin: Math.min(cellSelection.startCol, cellSelection.endCol),
    cMax: Math.max(cellSelection.startCol, cellSelection.endCol)
  };
}

function applyRangeHighlight() {
  document.querySelectorAll("td.cell-in-range").forEach(td => td.classList.remove("cell-in-range"));
  const range = getNormalizedRange();
  if (!range) return;

  for (let r = range.rMin; r <= range.rMax; r++) {
    for (let c = range.cMin; c <= range.cMax; c++) {
      const td = document.querySelector(
        `section[data-midx="${range.mIdx}"] tr[data-ridx="${r}"] td[data-col="${ACCOUNT_COLS[c]}"]`
      );
      if (td) td.classList.add("cell-in-range");
    }
  }
}
