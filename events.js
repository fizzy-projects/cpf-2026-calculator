/* =========================================================================
   SPREADSHEET SELECTION, COPY/PASTE, SAMPLE MENU & BULK DRAWER EVENTS
   ========================================================================= */
const monthsContainer = document.getElementById("monthsContainer");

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

// Drag-select across OA, SA, MA, RA cells
monthsContainer.addEventListener("mousedown", (e) => {
  const moneyInput = e.target.closest("input.cell-money");
  if (!moneyInput) {
    if (!e.target.closest(".bulk-drawer") && !e.target.closest(".bulk-fab")) {
      cellSelection.active = false;
      applyRangeHighlight();
    }
    return;
  }

  const tr = moneyInput.closest("tr[data-midx]");
  const mIdx = Number(tr.dataset.midx);
  const rIdx = Number(tr.dataset.ridx);
  const cIdx = ACCOUNT_COLS.indexOf(moneyInput.dataset.field);

  if (e.shiftKey && cellSelection.active && cellSelection.mIdx === mIdx) {
    cellSelection.endRow = rIdx;
    cellSelection.endCol = cIdx;
  } else {
    cellSelection = {
      active: true, isDragging: true, mIdx,
      startRow: rIdx, startCol: cIdx, endRow: rIdx, endCol: cIdx
    };
  }
  applyRangeHighlight();
});

monthsContainer.addEventListener("mousemove", (e) => {
  if (!cellSelection.isDragging) return;
  const td = e.target.closest("td[data-col]");
  if (!td) return;
  const tr = td.closest("tr[data-midx]");
  if (!tr || Number(tr.dataset.midx) !== cellSelection.mIdx) return;

  cellSelection.endRow = Number(tr.dataset.ridx);
  cellSelection.endCol = ACCOUNT_COLS.indexOf(td.dataset.col);
  applyRangeHighlight();
});

window.addEventListener("mouseup", () => {
  cellSelection.isDragging = false;
});

// Copy selected spreadsheet range
document.addEventListener("copy", (e) => {
  const range = getNormalizedRange();
  if (!range) return;
  const isMultiCell = range.rMin !== range.rMax || range.cMin !== range.cMax;
  const activeEl = document.activeElement;
  if (!isMultiCell && activeEl && activeEl.selectionStart !== activeEl.selectionEnd) return;

  e.preventDefault();
  const lines = [];
  for (let r = range.rMin; r <= range.rMax; r++) {
    const rowData = monthsState[range.mIdx].rows[r];
    if (!rowData) continue;
    const vals = [];
    for (let c = range.cMin; c <= range.cMax; c++) {
      vals.push(rowData[ACCOUNT_COLS[c]] || "0");
    }
    lines.push(vals.join("\t"));
  }
  e.clipboardData.setData("text/plain", lines.join("\n"));
});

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
  if (field === "age") {
    const optInCheckbox = tr.querySelector('input[data-field="optedIn"]');
    const enableOptIn = isPlatformCase(row.caseType) && Number(row.age) >= 32;
    optInCheckbox.disabled = !enableOptIn;
    optInCheckbox.closest(".optin-wrap").classList.toggle("disabled", !enableOptIn);
  }
  updateRowOutputsInPlace(tr, mIdx, rIdx);
});

monthsContainer.addEventListener("change", (e) => {
  const action = e.target.dataset.action;
  if (action === "select-month") {
    const mIdx = Number(e.target.dataset.midx);
    monthsState[mIdx].rows.forEach(r => { r.selected = e.target.checked; });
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
  }
});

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

      if (spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12) {
        menu.style.top = `${rect.top - menuHeight - 4}px`;
      } else {
        menu.style.top = `${rect.bottom + 4}px`;
      }
      menu.style.left = `${rect.left}px`;
    }
    return;
  }

  if (action === "add-row") {
    const mIdx = Number(btn.dataset.midx);
    const existing = monthsState[mIdx].rows;
    const template = existing[existing.length - 1];
    existing.push(createRow({
      label: nextAutoLabel(existing),
      caseType: "employee",
      age: template ? template.age : 30,
      optedIn: true
    }));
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

// Keyboard navigation & multi-cell Delete/Backspace clearing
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
    targetRow = nextTr || monthsContainer.querySelector(`section[data-midx="${mIdx + 1}"] tbody tr[data-ridx]`);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    let prevTr = tr.previousElementSibling;
    while (prevTr && prevTr.classList.contains("workings-row")) prevTr = prevTr.previousElementSibling;
    const prevRows = monthsContainer.querySelectorAll(`section[data-midx="${mIdx - 1}"] tbody tr[data-ridx]`);
    targetRow = prevTr || prevRows[prevRows.length - 1];
  } else if (e.key === "ArrowRight" && e.target.selectionStart === e.target.value.length && colIdx < 3) {
    e.preventDefault();
    targetRow = tr;
    targetCol = colIdx + 1;
  } else if (e.key === "ArrowLeft" && e.target.selectionStart === 0 && colIdx > 0) {
    e.preventDefault();
    targetRow = tr;
    targetCol = colIdx - 1;
  }

  if (targetRow) {
    const nextInput = targetRow.querySelector(`input[data-field="${ACCOUNT_COLS[targetCol]}"]`);
    if (nextInput) {
      cellSelection = {
        active: true, isDragging: false,
        mIdx: Number(targetRow.dataset.midx),
        startRow: Number(targetRow.dataset.ridx), startCol: targetCol,
        endRow: Number(targetRow.dataset.ridx), endCol: targetCol
      };
      applyRangeHighlight();
      nextInput.focus();
      nextInput.select();
    }
  }
});

