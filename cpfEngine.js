/* =========================================================================
   2026 CPF RULES, CONSTANTS & REVERSE CALCULATION ENGINE
   ========================================================================= */
const CPF_CASE_META = {
  employee:      { title: "Normal",         sub: "",           feda: 0    },
  pr_yr1:        { title: "PR (1st Yr)",    sub: "Graduated",  feda: 0    },
  pr_yr2:        { title: "PR (2nd Yr)",    sub: "Graduated",  feda: 0    },
  platform_car:  { title: "Platform: Car",  sub: "(60% FEDA)", feda: 0.60 },
  platform_moto: { title: "Platform: Moto", sub: "(35% FEDA)", feda: 0.35 },
  platform_bike: { title: "Platform: Bike", sub: "(20% FEDA)", feda: 0.20 }
};

const CPF_2026_ENGINE = (() => {
  const EMPLOYEE_RATES = [
    { maxAge: 55,  employer: 0.17,  employee: 0.20,  total: 0.37,  phaseK: 0.60  },
    { maxAge: 60,  employer: 0.16,  employee: 0.18,  total: 0.34,  phaseK: 0.54  },
    { maxAge: 65,  employer: 0.125, employee: 0.125, total: 0.25,  phaseK: 0.375 },
    { maxAge: 70,  employer: 0.09,  employee: 0.075, total: 0.165, phaseK: 0.225 },
    { maxAge: 999, employer: 0.075, employee: 0.05,  total: 0.125, phaseK: 0.15  }
  ];

  const PR_YR1_RATES = [
    { maxAge: 55,  employer: 0.04,  employee: 0.05, total: 0.09,  phaseK: 0.15 },
    { maxAge: 60,  employer: 0.04,  employee: 0.05, total: 0.09,  phaseK: 0.15 },
    { maxAge: 65,  employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 },
    { maxAge: 70,  employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 },
    { maxAge: 999, employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 }
  ];

  const PR_YR2_RATES = [
    { maxAge: 55,  employer: 0.09,  employee: 0.15,  total: 0.24,  phaseK: 0.45  },
    { maxAge: 60,  employer: 0.09,  employee: 0.125, total: 0.215, phaseK: 0.375 },
    { maxAge: 65,  employer: 0.075, employee: 0.075, total: 0.15,  phaseK: 0.225 },
    { maxAge: 70,  employer: 0.065, employee: 0.05,  total: 0.115, phaseK: 0.15  },
    { maxAge: 999, employer: 0.05,  employee: 0.05,  total: 0.10,  phaseK: 0.15  }
  ];

  const PLATFORM_COHORT_A = [
    { maxAge: 35,  operator: 0.07, worker: 0.13,  total: 0.20  },
    { maxAge: 45,  operator: 0.07, worker: 0.14,  total: 0.21  },
    { maxAge: 50,  operator: 0.07, worker: 0.15,  total: 0.22  },
    { maxAge: 55,  operator: 0.07, worker: 0.155, total: 0.225 },
    { maxAge: 60,  operator: 0.07, worker: 0.155, total: 0.225 },
    { maxAge: 65,  operator: 0.07, worker: 0.125, total: 0.195 },
    { maxAge: 70,  operator: 0.07, worker: 0.095, total: 0.165 },
    { maxAge: 999, operator: 0.07, worker: 0.055, total: 0.125 }
  ];

  const PLATFORM_COHORT_B_MA = [
    { maxAge: 35,  maRate: 0.08  },
    { maxAge: 45,  maRate: 0.09  },
    { maxAge: 50,  maRate: 0.10  },
    { maxAge: 999, maRate: 0.105 }
  ];

  const SALARIED_TABLES = {
    employee: EMPLOYEE_RATES,
    pr_yr1:   PR_YR1_RATES,
    pr_yr2:   PR_YR2_RATES
  };

  function getTier(table, age) {
    const cleanAge = Math.max(16, Number(age) || 30);
    return table.find(row => cleanAge <= row.maxAge) || table[table.length - 1];
  }

  function parseAmount(val) {
    const num = parseFloat(String(val ?? "").replace(/[$,\s]/g, ""));
    return Number.isFinite(num) && num > 0 ? num : 0;
  }

  function fmtPct(decimal) {
    const pct = decimal * 100;
    return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  }

  function calculateRow(row) {
    const oa = parseAmount(row.oa);
    const sa = parseAmount(row.sa);
    const ma = parseAmount(row.ma);
    const ra = parseAmount(row.ra);
    const totalCpf = oa + sa + ma + ra;

    const age = Number(row.age) || 30;
    const isBornBefore1995 = age >= 32;
    const salariedTable = SALARIED_TABLES[row.caseType];
    const feda = CPF_CASE_META[row.caseType]?.feda ?? 0;

    const sumStep = `OA $${oa.toFixed(2)} + SA $${sa.toFixed(2)} + MA $${ma.toFixed(2)} + RA $${ra.toFixed(2)} = $${totalCpf.toFixed(2)}`;

    // 1. Salaried Employee Cases (Normal SC/3rd+ Yr PR, 1st Yr PR, 2nd Yr PR)
    if (salariedTable) {
      const band = getTier(salariedTable, age);

      if (totalCpf === 0) {
        return {
          totalCpf: 0,
          grossIncome: 0,
          rateTop: `${fmtPct(band.total)} (>$750)`,
          rateMid: `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`,
          rateBot: "",
          steps: ["Enter OA, SA, MA, or RA amounts to view step-by-step workings."]
        };
      }

      const maxEmpOnlyCpf = 500 * band.employer;
      const maxStandardThresholdCpf = 750 * band.total;
      let wage = 0;
      let rateTop = "";
      let rateMid = "";
      let step2 = "";

      if (totalCpf <= maxEmpOnlyCpf + 0.5) {
        wage = totalCpf / band.employer;
        rateTop = `${fmtPct(band.employer)} total (≤$500)`;
        rateMid = `${fmtPct(band.employer)} Employer + 0% Employee`;
        step2 = `≤$500 Employer-only tier: $${totalCpf.toFixed(2)} ÷ ${fmtPct(band.employer)} = $${wage.toFixed(2)}`;
      } else if (totalCpf < maxStandardThresholdCpf - 0.5) {
        wage = (totalCpf + 500 * band.phaseK) / (band.employer + band.phaseK);
        const effTotalPct = ((totalCpf / wage) * 100).toFixed(1);
        const effEmpPct = (((totalCpf - wage * band.employer) / wage) * 100).toFixed(1);
        rateTop = `${effTotalPct}% phased-in`;
        rateMid = `${fmtPct(band.employer)} Employer + ${effEmpPct}% Employee`;
        step2 = `$500–$750 Phased-in tier: ($${totalCpf.toFixed(2)} + 500×${band.phaseK}) ÷ (${band.employer} + ${band.phaseK}) = $${wage.toFixed(2)}`;
      } else {
        wage = totalCpf / band.total;
        rateTop = `${fmtPct(band.total)} total`;
        rateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;
        step2 = `Standard tier: $${totalCpf.toFixed(2)} ÷ ${fmtPct(band.total)} = $${wage.toFixed(2)}`;
      }

      const cappedWage = Math.min(8000, wage);
      const steps = [sumStep, step2];
      if (wage > 8000) steps.push("OW Ceiling applied: Capped at $8,000.00");

      return { totalCpf, grossIncome: cappedWage, rateTop, rateMid, rateBot: "", steps };
    }

    // 2. Platform Worker Cohort B (Born < 1995 and NOT opted in -> MA only)
    if (isBornBefore1995 && !row.optedIn) {
      const band = getTier(PLATFORM_COHORT_B_MA, age);
      const rateTop = `${fmtPct(band.maRate)} total`;
      const rateMid = `0% Operator + ${fmtPct(band.maRate)} Worker (MA)`;
      const rateBot = `${fmtPct(feda)} FEDA`;

      if (totalCpf === 0) {
        return {
          totalCpf: 0,
          grossIncome: 0,
          rateTop,
          rateMid,
          rateBot,
          steps: ["Enter MA contribution to calculate Cohort B platform earnings."]
        };
      }

      const netEarnings = ma / band.maRate;
      const keepRatio = 1 - feda;
      const grossEarnings = netEarnings / keepRatio;

      return {
        totalCpf,
        grossIncome: grossEarnings,
        rateTop,
        rateMid,
        rateBot,
        steps: [
          `MA Contribution = $${ma.toFixed(2)}`,
          `Net Earnings = $${ma.toFixed(2)} ÷ ${fmtPct(band.maRate)} = $${netEarnings.toFixed(2)}`,
          `Gross Earnings (${fmtPct(feda)} FEDA) = $${netEarnings.toFixed(2)} ÷ ${keepRatio.toFixed(2)} = $${grossEarnings.toFixed(2)}`
        ]
      };
    }

    // 3. Platform Worker Cohort A (Born >= 1995 OR Pre-1995 Opted In)
    const band = getTier(PLATFORM_COHORT_A, age);
    const rateBot = `${fmtPct(feda)} FEDA`;

    if (totalCpf === 0) {
      return {
        totalCpf: 0,
        grossIncome: 0,
        rateTop: `${fmtPct(band.total)} (>$750 net)`,
        rateMid: `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`,
        rateBot,
        steps: ["Enter OA, SA, MA, or RA amounts to view step-by-step workings."]
      };
    }

    const maxOpOnlyCpf = 500 * band.operator;
    const maxStdCpf = 750 * band.total;
    let netEarnings = 0;
    let rateTop = "";
    let rateMid = "";
    let step2 = "";

    if (totalCpf <= maxOpOnlyCpf + 0.5) {
      netEarnings = totalCpf / band.operator;
      rateTop = `7% total (≤$500 net)`;
      rateMid = `7% Operator + 0% Worker`;
      step2 = `≤$500 Operator-only tier: $${totalCpf.toFixed(2)} ÷ 7% = $${netEarnings.toFixed(2)} Net`;
    } else if (totalCpf < maxStdCpf - 0.5) {
      const kPw = 3 * band.worker;
      netEarnings = (totalCpf + 500 * kPw) / (band.operator + kPw);
      const effTotalPct = ((totalCpf / netEarnings) * 100).toFixed(1);
      const effWkrPct = (((totalCpf - netEarnings * band.operator) / netEarnings) * 100).toFixed(1);
      rateTop = `${effTotalPct}% phased-in`;
      rateMid = `7% Operator + ${effWkrPct}% Worker`;
      step2 = `$500–$750 Phased-in tier: ($${totalCpf.toFixed(2)} + 500×${kPw.toFixed(3)}) ÷ (0.07 + ${kPw.toFixed(3)}) = $${netEarnings.toFixed(2)} Net`;
    } else {
      netEarnings = totalCpf / band.total;
      rateTop = `${fmtPct(band.total)} total`;
      rateMid = `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`;
      step2 = `Net Earnings = $${totalCpf.toFixed(2)} ÷ ${fmtPct(band.total)} = $${netEarnings.toFixed(2)}`;
    }

    const keepRatio = 1 - feda;
    const grossEarnings = netEarnings / keepRatio;

    return {
      totalCpf,
      grossIncome: grossEarnings,
      rateTop,
      rateMid,
      rateBot,
      steps: [
        sumStep,
        step2,
        `Gross Earnings (${fmtPct(feda)} FEDA) = $${netEarnings.toFixed(2)} ÷ ${keepRatio.toFixed(2)} = $${grossEarnings.toFixed(2)}`
      ]
    };
  }

  return { calculateRow };
})();
