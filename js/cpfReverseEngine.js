/* =========================================================================
   2026 REVERSE CALCULATION ENGINE (CPF -> MONTHLY JOB INCOME)
   Supports 4 input bases per row:
     1) accounts (OA + SA + MA + RA)
     2) total    (Total CPF Contribution)
     3) employee (Employee / Platform Worker Share)
     4) employer (Employer / Platform Operator Share)
   ========================================================================= */
const CPF_2026_REVERSE_ENGINE = (() => {
  const { getTier, parseAmount, fmtPct, computeSharesFromWage } = CPF_HELPERS;

  function calculateRow(row, resolvedAge, pre1995Flag) {
    const basis = row.reverseBasis || "accounts";
    const age = Number(resolvedAge) || 30;
    const salariedTable = SALARIED_TABLES_2026[row.caseType];
    const feda = CPF_CASE_META[row.caseType]?.feda ?? 0;

    const oa = parseAmount(row.oa);
    const sa = parseAmount(row.sa);
    const ma = parseAmount(row.ma);
    const ra = parseAmount(row.ra);
    const singleAmt = parseAmount(row.singleCpfAmount);

    let inputAmount = 0;
    let step1Text = "";

    if (basis === "accounts") {
      inputAmount = oa + sa + ma + ra;
      step1Text = `Sum statement accounts: OA $${oa.toFixed(2)} + SA $${sa.toFixed(2)} + MA $${ma.toFixed(2)} + RA $${ra.toFixed(2)} = $${inputAmount.toFixed(2)} Total CPF`;
    } else if (basis === "total") {
      inputAmount = singleAmt;
      step1Text = `Input Total CPF Contribution = $${inputAmount.toFixed(2)}`;
    } else if (basis === "employee") {
      inputAmount = singleAmt;
      step1Text = `Input Employee / Worker Share = $${inputAmount.toFixed(2)}`;
    } else if (basis === "employer") {
      inputAmount = singleAmt;
      step1Text = `Input Employer / Operator Share = $${inputAmount.toFixed(2)}`;
    }

    // -----------------------------------------------------------------------
    // CASE 1: SALARIED EMPLOYEE (Normal SC/3rd+ Yr PR, 1st Yr PR, 2nd Yr PR)
    // -----------------------------------------------------------------------
    if (salariedTable) {
      const band = getTier(salariedTable, age);
      const defaultRateTop = `${fmtPct(band.total)} (>$750)`;
      const defaultRateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;

      if (inputAmount === 0) {
        return {
          totalCpf: 0,
          employeeShare: 0,
          employerShare: 0,
          grossIncome: 0,
          rateTop: defaultRateTop,
          rateMid: defaultRateMid,
          rateBot: "",
          steps: ["Enter CPF figures above to see step-by-step income estimation."]
        };
      }

      let wage = 0;
      let rateTop = "";
      let rateMid = "";
      let step2 = "";

      if (basis === "accounts" || basis === "total") {
        const maxEmpOnlyCpf = 500 * band.employer;
        const maxStandardThresholdCpf = 750 * band.total;

        if (inputAmount <= maxEmpOnlyCpf + 0.5) {
          wage = inputAmount / band.employer;
          rateTop = `${fmtPct(band.employer)} total (≤$500)`;
          rateMid = `${fmtPct(band.employer)} Employer + 0% Employee`;
          step2 = `≤$500 Employer-only tier (0% employee deduction): $${inputAmount.toFixed(2)} ÷ ${fmtPct(band.employer)} = $${wage.toFixed(2)}`;
        } else if (inputAmount < maxStandardThresholdCpf - 0.5) {
          wage = (inputAmount + 500 * band.phaseK) / (band.employer + band.phaseK);
          const effTotalPct = ((inputAmount / wage) * 100).toFixed(1);
          const effEmpPct = (((inputAmount - wage * band.employer) / wage) * 100).toFixed(1);
          rateTop = `${effTotalPct}% phased-in`;
          rateMid = `${fmtPct(band.employer)} Employer + ${effEmpPct}% Employee`;
          step2 = `$500–$750 Phased-in transition bridge (k = ${band.phaseK}): ($${inputAmount.toFixed(2)} + 500×${band.phaseK}) ÷ (${band.employer} + ${band.phaseK}) = $${wage.toFixed(2)}`;
        } else {
          wage = inputAmount / band.total;
          rateTop = `${fmtPct(band.total)} total`;
          rateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;
          step2 = `Standard >$750 tier (${fmtPct(band.total)} combined rate): $${inputAmount.toFixed(2)} ÷ ${fmtPct(band.total)} = $${wage.toFixed(2)}`;
        }
      } else if (basis === "employee") {
        const maxPhasedEmployee = 750 * band.employee;
        if (inputAmount < maxPhasedEmployee - 0.5) {
          wage = 500 + (inputAmount / band.phaseK);
          const effEmpPct = ((inputAmount / wage) * 100).toFixed(1);
          rateTop = `${fmtPct(band.employer)} Er + ${effEmpPct}% Emp`;
          rateMid = `$500–$750 Phased-in employee tier`;
          step2 = `$500–$750 Phased-in employee tier: $500 + ($${inputAmount.toFixed(2)} ÷ ${band.phaseK}) = $${wage.toFixed(2)}`;
        } else {
          wage = inputAmount / band.employee;
          rateTop = `${fmtPct(band.total)} total`;
          rateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;
          step2 = `Divide employee share by ${fmtPct(band.employee)} employee rate: $${inputAmount.toFixed(2)} ÷ ${band.employee} = $${wage.toFixed(2)}`;
        }
      } else if (basis === "employer") {
        wage = inputAmount / band.employer;
        rateTop = `${fmtPct(band.total)} total`;
        rateMid = `${fmtPct(band.employer)} Employer + ${fmtPct(band.employee)} Employee`;
        step2 = `Divide employer share by ${fmtPct(band.employer)} employer rate: $${inputAmount.toFixed(2)} ÷ ${band.employer} = $${wage.toFixed(2)}`;
      }

      const cappedWage = Math.min(CPF_OW_CEILING_2026, wage);
      const shares = computeSharesFromWage(cappedWage, band, false, 0);

      const totalCpf = (basis === "accounts" || basis === "total") ? inputAmount : shares.totalCpf;
      const employeeShare = basis === "employee" ? inputAmount : shares.employeeShare;
      const employerShare = basis === "employer"
        ? inputAmount
        : Math.max(0, totalCpf - employeeShare);

      const steps = [
        step1Text,
        step2,
        `Contribution Split: Total $${totalCpf.toFixed(2)} = $${employeeShare.toFixed(2)} Employee + $${employerShare.toFixed(2)} Employer`
      ];
      if (wage > CPF_OW_CEILING_2026) {
        steps.push("2026 Ordinary Wage Ceiling applied: Capped at $8,000.00");
      }

      return {
        totalCpf,
        employeeShare,
        employerShare,
        grossIncome: cappedWage,
        rateTop,
        rateMid,
        rateBot: "",
        steps
      };
    }

    // -----------------------------------------------------------------------
    // CASE 2: PLATFORM WORKER COHORT B (Born < 1995 & NOT Opted In -> MA Only)
    // -----------------------------------------------------------------------
    if (pre1995Flag && !row.optedIn) {
      const band = getTier(PLATFORM_COHORT_B_MA_2026, age);
      const rateTop = `${fmtPct(band.maRate)} total`;
      const rateMid = `0% Operator + ${fmtPct(band.maRate)} Worker (MA)`;
      const rateBot = `${fmtPct(feda)} FEDA`;

      if (basis === "employer") {
        return {
          totalCpf: 0,
          employeeShare: 0,
          employerShare: inputAmount,
          grossIncome: 0,
          rateTop,
          rateMid,
          rateBot,
          steps: ["Cohort B (Pre-1995 not opted in) has 0% Operator share. Switch basis to OA/SA/MA/RA, Total, or Employee, or enable Opt-in."]
        };
      }

      const maAmt = basis === "accounts" ? ma : inputAmount;
      if (maAmt === 0) {
        return {
          totalCpf: 0,
          employeeShare: 0,
          employerShare: 0,
          grossIncome: 0,
          rateTop,
          rateMid,
          rateBot,
          steps: ["Enter MediSave (MA) or Worker contribution to calculate Cohort B platform earnings."]
        };
      }

      const netEarnings = maAmt / band.maRate;
      const keepRatio = 1 - feda;
      const grossEarnings = netEarnings / keepRatio;

      return {
        totalCpf: maAmt,
        employeeShare: maAmt,
        employerShare: 0,
        grossIncome: grossEarnings,
        rateTop,
        rateMid,
        rateBot,
        steps: [
          `Cohort B (Pre-1995 not opted in): 100% MediSave-only contribution = $${maAmt.toFixed(2)} (0% Operator share)`,
          `Recover Net Earnings: $${maAmt.toFixed(2)} ÷ ${fmtPct(band.maRate)} MA rate = $${netEarnings.toFixed(2)}`,
          `Gross up for ${fmtPct(feda)} FEDA expense allowance: $${netEarnings.toFixed(2)} ÷ ${keepRatio.toFixed(2)} = $${grossEarnings.toFixed(2)}`
        ]
      };
    }

    // -----------------------------------------------------------------------
    // CASE 3: PLATFORM WORKER COHORT A (Born >= 1995 OR Pre-1995 Opted In)
    // -----------------------------------------------------------------------
    const band = getTier(PLATFORM_COHORT_A_2026, age);
    const rateBot = `${fmtPct(feda)} FEDA`;

    if (inputAmount === 0) {
      return {
        totalCpf: 0,
        employeeShare: 0,
        employerShare: 0,
        grossIncome: 0,
        rateTop: `${fmtPct(band.total)} (>$750 net)`,
        rateMid: `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`,
        rateBot,
        steps: ["Enter CPF figures above to estimate gross platform earnings."]
      };
    }

    let netEarnings = 0;
    let rateTop = "";
    let rateMid = "";
    let step2 = "";

    if (basis === "accounts" || basis === "total") {
      const maxOpOnlyCpf = 500 * band.operator;
      const maxStdCpf = 750 * band.total;

      if (inputAmount <= maxOpOnlyCpf + 0.5) {
        netEarnings = inputAmount / band.operator;
        rateTop = `7% total (≤$500 net)`;
        rateMid = `7% Operator + 0% Worker`;
        step2 = `≤$500 Net Earnings (Operator-only 7% tier): $${inputAmount.toFixed(2)} ÷ 7% = $${netEarnings.toFixed(2)} Net`;
      } else if (inputAmount < maxStdCpf - 0.5) {
        const kPw = 3 * band.worker;
        netEarnings = (inputAmount + 500 * kPw) / (band.operator + kPw);
        const effTotalPct = ((inputAmount / netEarnings) * 100).toFixed(1);
        const effWkrPct = (((inputAmount - netEarnings * band.operator) / netEarnings) * 100).toFixed(1);
        rateTop = `${effTotalPct}% phased-in`;
        rateMid = `7% Operator + ${effWkrPct}% Worker`;
        step2 = `$500–$750 Phased-in Net Earnings tier: ($${inputAmount.toFixed(2)} + 500×${kPw.toFixed(3)}) ÷ (0.07 + ${kPw.toFixed(3)}) = $${netEarnings.toFixed(2)} Net`;
      } else {
        netEarnings = inputAmount / band.total;
        rateTop = `${fmtPct(band.total)} total`;
        rateMid = `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`;
        step2 = `Recover Net Earnings (Cohort A ${fmtPct(band.total)} rate): $${inputAmount.toFixed(2)} ÷ ${fmtPct(band.total)} = $${netEarnings.toFixed(2)} Net`;
      }
    } else if (basis === "employee") {
      const kPw = 3 * band.worker;
      const maxPhasedWorker = 750 * band.worker;
      if (inputAmount < maxPhasedWorker - 0.5) {
        netEarnings = 500 + (inputAmount / kPw);
        rateTop = `Phased-in Worker`;
        rateMid = `7% Operator + phased Worker`;
        step2 = `$500–$750 Phased-in worker tier: $500 + ($${inputAmount.toFixed(2)} ÷ ${kPw.toFixed(3)}) = $${netEarnings.toFixed(2)} Net`;
      } else {
        netEarnings = inputAmount / band.worker;
        rateTop = `${fmtPct(band.total)} total`;
        rateMid = `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`;
        step2 = `Divide worker share by ${fmtPct(band.worker)} worker rate: $${inputAmount.toFixed(2)} ÷ ${band.worker} = $${netEarnings.toFixed(2)} Net`;
      }
    } else if (basis === "employer") {
      netEarnings = inputAmount / band.operator;
      rateTop = `${fmtPct(band.total)} total`;
      rateMid = `${fmtPct(band.operator)} Operator + ${fmtPct(band.worker)} Worker`;
      step2 = `Divide operator share by 7% operator rate: $${inputAmount.toFixed(2)} ÷ 0.07 = $${netEarnings.toFixed(2)} Net`;
    }

    const keepRatio = 1 - feda;
    const grossEarnings = netEarnings / keepRatio;
    const shares = computeSharesFromWage(grossEarnings, band, true, feda);

    const totalCpf = (basis === "accounts" || basis === "total") ? inputAmount : shares.totalCpf;
    const employeeShare = basis === "employee" ? inputAmount : shares.employeeShare;
    const employerShare = basis === "employer"
      ? inputAmount
      : Math.max(0, totalCpf - employeeShare);

    return {
      totalCpf,
      employeeShare,
      employerShare,
      grossIncome: grossEarnings,
      rateTop,
      rateMid,
      rateBot,
      steps: [
        step1Text,
        step2,
        `Gross up for ${fmtPct(feda)} FEDA expense allowance: $${netEarnings.toFixed(2)} ÷ ${keepRatio.toFixed(2)} = $${grossEarnings.toFixed(2)}`,
        `Contribution Split: Total $${totalCpf.toFixed(2)} = $${employeeShare.toFixed(2)} Worker + $${employerShare.toFixed(2)} Operator`
      ]
    };
  }

  return { calculateRow };
})();
