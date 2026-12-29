/* =========================================================================
   2026 CPF RULES, CONSTANTS, RATE TABLES & ACCOUNT ALLOCATION RATIOS
   ========================================================================= */
const CPF_OW_CEILING_2026 = 8000;

const CPF_CASE_META = {
  employee:      { title: "Normal",         sub: "SC / 3rd+ Yr PR", feda: 0    },
  pr_yr1:        { title: "PR (1st Yr)",    sub: "Graduated",       feda: 0    },
  pr_yr2:        { title: "PR (2nd Yr)",    sub: "Graduated",       feda: 0    },
  platform_car:  { title: "Platform: Car",  sub: "(60% FEDA)",      feda: 0.60 },
  platform_moto: { title: "Platform: Moto", sub: "(35% FEDA)",      feda: 0.35 },
  platform_bike: { title: "Platform: Bike", sub: "(20% FEDA)",      feda: 0.20 }
};

const REVERSE_BASIS_META = {
  accounts: { label: "OA + SA + MA + RA", short: "OA/SA/MA/RA" },
  total:    { label: "Total CPF",         short: "Total CPF" },
  employee: { label: "Employee Share",    short: "Employee / Worker" },
  employer: { label: "Employer Share",    short: "Employer / Operator" }
};

// 2026 Salaried Employee Rates (Normal SC & 3rd+ Yr PR)
const EMPLOYEE_RATES_2026 = [
  { maxAge: 55,  employer: 0.17,  employee: 0.20,  total: 0.37,  phaseK: 0.60  },
  { maxAge: 60,  employer: 0.16,  employee: 0.18,  total: 0.34,  phaseK: 0.54  },
  { maxAge: 65,  employer: 0.125, employee: 0.125, total: 0.25,  phaseK: 0.375 },
  { maxAge: 70,  employer: 0.09,  employee: 0.075, total: 0.165, phaseK: 0.225 },
  { maxAge: 999, employer: 0.075, employee: 0.05,  total: 0.125, phaseK: 0.15  }
];

// 2026 1st Year PR Graduated Rates
const PR_YR1_RATES_2026 = [
  { maxAge: 55,  employer: 0.04,  employee: 0.05, total: 0.09,  phaseK: 0.15 },
  { maxAge: 60,  employer: 0.04,  employee: 0.05, total: 0.09,  phaseK: 0.15 },
  { maxAge: 65,  employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 },
  { maxAge: 70,  employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 },
  { maxAge: 999, employer: 0.035, employee: 0.05, total: 0.085, phaseK: 0.15 }
];

// 2026 2nd Year PR Graduated Rates
const PR_YR2_RATES_2026 = [
  { maxAge: 55,  employer: 0.09,  employee: 0.15,  total: 0.24,  phaseK: 0.45  },
  { maxAge: 60,  employer: 0.09,  employee: 0.125, total: 0.215, phaseK: 0.375 },
  { maxAge: 65,  employer: 0.075, employee: 0.075, total: 0.15,  phaseK: 0.225 },
  { maxAge: 70,  employer: 0.065, employee: 0.05,  total: 0.115, phaseK: 0.15  },
  { maxAge: 999, employer: 0.05,  employee: 0.05,  total: 0.10,  phaseK: 0.15  }
];

// 2026 Platform Worker Cohort A (Born >= 1995 or Pre-1995 Opted In)
const PLATFORM_COHORT_A_2026 = [
  { maxAge: 35,  operator: 0.07, worker: 0.13,  total: 0.20  },
  { maxAge: 45,  operator: 0.07, worker: 0.14,  total: 0.21  },
  { maxAge: 50,  operator: 0.07, worker: 0.15,  total: 0.22  },
  { maxAge: 55,  operator: 0.07, worker: 0.155, total: 0.225 },
  { maxAge: 60,  operator: 0.07, worker: 0.155, total: 0.225 },
  { maxAge: 65,  operator: 0.07, worker: 0.125, total: 0.195 },
  { maxAge: 70,  operator: 0.07, worker: 0.095, total: 0.165 },
  { maxAge: 999, operator: 0.07, worker: 0.055, total: 0.125 }
];

