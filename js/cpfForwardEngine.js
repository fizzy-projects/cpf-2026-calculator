/* =========================================================================
   2026 FORWARD CALCULATION ENGINE (MONTHLY INCOME -> CPF & OA/SA/MA/RA)
   ========================================================================= */
const CPF_2026_FORWARD_ENGINE = (() => {
  const { getTier, parseAmount, fmtPct, computeSharesFromWage } = CPF_HELPERS;

  function allocateToAccounts(totalCpf, age, isCohortB = false) {
    if (totalCpf <= 0) return { oa: 0, sa: 0, ma: 0, ra: 0 };
    if (isCohortB) {
      return { oa: 0, sa: 0, ma: totalCpf, ra: 0 };
    }
    const ratios = getTier(ACCOUNT_ALLOCATION_2026, age);
    const ma = Math.round(totalCpf * ratios.ma * 100) / 100;
    const sa = Math.round(totalCpf * ratios.sa * 100) / 100;
    const ra = Math.round(totalCpf * ratios.ra * 100) / 100;
    const oa = Math.max(0, Math.round((totalCpf - ma - sa - ra) * 100) / 100);
    return { oa, sa, ma, ra };
  }

  function calculateRow(row, resolvedAge, pre1995Flag) {
    const grossIncome = parseAmount(row.grossIncome);
    const age = Number(resolvedAge) || 30;
    const salariedTable = SALARIED_TABLES_2026[row.caseType];
    const feda = CPF_CASE_META[row.caseType]?.feda ?? 0;

    // 1. Salaried Employee
    if (salariedTable) {
      const band = getTier(salariedTable, age);
      if (grossIncome === 0) {
        return {
          grossIncome: 0,
          totalCpf: 0,
          employeeShare: 0,
          employerShare: 0,
          netTakeHome: 0,
          oa: 0, sa: 0, ma: 0, ra: 0,
          rateTop: `${fmtPct(band.total)} (>$750)`,
          rateMid: `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`,
          rateBot: "",
          steps: ["Enter monthly gross income to compute 2026 CPF contributions & account splits."]
        };
      }

      const cappedWage = Math.min(CPF_OW_CEILING_2026, grossIncome);
      const { totalCpf, employeeShare, employerShare } = computeSharesFromWage(cappedWage, band, false, 0);
      const alloc = allocateToAccounts(totalCpf, age, false);
      const netTakeHome = Math.max(0, grossIncome - employeeShare);
      const ratios = getTier(ACCOUNT_ALLOCATION_2026, age);

      let rateTop = `${fmtPct(band.total)} total`;
      let rateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;
      if (cappedWage <= 50) {
        rateTop = "0% (≤$50 exempt)";
        rateMid = "0% Employer + 0% Employee";
      } else if (cappedWage <= 500) {
        rateTop = `${fmtPct(band.employer)} total (≤$500)`;
        rateMid = `${fmtPct(band.employer)} Employer + 0% Employee`;
      } else if (cappedWage < 750) {
        rateTop = "Phased-in ($500–$750)";
      }

      const retLabel = age > 55
        ? `RA (${(ratios.ra * 100).toFixed(2)}%) $${alloc.ra.toFixed(2)}`
        : `SA (${(ratios.sa * 100).toFixed(2)}%) $${alloc.sa.toFixed(2)}`;

      const steps = [
        `CPF-Eligible Wage = $${cappedWage.toFixed(2)}${grossIncome > CPF_OW_CEILING_2026 ? " (capped at $8,000 OW ceiling)" : ""}`,
        `Total CPF = $${totalCpf.toFixed(2)} | Employee Deducted = $${employeeShare.toFixed(2)} (Take-home $${netTakeHome.toFixed(2)}) | Employer Paid = $${employerShare.toFixed(2)}`,
        `Age ${age} Allocation: OA (${(ratios.oa * 100).toFixed(2)}%) $${alloc.oa.toFixed(2)}, ${retLabel}, MA (${(ratios.ma * 100).toFixed(2)}%) $${alloc.ma.toFixed(2)}`
      ];

      return {
        grossIncome,
        totalCpf,
        employeeShare,
        employerShare,
        netTakeHome,
        ...alloc,
        rateTop,
        rateMid,
        rateBot: "",
        steps
      };
    }

    // 2. Platform Worker Cohort B (Born < 1995, Not Opted In -> MA Only)
    if (pre1995Flag && !row.optedIn) {
      const band = getTier(PLATFORM_COHORT_B_MA_2026, age);
      const rateTop = `${fmtPct(band.maRate)} total`;
      const rateMid = `0% Operator + ${fmtPct(band.maRate)} Worker (MA)`;
      const rateBot = `${fmtPct(feda)} FEDA`;

      if (grossIncome === 0) {
        return {
          grossIncome: 0, totalCpf: 0, employeeShare: 0, employerShare: 0, netTakeHome: 0,
          oa: 0, sa: 0, ma: 0, ra: 0,
          rateTop, rateMid, rateBot,
          steps: ["Enter monthly gross platform earnings to compute Cohort B MediSave contribution."]
        };
      }

      const netEarnings = grossIncome * (1 - feda);
      const cappedNet = Math.min(CPF_OW_CEILING_2026, netEarnings);
      const totalCpf = cappedNet <= 50 ? 0 : Math.round(cappedNet * band.maRate);
      const alloc = allocateToAccounts(totalCpf, age, true);

      return {
        grossIncome,
        totalCpf,
        employeeShare: totalCpf,
        employerShare: 0,
        netTakeHome: Math.max(0, grossIncome - totalCpf),
        ...alloc,
        rateTop,
        rateMid,
        rateBot,
        steps: [
          `Deduct ${fmtPct(feda)} FEDA expense allowance: $${grossIncome.toFixed(2)} × ${(1 - feda).toFixed(2)} = $${netEarnings.toFixed(2)} Net Earnings`,
          `Cohort B MediSave (${fmtPct(band.maRate)} MA-only) = $${totalCpf.toFixed(2)} (0% Operator share)`
        ]
      };
    }

    // 3. Platform Worker Cohort A (Born >= 1995 OR Pre-1995 Opted In)
    const band = getTier(PLATFORM_COHORT_A_2026, age);
    const rateBot = `${fmtPct(feda)} FEDA`;

    if (grossIncome === 0) {
      return {
        grossIncome: 0, totalCpf: 0, employeeShare: 0, employerShare: 0, netTakeHome: 0,
        oa: 0, sa: 0, ma: 0, ra: 0,
        rateTop: `${fmtPct(band.total)} (>$750 net)`,
        rateMid: `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`,
        rateBot,
        steps: ["Enter monthly gross platform earnings to compute Cohort A CPF contributions."]
      };
    }

    const netEarnings = grossIncome * (1 - feda);
    const { totalCpf, employeeShare, employerShare } = computeSharesFromWage(grossIncome, band, true, feda);
    const alloc = allocateToAccounts(totalCpf, age, false);
    const ratios = getTier(ACCOUNT_ALLOCATION_2026, age);
    const retLabel = age > 55
      ? `RA (${(ratios.ra * 100).toFixed(2)}%) $${alloc.ra.toFixed(2)}`
      : `SA (${(ratios.sa * 100).toFixed(2)}%) $${alloc.sa.toFixed(2)}`;

    return {
      grossIncome,
      totalCpf,
      employeeShare,
      employerShare,
      netTakeHome: Math.max(0, grossIncome - employeeShare),
      ...alloc,
      rateTop: `${fmtPct(band.total)} total`,
      rateMid: `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`,
      rateBot,
      steps: [
        `Deduct ${fmtPct(feda)} FEDA expense allowance: $${grossIncome.toFixed(2)} × ${(1 - feda).toFixed(2)} = $${netEarnings.toFixed(2)} Net Earnings`,
        `Cohort A Total CPF (${fmtPct(band.total)}) = $${totalCpf.toFixed(2)} | Worker = $${employeeShare.toFixed(2)} | Operator = $${employerShare.toFixed(2)}`,
        `Age ${age} Allocation: OA (${(ratios.oa * 100).toFixed(2)}%) $${alloc.oa.toFixed(2)}, ${retLabel}, MA (${(ratios.ma * 100).toFixed(2)}%) $${alloc.ma.toFixed(2)}`
      ]
    };
  }

  return { calculateRow };
})();
