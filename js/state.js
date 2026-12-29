/* =========================================================================
   APPLICATION STATE, LOAD EXAMPLES & SPREADSHEET SELECTION HELPERS
   ========================================================================= */
// Restrained Royal & Slate Indicator Palette
const JOB_PALETTE = [
  "#1e3a8a", "#0f766e", "#3b5998", "#475569",
  "#2563eb", "#0e7490", "#334155", "#1d4ed8"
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
    optedIn: true,
    reverseBasis: "accounts", // 'accounts' | 'total' | 'employee' | 'employer'
    oa: "",
    sa: "",
    ma: "",
    ra: "",
    singleCpfAmount: "",
    grossIncome: "",
    ...overrides
  };
}

function createBlankState() {
  uidCounter = 1;
  const periods = DATE_UTILS.getDefaultThreeMonths(); // Dec, Nov, Oct 2026
  return periods.map((p, idx) => ({
    label: `Month ${idx + 1}`,
    month: p.month,
    year: p.year,
    rows: [createRow({ label: "Job A" })]
  }));
}

let appState = {
  mode: "reverse",       // 'reverse' (Income from CPF) | 'forward' (CPF from Income)
  dob: "",               // YYYY-MM-DD
  showSplit: false,      // Toggle visibility of Employee vs Employer contribution pills
  globalShowWorkings: false
};

let monthsState = createBlankState();

function resolveMonthAge(monthObj) {
  const computed = DATE_UTILS.calculateCpfAge(appState.dob, monthObj.year, monthObj.month);
  return computed !== null ? computed : 30;
}

function resolveMonthPre1995(monthObj) {
  const age = resolveMonthAge(monthObj);
  return DATE_UTILS.isBornBefore1995(appState.dob, age);
}