// 2026 Platform Worker Cohort B (Born < 1995, Not Opted In -> MA Only)
const PLATFORM_COHORT_B_MA_2026 = [
  { maxAge: 35,  maRate: 0.08  },
  { maxAge: 45,  maRate: 0.09  },
  { maxAge: 50,  maRate: 0.10  },
  { maxAge: 999, maRate: 0.105 }
];

// 2026 Standard CPF Account Allocation Ratios (of Total CPF, age > 55 uses RA instead of SA)
const ACCOUNT_ALLOCATION_2026 = [
  { maxAge: 35,  oa: 0.6217, sa: 0.1621, ma: 0.2162, ra: 0      },
  { maxAge: 45,  oa: 0.5677, sa: 0.1891, ma: 0.2432, ra: 0      },
  { maxAge: 50,  oa: 0.5136, sa: 0.2162, ma: 0.2702, ra: 0      },
  { maxAge: 55,  oa: 0.4055, sa: 0.3108, ma: 0.2837, ra: 0      },
  { maxAge: 60,  oa: 0.3530, sa: 0,      ma: 0.3088, ra: 0.3382 },
  { maxAge: 65,  oa: 0.1400, sa: 0,      ma: 0.4200, ra: 0.4400 },
  { maxAge: 70,  oa: 0.0607, sa: 0,      ma: 0.6363, ra: 0.3030 },
  { maxAge: 999, oa: 0.0800, sa: 0,      ma: 0.8400, ra: 0.0800 }
];

const SALARIED_TABLES_2026 = {
  employee: EMPLOYEE_RATES_2026,
  pr_yr1:   PR_YR1_RATES_2026,
  pr_yr2:   PR_YR2_RATES_2026
};

const CPF_HELPERS = {
  getTier(table, age) {
    const cleanAge = Math.max(16, Number(age) || 30);
    return table.find(row => cleanAge <= row.maxAge) || table[table.length - 1];
  },

  parseAmount(val) {
    const num = parseFloat(String(val ?? "").replace(/[$,\s]/g, ""));
    return Number.isFinite(num) && num > 0 ? num : 0;
  },

  fmtPct(decimal) {
    const pct = decimal * 100;
    return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  },

  isPlatformCase(caseType) {
    return String(caseType).startsWith("platform_");
  },

  // Compute Employee & Employer share from a resolved Gross Wage
  computeSharesFromWage(wage, band, isPlatform = false, feda = 0) {
    const basisEarnings = isPlatform
      ? Math.min(CPF_OW_CEILING_2026, wage * (1 - feda))
      : Math.min(CPF_OW_CEILING_2026, wage);

    if (basisEarnings <= 50) {
      return { totalCpf: 0, employeeShare: 0, employerShare: 0 };
    }

    const empRate = isPlatform ? band.operator : band.employer;
    const wkrRate = isPlatform ? band.worker : band.employee;
    const totRate = band.total;

    let rawTotal = 0;
    let rawWorker = 0;

    if (basisEarnings <= 500) {
      rawTotal = basisEarnings * empRate;
      rawWorker = 0;
    } else if (basisEarnings < 750) {
      const k = isPlatform ? (3 * wkrRate) : band.phaseK;
      rawWorker = k * (basisEarnings - 500);
      rawTotal = (basisEarnings * empRate) + rawWorker;
    } else {
      rawTotal = basisEarnings * totRate;
      rawWorker = basisEarnings * wkrRate;
    }

    const totalCpf = Math.round(rawTotal);
    const employeeShare = Math.floor(rawWorker);
    const employerShare = Math.max(0, totalCpf - employeeShare);
    return { totalCpf, employeeShare, employerShare };
  }
};
