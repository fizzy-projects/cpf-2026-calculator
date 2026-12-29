/* =========================================================================
   SPREADSHEET MULTI-CELL SELECTION, COPY/PASTE & CPF PDF STATEMENT PARSER
   ========================================================================= */
const CLIPBOARD_HELPER = (() => {
  /**
   * Parses pasted text from:
   *  1) Multi-cell spreadsheet selection (tab- or comma-separated OA, SA, MA, RA values)
   *  2) Actual CPF Contribution History PDF transaction rows:
   *     - Handles 3-column (OA, SA, MA) or 4-column (OA, SA, MA, RA) rows
   *     - Handles 5-column (Total, OA, SA, MA, RA) rows by taking the last 4 account values
   *     - Strips employer names, dates, currency symbols ($), commas, and converts "-" to "0"
   */
  function parsePastedCpfLines(rawText) {
    return rawText
      .trim()
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        // Case A: Tab- or comma-separated cells from Excel / Google Sheets / this app
        if (line.includes("\t") || line.includes(",")) {
          const rawCells = line.split(/\t|,/).map(cell => {
            const clean = cell.replace(/[$,\s]/g, "");
            if (clean === "-" || clean === "—") return "0";
            return clean !== "" && !isNaN(Number(clean)) ? String(Number(clean)) : null;
          }).filter(v => v !== null);

          return rawCells.length > 4 ? rawCells.slice(-4) : rawCells;
        }

        // Case B: Space-separated line copied directly from a CPF PDF statement
        const withoutDates = line.replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, " ");
        const tokens = withoutDates.match(/(?:[$]?\d[\d,]*(?:\.\d+)?)|(?:(?<=\s|^)-(?=\s|$))/g) || [];
        const numbers = tokens
          .map(tok => tok.replace(/[$,\s]/g, ""))
          .map(tok => (tok === "-" ? "0" : tok))
          .filter(tok => tok !== "" && !isNaN(Number(tok)))
          .map(tok => String(Number(tok)));

        return numbers.length > 4 ? numbers.slice(-4) : numbers;
      })
      .filter(arr => arr.length > 0);
  }

  function init(monthsContainer) {
    // 1. Mouse down: start or Shift-extend multi-cell range across OA, SA, MA, RA
    monthsContainer.addEventListener("mousedown", (e) => {
      const moneyInput = e.target.closest("input.cell-money");
      if (!moneyInput || !moneyInput.closest("td[data-col]")) {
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
        e.preventDefault();
        cellSelection.endRow = rIdx;
        cellSelection.endCol = cIdx;
      } else {
        cellSelection = {
          active: true,
          isDragging: true,
          mIdx,
          startRow: rIdx,
          startCol: cIdx,
          endRow: rIdx,
          endCol: cIdx
        };
      }
      applyRangeHighlight();
    });

    // 2. Mouse drag across cells
    monthsContainer.addEventListener("mousemove", (e) => {
      if (!cellSelection.isDragging) return;
      const td = e.target.closest("td[data-col]");
      if (!td) return;
      const tr = td.closest("tr[data-midx]");
      if (!tr || Number(tr.dataset.midx) !== cellSelection.mIdx) return;

      const newRow = Number(tr.dataset.ridx);
      const newCol = ACCOUNT_COLS.indexOf(td.dataset.col);

      if (newRow !== cellSelection.startRow || newCol !== cellSelection.startCol) {
        if (document.activeElement?.classList.contains("cell-money")) {
          window.getSelection()?.removeAllRanges();
        }
      }

      cellSelection.endRow = newRow;
      cellSelection.endCol = newCol;
      applyRangeHighlight();
    });

    window.addEventListener("mouseup", () => {
      cellSelection.isDragging = false;
    });

    // 3. Copy selected range as tab-separated values (for Excel, Google Sheets, or other rows)
    document.addEventListener("copy", (e) => {
      const range = getNormalizedRange();
      if (!range) return;

      const isMultiCell = range.rMin !== range.rMax || range.cMin !== range.cMax;
      const activeEl = document.activeElement;

      if (!isMultiCell && activeEl?.classList.contains("cell-money")) {
        const selLen = (activeEl.selectionEnd ?? 0) - (activeEl.selectionStart ?? 0);
        if (selLen > 0 && selLen < activeEl.value.length) return;
      }

      e.preventDefault();
      const lines = [];
      for (let r = range.rMin; r <= range.rMax; r++) {
        const rowData = monthsState[range.mIdx].rows[r];
        if (!rowData) continue;
        const vals = [];
        for (let c = range.cMin; c <= range.cMax; c++) {
          vals.push(rowData[ACCOUNT_COLS[c]] !== "" ? rowData[ACCOUNT_COLS[c]] : "0");
        }
        lines.push(vals.join("\t"));
      }
      e.clipboardData.setData("text/plain", lines.join("\n"));
    });

    // 4. Smart Paste (Spreadsheet multi-cell/multi-row OR CPF PDF OA/SA/MA/RA row)
    monthsContainer.addEventListener("paste", (e) => {
      const startColIdx = ACCOUNT_COLS.indexOf(e.target.dataset?.field);
      if (startColIdx === -1) return;

      const rawText = (e.clipboardData || window.clipboardData).getData("text");
      if (!rawText) return;

      const parsedRows = parsePastedCpfLines(rawText);
      if (parsedRows.length === 0) return;

      const range = getNormalizedRange();
      const hasMultiSelection = range && (range.rMin !== range.rMax || range.cMin !== range.cMax);
      if (!hasMultiSelection && parsedRows.length === 1 && parsedRows[0].length <= 1) return;

      e.preventDefault();
      const tr = e.target.closest("tr[data-midx]");
      const mIdx = Number(tr.dataset.midx);
      const rIdx = Number(tr.dataset.ridx);

      if (hasMultiSelection && parsedRows.length === 1 && parsedRows[0].length === 1) {
        const fillVal = parsedRows[0][0];
        for (let r = range.rMin; r <= range.rMax; r++) {
          for (let c = range.cMin; c <= range.cMax; c++) {
            if (monthsState[range.mIdx].rows[r]) {
              monthsState[range.mIdx].rows[r][ACCOUNT_COLS[c]] = fillVal;
            }
          }
        }
        renderApp();
        return;
      }

      parsedRows.forEach((cells, lineOffset) => {
        const targetRowIdx = rIdx + lineOffset;
        while (monthsState[mIdx].rows.length <= targetRowIdx) {
          monthsState[mIdx].rows.push(createRow({
            label: nextAutoLabel(monthsState[mIdx].rows),
            caseType: "employee",
            optedIn: true
          }));
        }

        cells.forEach((val, colOffset) => {
          const colName = ACCOUNT_COLS[startColIdx + colOffset];
          if (colName && val !== null) {
            monthsState[mIdx].rows[targetRowIdx][colName] = val;
          }
        });
      });

      renderApp();
    });
  }

  return { init };
})();