// Load Example Presets (Prioritizing Low-Income Singapore Citizen Cases)
const SAMPLE_PRESETS = {
  sc_below_500: {
    title: "SC Low Income: Below $500",
    desc: "Age 32 · $380–$450/mo · Employer-only 17% (0% emp)",
    dob: "1994-03-15",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Retail Part-Time", caseType: "employee", oa: "42.28", sa: "11.02", ma: "14.70", grossIncome: "400" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Retail Part-Time", caseType: "employee", oa: "47.56", sa: "12.40", ma: "16.54", grossIncome: "450" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Retail Part-Time", caseType: "employee", oa: "40.16", sa: "10.47", ma: "13.97", grossIncome: "380" })] }
      ];
    }
  },
  sc_between_500_750: {
    title: "SC Low Income: $500 – $750 Phased-In",
    desc: "Age 38 · $550–$700/mo · Phased-in employee bridge",
    dob: "1988-05-10",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "F&B Crew", caseType: "employee", oa: "70.39", sa: "23.45", ma: "30.16", grossIncome: "550" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "F&B Crew", caseType: "employee", oa: "100.48", sa: "33.47", ma: "43.05", grossIncome: "620" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "F&B Crew", caseType: p[2].month, year: p[2].year, caseType: "employee", oa: "135.68", sa: "45.19", ma: "58.13", grossIncome: "700" })] }
      ];
    }
  },
  sc_all_three_tiers: {
    title: "SC Low Income: Across All 3 Wage Tiers",
    desc: "Age 30 · Compares $450 (≤$500), $650 ($500–$750) & $900 (>$750)",
    dob: "1996-02-20",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Tier 4 (>$750)", caseType: "employee", oa: "207.03", sa: "53.98", ma: "71.99", grossIncome: "900" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Tier 3 ($500–$750)", caseType: "employee", oa: "124.96", sa: "32.58", ma: "43.46", grossIncome: "650" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Tier 2 (≤$500)", caseType: "employee", oa: "47.56", sa: "12.40", ma: "16.54", grossIncome: "450" })] }
      ];
    }
  },
  sc_senior_low_income: {
    title: "SC Senior Low Income (Age 58, RA)",
    desc: "Age 58 · $700/mo · 16% Er + phased Emp · OA/RA/MA",
    dob: "1968-04-12",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Admin Support", caseType: "employee", oa: "77.66", ma: "67.94", ra: "74.40", grossIncome: "700" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Admin Support", caseType: "employee", oa: "65.30", ma: "57.13", ra: "62.57", grossIncome: "650" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Admin Support", caseType: "employee", oa: "28.24", ma: "24.70", ra: "27.06", grossIncome: "500" })] }
      ];
    }
  },
  sc_multi_part_time: {
    title: "SC Multi-Job: Two Part-Time Jobs",
    desc: "Age 29 · $480 + $650 part-time roles ($1,130/mo)",
    dob: "1997-07-08",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        {
          label: "Month 1", month: p[0].month, year: p[0].year,
          rows: [
            createRow({ label: "Cafe Barista", caseType: "employee", oa: "50.98", sa: "13.29", ma: "17.73", grossIncome: "480" }),
            createRow({ label: "Tutoring", caseType: "employee", oa: "124.96", sa: "32.58", ma: "43.46", grossIncome: "650" })
          ]
        },
        {
          label: "Month 2", month: p[1].month, year: p[1].year,
          rows: [
            createRow({ label: "Cafe Barista", caseType: "employee", oa: "47.56", sa: "12.40", ma: "16.54", grossIncome: "450" }),
            createRow({ label: "Tutoring", caseType: "employee", oa: "143.61", sa: "37.45", ma: "49.94", grossIncome: "700" })
          ]
        },
        {
          label: "Month 3", month: p[2].month, year: p[2].year,
          rows: [
            createRow({ label: "Cafe Barista", caseType: "employee", oa: "53.10", sa: "13.84", ma: "18.46", grossIncome: "500" })
          ]
        }
      ];
    }
  },
  sc_standard_above_750: {
    title: "SC Standard Employee (Above $750)",
    desc: "Age 30 · $4,000/mo · Full 37% rate (17% Er + 20% Emp)",
    dob: "1996-05-15",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Full-Time Role", caseType: "employee", oa: "920", sa: "240", ma: "320", grossIncome: "4000" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Full-Time Role", caseType: "employee", oa: "920", sa: "240", ma: "320", grossIncome: "4000" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Full-Time Role", caseType: "employee", oa: "920", sa: "240", ma: "320", grossIncome: "4000" })] }
      ];
    }
  },
  pr_yr1: {
    title: "1st Year PR (Graduated)",
    desc: "Age 34 · $5,000/mo · 9% graduated rate",
    dob: "1992-03-10",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr1", oa: "280", sa: "73", ma: "97", grossIncome: "5000" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr1", oa: "280", sa: "73", ma: "97", grossIncome: "5000" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr1", oa: "280", sa: "73", ma: "97", grossIncome: "5000" })] }
      ];
    }
  },
  pr_yr2: {
    title: "2nd Year PR (Graduated)",
    desc: "Age 34 · $5,000/mo · 24% graduated rate",
    dob: "1992-03-10",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr2", oa: "746", sa: "195", ma: "259", grossIncome: "5000" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr2", oa: "746", sa: "195", ma: "259", grossIncome: "5000" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Tech Role", caseType: "pr_yr2", oa: "746", sa: "195", ma: "259", grossIncome: "5000" })] }
      ];
    }
  },
  platform_car: {
    title: "Platform: Car (Born ≥1995)",
    desc: "Age 28 · 60% FEDA · Cohort A 20% rate",
    dob: "1998-06-12",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Grab Car", caseType: "platform_car", oa: "149", sa: "39", ma: "52", grossIncome: "3000" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Grab Car", caseType: "platform_car", oa: "174", sa: "45", ma: "61", grossIncome: "3500" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Grab Car", caseType: "platform_car", oa: "162", sa: "42", ma: "56", grossIncome: "3250" })] }
      ];
    }
  },
  platform_moto: {
    title: "Platform: Moto (Born <1995 Opt-In)",
    desc: "Age 42 · 35% FEDA · Cohort A 21% rate",
    dob: "1984-04-20",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", optedIn: true, oa: "155", sa: "52", ma: "66", grossIncome: "2000" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", optedIn: true, oa: "178", sa: "60", ma: "77", grossIncome: "2300" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Foodpanda", caseType: "platform_moto", optedIn: true, oa: "166", sa: "56", ma: "72", grossIncome: "2150" })] }
      ];
    }
  },
  platform_bike: {
    title: "Platform: Bike (Born <1995 Not Opt-In)",
    desc: "Age 42 · 20% FEDA · Cohort B 9% MA-only",
    dob: "1984-04-20",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Deliveroo", caseType: "platform_bike", optedIn: false, ma: "108", grossIncome: "1500" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Deliveroo", caseType: "platform_bike", optedIn: false, ma: "129.60", grossIncome: "1800" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Deliveroo", caseType: "platform_bike", optedIn: false, ma: "115.20", grossIncome: "1600" })] }
      ];
    }
  },
  multi_job_hybrid: {
    title: "Multi-Job: Salaried + Grab Car",
    desc: "Age 29 · Office job + part-time driving",
    dob: "1997-04-15",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        {
          label: "Month 1", month: p[0].month, year: p[0].year,
          rows: [
            createRow({ label: "Office Job", caseType: "employee", oa: "920", sa: "240", ma: "320", grossIncome: "4000" }),
            createRow({ label: "Grab Car", caseType: "platform_car", oa: "149", sa: "39", ma: "52", grossIncome: "3000" })
          ]
        },
        {
          label: "Month 2", month: p[1].month, year: p[1].year,
          rows: [
            createRow({ label: "Office Job", caseType: "employee", oa: "920", sa: "240", ma: "320", grossIncome: "4000" }),
            createRow({ label: "Grab Car", caseType: "platform_car", oa: "174", sa: "45", ma: "61", grossIncome: "3500" })
          ]
        },
        {
          label: "Month 3", month: p[2].month, year: p[2].year,
          rows: [
            createRow({ label: "Office Job", caseType: "employee", oa: "966", sa: "252", ma: "336", grossIncome: "4200" })
          ]
        }
      ];
    }
  },
  reverse_modes_demo: {
    title: "Reverse Modes: Emp / Er / Total CPF",
    desc: "Age 32 · Reversing via Employee, Employer & Total",
    dob: "1994-08-10",
    build: () => {
      const p = DATE_UTILS.getDefaultThreeMonths();
      return [
        { label: "Month 1", month: p[0].month, year: p[0].year, rows: [createRow({ label: "Via Employee Share", caseType: "employee", reverseBasis: "employee", singleCpfAmount: "900", grossIncome: "4500" })] },
        { label: "Month 2", month: p[1].month, year: p[1].year, rows: [createRow({ label: "Via Employer Share", caseType: "employee", reverseBasis: "employer", singleCpfAmount: "765", grossIncome: "4500" })] },
        { label: "Month 3", month: p[2].month, year: p[2].year, rows: [createRow({ label: "Via Total CPF", caseType: "employee", reverseBasis: "total", singleCpfAmount: "1665", grossIncome: "4500" })] }
      ];
    }
  }
};

function loadSamplePreset(presetKey) {
  uidCounter = 1;
  const preset = SAMPLE_PRESETS[presetKey] || SAMPLE_PRESETS.sc_between_500_750;
  appState.dob = preset.dob || "";
  monthsState = preset.build();
}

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