// Multi-cell / multi-row paste (OA, SA, MA, RA order)
monthsContainer.addEventListener("paste", (e) => {
  const startColIdx = ACCOUNT_COLS.indexOf(e.target.dataset?.field);
  if (startColIdx === -1) return;

  const rawText = (e.clipboardData || window.clipboardData).getData("text");
  if (!rawText || (!rawText.includes("\t") && !rawText.includes(",") && !rawText.includes("\n"))) return;

  e.preventDefault();
  const tr = e.target.closest("tr[data-midx]");
  const mIdx = Number(tr.dataset.midx);
  const rIdx = Number(tr.dataset.ridx);

  rawText.trim().split(/\r?\n/).forEach((line, lineOffset) => {
    const cells = line.split(/\t|,/).map(v => v.replace(/[$,\s]/g, ""));
    const targetRowIdx = rIdx + lineOffset;

    while (monthsState[mIdx].rows.length <= targetRowIdx) {
      const prev = monthsState[mIdx].rows[monthsState[mIdx].rows.length - 1];
      monthsState[mIdx].rows.push(createRow({
        label: nextAutoLabel(monthsState[mIdx].rows),
        caseType: "employee",
        age: prev ? prev.age : 30,
        optedIn: true
      }));
    }

    cells.forEach((val, colOffset) => {
      const colName = ACCOUNT_COLS[startColIdx + colOffset];
      if (colName && val !== "" && !isNaN(Number(val))) {
        monthsState[mIdx].rows[targetRowIdx][colName] = String(Number(val));
      }
    });
  });

  renderApp();
});

// Floating Bulk Edit Drawer
const bulkDrawer = document.getElementById("bulkDrawer");
document.getElementById("toggleDrawerBtn").addEventListener("click", () => bulkDrawer.classList.toggle("open"));
document.getElementById("closeDrawerBtn").addEventListener("click", () => bulkDrawer.classList.remove("open"));

document.getElementById("applyBulkBtn").addEventListener("click", () => {
  const labelVal = document.getElementById("bulkLabel").value.trim();
  const ageVal = document.getElementById("bulkAge").value.trim();
  const caseVal = document.getElementById("bulkCase").value;
  const optInVal = document.getElementById("bulkOptIn").value;

  monthsState.forEach(m => m.rows.forEach(row => {
    if (!row.selected) return;
    if (labelVal) row.label = labelVal;
    if (ageVal && !isNaN(Number(ageVal))) row.age = Number(ageVal);
    if (caseVal) row.caseType = caseVal;
    if (optInVal !== "") row.optedIn = optInVal === "true";
  }));
  renderApp();
});

document.getElementById("clearSelectionBtn").addEventListener("click", () => {
  monthsState.forEach(m => m.rows.forEach(r => { r.selected = false; }));
  cellSelection.active = false;
  renderApp();
});

// Header Controls & Sample Preset Dropdown
const toggleAllBtn = document.getElementById("toggleAllWorkingsBtn");
toggleAllBtn.addEventListener("click", () => {
  globalShowWorkings = !globalShowWorkings;
  toggleAllBtn.classList.toggle("btn-active", globalShowWorkings);
  toggleAllBtn.textContent = globalShowWorkings ? "Hide All Workings" : "Show All Workings";
  renderApp();
});

const sampleBtn = document.getElementById("loadSampleBtn");
const sampleMenu = document.getElementById("sampleMenu");

sampleMenu.innerHTML = Object.entries(SAMPLE_PRESETS).map(([key, preset]) => `
  <button type="button" class="sample-option" data-preset="${key}" role="option">
    <span class="sample-opt-title">${preset.title}</span>
    <span class="sample-opt-desc">${preset.desc}</span>
  </button>
`).join("");

sampleBtn.addEventListener("click", () => {
  const isOpen = sampleMenu.classList.toggle("open");
  sampleBtn.setAttribute("aria-expanded", String(isOpen));
});

sampleMenu.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-preset]");
  if (!opt) return;
  monthsState = loadSamplePreset(opt.dataset.preset);
  cellSelection.active = false;
  sampleMenu.classList.remove("open");
  sampleBtn.setAttribute("aria-expanded", "false");
  renderApp();
});

document.getElementById("clearAllBtn").addEventListener("click", () => {
  monthsState = createBlankState();
  cellSelection.active = false;
  renderApp();
});

renderApp();
