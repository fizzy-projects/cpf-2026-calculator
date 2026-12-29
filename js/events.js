/* =========================================================================
   UI EVENT DELEGATION, KEYBOARD NAVIGATION, BULK DRAWER & BOOTSTRAP
   ========================================================================= */
const monthsContainer = document.getElementById("monthsContainer");

// Global outside-click & scroll menu dismissal
document.addEventListener("click", (e) => {
  if (!e.target.closest(".case-cell")) {
    document.querySelectorAll(".case-menu.open").forEach(m => m.classList.remove("open"));
  }
  if (!e.target.closest(".sample-dropdown")) {
    const sampleMenu = document.getElementById("sampleMenu");
    if (sampleMenu) sampleMenu.classList.remove("open");
    const sampleBtn = document.getElementById("loadSampleBtn");
    if (sampleBtn) sampleBtn.setAttribute("aria-expanded", "false");
  }
});

window.addEventListener("scroll", () => {
  document.querySelectorAll(".case-menu.open").forEach(m => m.classList.remove("open"));
}, true);

// Mode Switcher Tabs (Income from CPF vs CPF from Income)
document.querySelectorAll(".mode-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    const newMode = tab.dataset.mode;
    if (!newMode || newMode === appState.mode) return;
    appState.mode = newMode;
    cellSelection.active = false;
    renderApp();
  });
});

// Date of Birth & Reset Months Toolbar
const dobInput = document.getElementById("dobInput");
if (dobInput) {
  dobInput.addEventListener("change", (e) => {
    appState.dob = e.target.value;
    renderApp();
  });
}

const resetMonthsBtn = document.getElementById("resetMonthsBtn");
if (resetMonthsBtn) {
  resetMonthsBtn.addEventListener("click", () => {
    const defaults = DATE_UTILS.getDefaultThreeMonths();
    monthsState.forEach((m, idx) => {
      if (defaults[idx]) {
        m.month = defaults[idx].month;
        m.year = defaults[idx].year;
      }
    });
    renderApp();
  });
}

// Live text/number typing updates
monthsContainer.addEventListener("input", (e) => {
  const tr = e.target.closest("tr[data-midx]");
  if (!tr) return;
  const mIdx = Number(tr.dataset.midx);
  const rIdx = Number(tr.dataset.ridx);
  const field = e.target.dataset.field;
  if (!field) return;

  const row = monthsState[mIdx].rows[rIdx];
  if (field === "label") {
    row.label = e.target.value;
    tr.querySelector(".job-swatch").style.background = getJobColor(row.label);
    return;
  }

  row[field] = e.target.value;
  updateRowOutputsInPlace(tr, mIdx, rIdx);
});

// Checkbox & Select dropdown changes
monthsContainer.addEventListener("change", (e) => {
  const action = e.target.dataset.action;

  if (action === "change-month") {
    monthsState[Number(e.target.dataset.midx)].month = Number(e.target.value);
    renderApp();
    return;
  }

  if (action === "change-year") {
    monthsState[Number(e.target.dataset.midx)].year = Number(e.target.value);
    renderApp();
    return;
  }

  if (action === "select-month") {
    monthsState[Number(e.target.dataset.midx)].rows.forEach(r => { r.selected = e.target.checked; });
    renderApp();
    return;
  }

  const tr = e.target.closest("tr[data-midx]");
  if (!tr) return;
  const mIdx = Number(tr.dataset.midx);
  const rIdx = Number(tr.dataset.ridx);
  const row = monthsState[mIdx].rows[rIdx];

  if (action === "select") {
    row.selected = e.target.checked;
    renderApp();
  } else if (e.target.dataset.field === "optedIn") {
    row.optedIn = e.target.checked;
    updateRowOutputsInPlace(tr, mIdx, rIdx);
  } else if (e.target.dataset.field === "reverseBasis") {
    row.reverseBasis = e.target.value;
    cellSelection.active = false;
    renderApp();
  }
});

