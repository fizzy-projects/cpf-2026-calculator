/* =========================================================================
   DOM RENDERING & IN-PLACE CELL UPDATES
   ========================================================================= */
const currencyFmt = new Intl.NumberFormat("en-SG", {
  style: "currency",
  currency: "SGD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isPlatformCase(caseType) {
  return String(caseType).startsWith("platform_");
}

function renderApp() {
  renderMonths();
  renderSummary();
  applyRangeHighlight();
}

function renderSummary() {
  const monthTotals = monthsState.map(m =>
    m.rows.reduce((sum, r) => sum + CPF_2026_ENGINE.calculateRow(r).grossIncome, 0)
  );
  const totalThreeMonths = monthTotals.reduce((a, b) => a + b, 0);
  const averageMonthly = totalThreeMonths / 3;

  const selectedCount = monthsState.reduce(
    (acc, m) => acc + m.rows.filter(r => r.selected).length, 0
  );
  document.getElementById("fabSelectedCount").textContent = selectedCount;
  document.getElementById("drawerSelectedCount").textContent = selectedCount;

  document.getElementById("bottomSummary").innerHTML = `
    <div class="avg-card">
      <div class="avg-card-label">3-Month Average Salary</div>
      <div class="avg-card-value">${currencyFmt.format(averageMonthly)}</div>
      <div class="avg-card-sub">3-month total: ${currencyFmt.format(totalThreeMonths)}</div>
    </div>
  `;
}

function renderWorkingsHtml(steps) {
  return `
    <div class="workings-box">
      ${steps.map((step, i) => `
        <div class="workings-step">
          <span class="step-tag">Step ${i + 1}</span>
          <span class="workings-formula">${escapeHtml(step)}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderRowHtml(row, mIdx, rIdx, canDelete) {
  const calc = CPF_2026_ENGINE.calculateRow(row);
  const color = getJobColor(row.label);
  const caseMeta = CPF_CASE_META[row.caseType] || CPF_CASE_META.employee;
  const isPlatformPre1995 = isPlatformCase(row.caseType) && Number(row.age) >= 32;
  const isWorkingsOpen = globalShowWorkings || row.showWorkings;

  const caseOptionsHtml = Object.entries(CPF_CASE_META).map(([key, meta]) => `
    <button type="button" class="case-option ${row.caseType === key ? "active" : ""}" data-action="set-case" data-value="${key}">
      <span class="case-title">${meta.title}</span>
      ${meta.sub ? `<span class="case-sub">${meta.sub}</span>` : ""}
    </button>
  `).join("");

  return `
    <tr class="${row.selected ? "selected-row" : ""}" data-midx="${mIdx}" data-ridx="${rIdx}">
      <td class="center check-cell">
        <label class="check-label" aria-label="Select row">
          <input type="checkbox" class="row-checkbox" data-action="select" ${row.selected ? "checked" : ""} />
        </label>
      </td>
      <td>
        <div class="job-tag-cell">
          <span class="job-swatch" style="background:${color}"></span>
          <textarea rows="2" class="job-label-input" data-field="label" placeholder="Job">${escapeHtml(row.label)}</textarea>
        </div>
      </td>
      <td class="case-cell">
        <button type="button" class="case-trigger" data-action="toggle-case-menu" aria-haspopup="listbox">
          <span class="case-title">${caseMeta.title}</span>
          ${caseMeta.sub ? `<span class="case-sub">${caseMeta.sub}</span>` : ""}
        </button>
        <div class="case-menu" role="listbox">${caseOptionsHtml}</div>
      </td>
      <td style="width: 54px;">
        <input type="text" inputmode="numeric" class="cell-input cell-age" data-field="age" value="${escapeHtml(row.age)}" />
      </td>
      <td class="optin-cell">
        <label class="optin-wrap ${isPlatformPre1995 ? "" : "disabled"}" title="Applies to platform workers aged 32+ (born before 1995)">
          <input type="checkbox" data-field="optedIn" ${row.optedIn ? "checked" : ""} ${isPlatformPre1995 ? "" : "disabled"} />
          Opt-in
        </label>
      </td>
      <td data-col="oa"><input type="text" inputmode="decimal" class="cell-input cell-money" data-field="oa" value="${escapeHtml(row.oa)}" placeholder="0.00" /></td>
      <td data-col="sa"><input type="text" inputmode="decimal" class="cell-input cell-money" data-field="sa" value="${escapeHtml(row.sa)}" placeholder="0.00" /></td>
      <td data-col="ma"><input type="text" inputmode="decimal" class="cell-input cell-money" data-field="ma" value="${escapeHtml(row.ma)}" placeholder="0.00" /></td>
      <td data-col="ra"><input type="text" inputmode="decimal" class="cell-input cell-money" data-field="ra" value="${escapeHtml(row.ra)}" placeholder="0.00" /></td>
      <td class="num total-cpf-cell">${currencyFmt.format(calc.totalCpf)}</td>
      <td class="rate-cell">
        <span class="rate-top">${calc.rateTop}</span>
        <span class="rate-mid">${calc.rateMid}</span>
        ${calc.rateBot ? `<span class="rate-bot">${calc.rateBot}</span>` : ""}
      </td>
      <td class="num output-cell">
        <span class="output-gross">${currencyFmt.format(calc.grossIncome)}</span>
        <button type="button" class="workings-toggle" data-action="toggle-workings">
          Workings ${isWorkingsOpen ? "▴" : "▾"}
        </button>
      </td>
      <td class="center" style="width: 36px;">
        ${canDelete ? `<button type="button" class="btn-ghost" data-action="delete" title="Remove row">✕</button>` : ""}
      </td>
    </tr>
    ${isWorkingsOpen ? `
      <tr class="workings-row" data-workings-for="${mIdx}_${rIdx}">
        <td colspan="13">${renderWorkingsHtml(calc.steps)}</td>
      </tr>
    ` : ""}
  `;
}

function renderMonths() {
  const container = document.getElementById("monthsContainer");
  container.innerHTML = monthsState.map((month, mIdx) => {
    const monthGross = month.rows.reduce(
      (sum, r) => sum + CPF_2026_ENGINE.calculateRow(r).grossIncome, 0
    );
    const rowsHtml = month.rows
      .map((row, rIdx) => renderRowHtml(row, mIdx, rIdx, month.rows.length > 1))
      .join("");

    return `
      <section class="month-card" data-midx="${mIdx}">
        <div class="month-header">
          <div class="month-title-group">
            <span class="month-title">${month.name}</span>
            <span class="month-total-badge" id="monthTotal_${mIdx}">
              Total: ${currencyFmt.format(monthGross)}
            </span>
          </div>
        </div>
        <div class="table-wrap">
          <table class="sheet">
            <thead>
              <tr>
                <th class="center check-cell">
                  <label class="check-label" style="height: 24px;" title="Select all in ${month.name}">
                    <input type="checkbox" class="row-checkbox" data-action="select-month" data-midx="${mIdx}"
                      ${month.rows.every(r => r.selected) ? "checked" : ""} />
                  </label>
                </th>
                <th>Job</th>
                <th>CPF Case</th>
                <th class="center">Age</th>
                <th>Pre-1995</th>
                <th class="account-col">OA</th>
                <th class="account-col">SA</th>
                <th class="account-col">MA</th>
                <th class="account-col">RA</th>
                <th class="num">Total CPF</th>
                <th>2026 Rates</th>
                <th class="num">Gross Income</th>
                <th style="width:36px;"></th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="month-footer">
          <button type="button" class="btn-add-row" data-action="add-row" data-midx="${mIdx}">
            + Add Job
          </button>
        </div>
      </section>
    `;
  }).join("");
}

function updateRowOutputsInPlace(tr, mIdx, rIdx) {
  const row = monthsState[mIdx].rows[rIdx];
  const calc = CPF_2026_ENGINE.calculateRow(row);
  tr.querySelector(".total-cpf-cell").textContent = currencyFmt.format(calc.totalCpf);

  tr.querySelector(".rate-cell").innerHTML = `
    <span class="rate-top">${calc.rateTop}</span>
    <span class="rate-mid">${calc.rateMid}</span>
    ${calc.rateBot ? `<span class="rate-bot">${calc.rateBot}</span>` : ""}
  `;

  tr.querySelector(".output-gross").textContent = currencyFmt.format(calc.grossIncome);

  const workingsTr = document.querySelector(`tr[data-workings-for="${mIdx}_${rIdx}"]`);
  if (workingsTr) {
    workingsTr.querySelector("td").innerHTML = renderWorkingsHtml(calc.steps);
  }

  const monthGross = monthsState[mIdx].rows.reduce(
    (sum, r) => sum + CPF_2026_ENGINE.calculateRow(r).grossIncome, 0
  );
  document.getElementById(`monthTotal_${mIdx}`).textContent =
    `Total: ${currencyFmt.format(monthGross)}`;
  renderSummary();
}
