/* =========================================================================
   DOM RENDERING & IN-PLACE UPDATES (USES PURE HTML TEMPLATES)
   ========================================================================= */
const currencyFmt = new Intl.NumberFormat("en-SG", {
  style: "currency",
  currency: "SGD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function getEngineForMode() {
  return appState.mode === "forward" ? CPF_2026_FORWARD_ENGINE : CPF_2026_REVERSE_ENGINE;
}

function renderApp() {
  syncHeaderAndProfileUI();
  renderMonths();
  renderSummary();
  applyRangeHighlight();
}

function syncHeaderAndProfileUI() {
  const isForward = appState.mode === "forward";

  // Mode Tabs
  document.querySelectorAll(".mode-tab").forEach(tab => {
    const active = tab.dataset.mode === appState.mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  // Concise Subtitle
  const subtitle = document.getElementById("appSubtitle");
  if (subtitle) {
    subtitle.textContent = isForward
      ? "Calculate 2026 Employee, Employer & OA/SA/MA/RA allocations (OW ceiling: $8,000)"
      : "2026 Ordinary Wage ceiling: $8,000";
  }

  // Emp/Er Split Toggle Button
  const splitBtn = document.getElementById("toggleSplitBtn");
  if (splitBtn) {
    splitBtn.classList.toggle("btn-active", appState.showSplit);
    splitBtn.setAttribute("aria-pressed", String(appState.showSplit));
    splitBtn.textContent = appState.showSplit ? "Hide Emp/Er Split" : "Show Emp/Er Split";
  }

  // Workings Toggle Button
  const workingsBtn = document.getElementById("toggleAllWorkingsBtn");
  if (workingsBtn) {
    workingsBtn.classList.toggle("btn-active", appState.globalShowWorkings);
    workingsBtn.setAttribute("aria-pressed", String(appState.globalShowWorkings));
    workingsBtn.textContent = appState.globalShowWorkings ? "Hide All Workings" : "Show All Workings";
  }

  // Bulk Drawer Basis Dropdown visibility
  const bulkBasisField = document.getElementById("bulkBasisField");
  if (bulkBasisField) {
    bulkBasisField.style.display = isForward ? "none" : "flex";
  }

  // DOB Input & Clean Hint
  const dobInput = document.getElementById("dobInput");
  if (dobInput && dobInput.value !== appState.dob) {
    dobInput.value = appState.dob;
  }

  const dobHint = document.getElementById("dobHint");
  if (dobHint) {
    dobHint.style.display = appState.dob ? "none" : "inline";
  }
}

function buildSplitPillsElement(calc) {
  if (!appState.showSplit) return null;
  const wrap = document.createElement("div");
  wrap.className = "split-pills";

  const emp = document.createElement("span");
  emp.className = "split-pill emp";
  emp.textContent = `Emp: ${currencyFmt.format(calc.employeeShare)}`;

  const er = document.createElement("span");
  er.className = "split-pill er";
  er.textContent = `Er: ${currencyFmt.format(calc.employerShare)}`;

  wrap.append(emp, er);
  return wrap;
}

function populateTotalCpfCell(cell, calc) {
  cell.textContent = "";
  const main = document.createElement("span");
  main.className = "total-cpf-main";
  main.textContent = currencyFmt.format(calc.totalCpf);
  cell.appendChild(main);

  const pills = buildSplitPillsElement(calc);
  if (pills) cell.appendChild(pills);
}

function populateRateCell(cell, calc) {
  cell.textContent = "";
  const top = document.createElement("span");
  top.className = "rate-top";
  top.textContent = calc.rateTop;

  const mid = document.createElement("span");
  mid.className = "rate-mid";
  mid.textContent = calc.rateMid;

  cell.append(top, mid);

  if (calc.rateBot) {
    const bot = document.createElement("span");
    bot.className = "rate-bot";
    bot.textContent = calc.rateBot;
    cell.appendChild(bot);
  }
}

function renderSummary() {
  const engine = getEngineForMode();
  const isForward = appState.mode === "forward";

  let totalGross = 0;
  let totalCpfAll = 0;
  let totalEmpAll = 0;
  let totalErAll = 0;

  monthsState.forEach(m => {
    const age = resolveMonthAge(m);
    const pre95 = resolveMonthPre1995(m);
    m.rows.forEach(r => {
      const c = engine.calculateRow(r, age, pre95);
      totalGross += c.grossIncome;
      totalCpfAll += c.totalCpf;
      totalEmpAll += c.employeeShare;
      totalErAll += c.employerShare;
    });
  });

  const selectedCount = monthsState.reduce(
    (acc, m) => acc + m.rows.filter(r => r.selected).length, 0
  );
  document.getElementById("fabSelectedCount").textContent = selectedCount;
  document.getElementById("drawerSelectedCount").textContent = selectedCount;

  // Single Focused Summary Card
  const bottomSummary = document.getElementById("bottomSummary");
  bottomSummary.textContent = "";

  const card = TEMPLATE_LOADER.clone("tpl-summary-card");
  if (isForward) {
    card.querySelector('[data-slot="label"]').textContent = "3-Month Average Total CPF";
    card.querySelector('[data-slot="value"]').textContent = currencyFmt.format(totalCpfAll / 3);
    card.querySelector('[data-slot="sub"]').textContent =
      `3-month total: ${currencyFmt.format(totalCpfAll)} (Emp ${currencyFmt.format(totalEmpAll)} · Er ${currencyFmt.format(totalErAll)})`;
  } else {
    card.querySelector('[data-slot="label"]').textContent = "3-Month Average Estimated Salary";
    card.querySelector('[data-slot="value"]').textContent = currencyFmt.format(totalGross / 3);
    card.querySelector('[data-slot="sub"]').textContent =
      `3-month total: ${currencyFmt.format(totalGross)}`;
  }
  bottomSummary.appendChild(card);
}

function createWorkingsRowElement(steps, mIdx, rIdx) {
  const tr = TEMPLATE_LOADER.clone("tpl-workings-row");
  tr.dataset.workingsFor = `${mIdx}_${rIdx}`;
  const list = tr.querySelector('[data-slot="stepsList"]');

  steps.forEach((stepText, idx) => {
    const rowDiv = document.createElement("div");
    rowDiv.className = "workings-step";

    const tag = document.createElement("span");
    tag.className = "step-tag";
    tag.textContent = `Step ${idx + 1}`;

    const formula = document.createElement("span");
    formula.className = "workings-formula";
    formula.textContent = stepText;

    rowDiv.append(tag, formula);
    list.appendChild(rowDiv);
  });

  return tr;
}

function buildCaseMenuOptions(menuEl, activeCaseType) {
  Object.entries(CPF_CASE_META).forEach(([key, meta]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `case-option ${activeCaseType === key ? "active" : ""}`;
    btn.dataset.action = "set-case";
    btn.dataset.value = key;

    const titleSpan = document.createElement("span");
    titleSpan.className = "case-title";
    titleSpan.textContent = meta.title;
    btn.appendChild(titleSpan);

    if (meta.sub) {
      const subSpan = document.createElement("span");
      subSpan.className = "case-sub";
      subSpan.textContent = meta.sub;
      btn.appendChild(subSpan);
    }
    menuEl.appendChild(btn);
  });
}

function buildReverseInputCellsFragment(row) {
  const frag = document.createDocumentFragment();
  const basis = row.reverseBasis || "accounts";

  if (basis === "accounts") {
    ACCOUNT_COLS.forEach(col => {
      const td = document.createElement("td");
      td.dataset.col = col;
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.className = "cell-input cell-money";
      input.dataset.field = col;
      input.value = row[col] || "";
      input.placeholder = "0.00";
      td.appendChild(input);
      frag.appendChild(td);
    });
    return frag;
  }

  const td = document.createElement("td");
  td.colSpan = 4;
  td.className = "single-basis-cell";

  const wrap = document.createElement("div");
  wrap.className = "single-basis-wrap";

  const tag = document.createElement("span");
  tag.className = "single-basis-tag";
  tag.textContent = REVERSE_BASIS_META[basis]?.short || "CPF Amount";

  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "decimal";
  input.className = "cell-input cell-money";
  input.dataset.field = "singleCpfAmount";
  input.value = row.singleCpfAmount || "";
  input.placeholder = "0.00";

  wrap.append(tag, input);
  td.appendChild(wrap);
  frag.appendChild(td);
  return frag;
}

function createRowFragment(row, mIdx, rIdx, canDelete, monthAge, pre1995Flag) {
  const isForward = appState.mode === "forward";
  const engine = getEngineForMode();
  const calc = engine.calculateRow(row, monthAge, pre1995Flag);

  const tr = TEMPLATE_LOADER.clone(isForward ? "tpl-row-forward" : "tpl-row-reverse");
  if (row.selected) tr.classList.add("selected-row");
  tr.dataset.midx = mIdx;
  tr.dataset.ridx = rIdx;

  // Shared Row Controls
  tr.querySelector('[data-slot="rowCheckbox"]').checked = Boolean(row.selected);
  tr.querySelector('[data-slot="jobSwatch"]').style.background = getJobColor(row.label);
  tr.querySelector('[data-slot="jobLabel"]').value = row.label || "";

  const caseMeta = CPF_CASE_META[row.caseType] || CPF_CASE_META.employee;
  tr.querySelector('[data-slot="caseTitle"]').textContent = caseMeta.title;
  const caseSubEl = tr.querySelector('[data-slot="caseSub"]');
  if (caseMeta.sub) {
    caseSubEl.textContent = caseMeta.sub;
  } else {
    caseSubEl.remove();
  }
  buildCaseMenuOptions(tr.querySelector('[data-slot="caseMenu"]'), row.caseType);

  const isPlatformPre1995 = CPF_HELPERS.isPlatformCase(row.caseType) && pre1995Flag;
  const optInWrap = tr.querySelector('[data-slot="optInWrap"]');
  const optInCb = tr.querySelector('[data-slot="optInCheckbox"]');
  optInCb.checked = Boolean(row.optedIn);
  optInCb.disabled = !isPlatformPre1995;
  if (!isPlatformPre1995) optInWrap.classList.add("disabled");

  // Mode-Specific Cells
  const isWorkingsOpen = appState.globalShowWorkings || row.showWorkings;
  tr.querySelector('[data-slot="workingsBtn"]').textContent = `Workings ${isWorkingsOpen ? "▴" : "▾"}`;

  if (isForward) {
    tr.querySelector('[data-slot="incomeInput"]').value = row.grossIncome || "";
    populateRateCell(tr.querySelector('[data-slot="rateCell"]'), calc);
    tr.querySelector('[data-slot="allocOa"]').textContent = currencyFmt.format(calc.oa);
    tr.querySelector('[data-slot="allocSa"]').textContent = currencyFmt.format(calc.sa);
    tr.querySelector('[data-slot="allocMa"]').textContent = currencyFmt.format(calc.ma);
    tr.querySelector('[data-slot="allocRa"]').textContent = currencyFmt.format(calc.ra);
    populateTotalCpfCell(tr.querySelector('[data-slot="totalCpfCell"]'), calc);
    tr.querySelector('[data-slot="outputValue"]').textContent = currencyFmt.format(calc.netTakeHome);
  } else {
    const basisSelect = tr.querySelector('[data-slot="basisSelect"]');
    Object.entries(REVERSE_BASIS_META).forEach(([key, meta]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = meta.label;
      opt.selected = (row.reverseBasis || "accounts") === key;
      basisSelect.appendChild(opt);
    });

    const totalCell = tr.querySelector('[data-slot="totalCpfCell"]');
    totalCell.parentNode.insertBefore(buildReverseInputCellsFragment(row), totalCell);
    populateTotalCpfCell(totalCell, calc);
    populateRateCell(tr.querySelector('[data-slot="rateCell"]'), calc);
    tr.querySelector('[data-slot="outputValue"]').textContent = currencyFmt.format(calc.grossIncome);
  }

  if (canDelete) {
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-ghost";
    delBtn.dataset.action = "delete";
    delBtn.title = "Remove row";
    delBtn.textContent = "✕";
    tr.querySelector('[data-slot="deleteCell"]').appendChild(delBtn);
  }

  const frag = document.createDocumentFragment();
  frag.appendChild(tr);
  if (isWorkingsOpen) {
    frag.appendChild(createWorkingsRowElement(calc.steps, mIdx, rIdx));
  }
  return frag;
}

function renderMonths() {
  const container = document.getElementById("monthsContainer");
  container.textContent = "";

  const isForward = appState.mode === "forward";
  const engine = getEngineForMode();
  const yearOptions = DATE_UTILS.getYearOptions();

  monthsState.forEach((monthObj, mIdx) => {
    const card = TEMPLATE_LOADER.clone("tpl-month-card");
    card.dataset.midx = mIdx;

    const resolvedAge = resolveMonthAge(monthObj);
    const pre1995Flag = resolveMonthPre1995(monthObj);

    const monthHeadlineTotal = monthObj.rows.reduce((sum, r) => {
      const c = engine.calculateRow(r, resolvedAge, pre1995Flag);
      return sum + (isForward ? c.totalCpf : c.grossIncome);
    }, 0);

    card.querySelector('[data-slot="label"]').textContent = monthObj.label;

    // 3-letter Month Dropdown (Jan..Dec)
    const monthSelect = card.querySelector('[data-slot="monthSelect"]');
    monthSelect.dataset.midx = mIdx;
    MONTH_SHORT_NAMES.forEach((mShort, idx) => {
      const opt = document.createElement("option");
      opt.value = idx + 1;
      opt.textContent = mShort;
      opt.selected = Number(monthObj.month) === idx + 1;
      monthSelect.appendChild(opt);
    });

    // Year Dropdown
    const yearSelect = card.querySelector('[data-slot="yearSelect"]');
    yearSelect.dataset.midx = mIdx;
    yearOptions.forEach(y => {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      opt.selected = Number(monthObj.year) === y;
      yearSelect.appendChild(opt);
    });

    // Understated Age Text
    card.querySelector('[data-slot="ageText"]').textContent = `Age ${resolvedAge}`;

    const totalBadge = card.querySelector('[data-slot="monthTotal"]');
    totalBadge.id = `monthTotal_${mIdx}`;
    totalBadge.textContent = `${isForward ? "Total CPF" : "Total Income"}: ${currencyFmt.format(monthHeadlineTotal)}`;

    // Table Head
    const theadSlot = card.querySelector('[data-slot="thead"]');
    const headClone = TEMPLATE_LOADER.clone(isForward ? "tpl-thead-forward" : "tpl-thead-reverse");
    const selectAllCb = headClone.querySelector('[data-slot="selectAllCheckbox"]');
    selectAllCb.dataset.midx = mIdx;
    selectAllCb.checked = monthObj.rows.every(r => r.selected);
    theadSlot.appendChild(headClone);

    // Table Body
    const tbodySlot = card.querySelector('[data-slot="tbody"]');
    monthObj.rows.forEach((row, rIdx) => {
      tbodySlot.appendChild(
        createRowFragment(row, mIdx, rIdx, monthObj.rows.length > 1, resolvedAge, pre1995Flag)
      );
    });

    card.querySelector('[data-slot="addBtn"]').dataset.midx = mIdx;
    container.appendChild(card);
  });
}

function updateRowOutputsInPlace(tr, mIdx, rIdx) {
  const isForward = appState.mode === "forward";
  const engine = getEngineForMode();
  const monthObj = monthsState[mIdx];
  const resolvedAge = resolveMonthAge(monthObj);
  const pre1995Flag = resolveMonthPre1995(monthObj);
  const row = monthObj.rows[rIdx];
  const calc = engine.calculateRow(row, resolvedAge, pre1995Flag);

  if (isForward) {
    tr.querySelector('[data-alloc="oa"]').textContent = currencyFmt.format(calc.oa);
    tr.querySelector('[data-alloc="sa"]').textContent = currencyFmt.format(calc.sa);
    tr.querySelector('[data-alloc="ma"]').textContent = currencyFmt.format(calc.ma);
    tr.querySelector('[data-alloc="ra"]').textContent = currencyFmt.format(calc.ra);
    tr.querySelector('[data-slot="outputValue"]').textContent = currencyFmt.format(calc.netTakeHome);
  } else {
    tr.querySelector('[data-slot="outputValue"]').textContent = currencyFmt.format(calc.grossIncome);
  }

  populateTotalCpfCell(tr.querySelector('[data-slot="totalCpfCell"]'), calc);
  populateRateCell(tr.querySelector('[data-slot="rateCell"]'), calc);

  const workingsTr = document.querySelector(`tr[data-workings-for="${mIdx}_${rIdx}"]`);
  if (workingsTr) {
    const freshWorkings = createWorkingsRowElement(calc.steps, mIdx, rIdx);
    workingsTr.replaceWith(freshWorkings);
  }

  const monthHeadlineTotal = monthObj.rows.reduce((sum, r) => {
    const c = engine.calculateRow(r, resolvedAge, pre1995Flag);
    return sum + (isForward ? c.totalCpf : c.grossIncome);
  }, 0);

  document.getElementById(`monthTotal_${mIdx}`).textContent =
    `${isForward ? "Total CPF" : "Total Income"}: ${currencyFmt.format(monthHeadlineTotal)}`;

  renderSummary();
}