// Button clicks inside month panels
monthsContainer.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === "toggle-case-menu") {
    const menu = btn.nextElementSibling;
    const wasOpen = menu.classList.contains("open");
    document.querySelectorAll(".case-menu.open").forEach(m => m.classList.remove("open"));

    if (!wasOpen) {
      menu.classList.add("open");
      const rect = btn.getBoundingClientRect();
      const menuHeight = menu.offsetHeight || 260;
      const spaceBelow = window.innerHeight - rect.bottom;
      menu.style.top = (spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12)
        ? `${rect.top - menuHeight - 4}px`
        : `${rect.bottom + 4}px`;
      menu.style.left = `${rect.left}px`;
    }
    return;
  }

  if (action === "add-row") {
    const mIdx = Number(btn.dataset.midx);
    const existing = monthsState[mIdx].rows;
    existing.push(createRow({ label: nextAutoLabel(existing), caseType: "employee", optedIn: true }));
    renderApp();
    return;
  }

  const tr = btn.closest("tr[data-midx]");
  const mIdx = Number(tr.dataset.midx);
  const rIdx = Number(tr.dataset.ridx);

  if (action === "set-case") {
    monthsState[mIdx].rows[rIdx].caseType = btn.dataset.value;
    renderApp();
  } else if (action === "toggle-workings") {
    monthsState[mIdx].rows[rIdx].showWorkings = !monthsState[mIdx].rows[rIdx].showWorkings;
    renderApp();
  } else if (action === "delete") {
    monthsState[mIdx].rows.splice(rIdx, 1);
    cellSelection.active = false;
    renderApp();
  }
});

// Keyboard navigation, Shift+Arrow range selection & multi-cell clearing
monthsContainer.addEventListener("keydown", (e) => {
  if (e.target.dataset?.field === "label" && e.key === "Enter") {
    e.preventDefault();
    e.target.blur();
    return;
  }

  const colIdx = ACCOUNT_COLS.indexOf(e.target.dataset?.field);
  if (colIdx === -1) return;

  const tr = e.target.closest("tr[data-midx]");
  const mIdx = Number(tr.dataset.midx);
  const range = getNormalizedRange();

  if ((e.key === "Delete" || e.key === "Backspace") && range && (range.rMin !== range.rMax || range.cMin !== range.cMax)) {
    e.preventDefault();
    for (let r = range.rMin; r <= range.rMax; r++) {
      for (let c = range.cMin; c <= range.cMax; c++) {
        if (monthsState[range.mIdx].rows[r]) monthsState[range.mIdx].rows[r][ACCOUNT_COLS[c]] = "";
      }
    }
    renderApp();
    return;
  }

  let targetRow = null;
  let targetCol = colIdx;

  if (e.key === "Enter" || e.key === "ArrowDown") {
    e.preventDefault();
    let nextTr = tr.nextElementSibling;
    while (nextTr && nextTr.classList.contains("workings-row")) nextTr = nextTr.nextElementSibling;
    targetRow = nextTr || (e.shiftKey ? null : monthsContainer.querySelector(`section[data-midx="${mIdx + 1}"] tbody tr[data-ridx]`));
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    let prevTr = tr.previousElementSibling;
    while (prevTr && prevTr.classList.contains("workings-row")) prevTr = prevTr.previousElementSibling;
    const prevRows = monthsContainer.querySelectorAll(`section[data-midx="${mIdx - 1}"] tbody tr[data-ridx]`);
    targetRow = prevTr || (e.shiftKey ? null : prevRows[prevRows.length - 1]);
  } else if (e.key === "ArrowRight" && (e.shiftKey || e.target.selectionStart === e.target.value.length) && colIdx < 3) {
    e.preventDefault();
    targetRow = tr;
    targetCol = colIdx + 1;
  } else if (e.key === "ArrowLeft" && (e.shiftKey || e.target.selectionStart === 0) && colIdx > 0) {
    e.preventDefault();
    targetRow = tr;
    targetCol = colIdx - 1;
  }

  if (targetRow) {
    const nextInput = targetRow.querySelector(`input[data-field="${ACCOUNT_COLS[targetCol]}"]`);
    if (nextInput) {
      const nextRIdx = Number(targetRow.dataset.ridx);
      const nextMIdx = Number(targetRow.dataset.midx);

      if (e.shiftKey && cellSelection.active && cellSelection.mIdx === nextMIdx) {
        cellSelection.endRow = nextRIdx;
        cellSelection.endCol = targetCol;
      } else {
        cellSelection = { active: true, isDragging: false, mIdx: nextMIdx, startRow: nextRIdx, startCol: targetCol, endRow: nextRIdx, endCol: targetCol };
      }
      applyRangeHighlight();
      nextInput.focus();
      if (!e.shiftKey) nextInput.select();
    }
  }
});

// Floating Bulk Edit Drawer
const bulkDrawer = document.getElementById("bulkDrawer");
document.getElementById("toggleDrawerBtn").addEventListener("click", () => bulkDrawer.classList.toggle("open"));
document.getElementById("closeDrawerBtn").addEventListener("click", () => bulkDrawer.classList.remove("open"));

document.getElementById("applyBulkBtn").addEventListener("click", () => {
  const labelVal = document.getElementById("bulkLabel").value.trim();
  const caseVal = document.getElementById("bulkCase").value;
  const basisVal = document.getElementById("bulkBasis").value;
  const optInVal = document.getElementById("bulkOptIn").value;

  monthsState.forEach(m => m.rows.forEach(row => {
    if (!row.selected) return;
    if (labelVal) row.label = labelVal;
    if (caseVal) row.caseType = caseVal;
    if (basisVal) row.reverseBasis = basisVal;
    if (optInVal !== "") row.optedIn = optInVal === "true";
  }));
  renderApp();
});

document.getElementById("clearSelectionBtn").addEventListener("click", () => {
  monthsState.forEach(m => m.rows.forEach(r => { r.selected = false; }));
  cellSelection.active = false;
  renderApp();
});

// Header Toggles & Load Example Dropdown
document.getElementById("toggleSplitBtn").addEventListener("click", () => {
  appState.showSplit = !appState.showSplit;
  renderApp();
});

document.getElementById("toggleAllWorkingsBtn").addEventListener("click", () => {
  appState.globalShowWorkings = !appState.globalShowWorkings;
  renderApp();
});

const sampleBtn = document.getElementById("loadSampleBtn");
const sampleMenu = document.getElementById("sampleMenu");

Object.entries(SAMPLE_PRESETS).forEach(([key, preset]) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sample-option";
  btn.dataset.preset = key;
  btn.setAttribute("role", "option");

  const titleSpan = document.createElement("span");
  titleSpan.className = "sample-opt-title";
  titleSpan.textContent = preset.title;

  const descSpan = document.createElement("span");
  descSpan.className = "sample-opt-desc";
  descSpan.textContent = preset.desc;

  btn.append(titleSpan, descSpan);
  sampleMenu.appendChild(btn);
});

sampleBtn.addEventListener("click", () => {
  const isOpen = sampleMenu.classList.toggle("open");
  sampleBtn.setAttribute("aria-expanded", String(isOpen));
});

sampleMenu.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-preset]");
  if (!opt) return;
  loadSamplePreset(opt.dataset.preset);
  cellSelection.active = false;
  sampleMenu.classList.remove("open");
  sampleBtn.setAttribute("aria-expanded", "false");
  renderApp();
});

document.getElementById("clearAllBtn").addEventListener("click", () => {
  appState.dob = "";
  monthsState = createBlankState();
  cellSelection.active = false;
  renderApp();
});

// Bootstrap: Load HTML templates, bind Clipboard & Guide Modal, then render
(async function bootstrapApp() {
  await TEMPLATE_LOADER.init();
  CLIPBOARD_HELPER.init(monthsContainer);
  initGuideModal();
  renderApp();
})();
