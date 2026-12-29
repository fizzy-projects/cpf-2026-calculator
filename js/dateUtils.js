/* =========================================================================
   MONTH/YEAR DEFAULTS (DEC, NOV, OCT 2026) & EXACT CPF AGE RESOLUTION
   ========================================================================= */
const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const DATE_UTILS = (() => {
  // Defaults to Month 1 = Dec 2026, Month 2 = Nov 2026, Month 3 = Oct 2026
  function getDefaultThreeMonths() {
    return [
      { month: 12, year: 2026 },
      { month: 11, year: 2026 },
      { month: 10, year: 2026 }
    ];
  }

  function formatMonthYear(month, year) {
    const mName = MONTH_SHORT_NAMES[(Number(month) || 1) - 1] || "Month";
    return `${mName} ${year}`;
  }

  /**
   * Computes CPF contribution age in the given contribution month/year.
   * Under CPF rules, new age-band rates apply from the 1st day of the month
   * after the member turns that birthday.
   */
  function calculateCpfAge(dobStr, contribYear, contribMonth) {
    if (!dobStr) return null;
    const parts = dobStr.split("-");
    if (parts.length !== 3) return null;

    const birthYear = Number(parts[0]);
    const birthMonth = Number(parts[1]); // 1..12
    if (!birthYear || !birthMonth) return null;

    let age = contribYear - birthYear;
    if (contribMonth <= birthMonth) {
      age -= 1;
    }
    return Math.max(16, age);
  }

  function isBornBefore1995(dobStr, fallbackAge = 30) {
    if (dobStr) {
      const birthYear = Number(dobStr.split("-")[0]);
      if (birthYear) return birthYear < 1995;
    }
    return Number(fallbackAge) >= 32;
  }

  function getYearOptions(centerYear = 2026) {
    const years = [];
    for (let y = centerYear - 5; y <= centerYear + 2; y++) {
      years.push(y);
    }
    return years;
  }

  return {
    getDefaultThreeMonths,
    formatMonthYear,
    calculateCpfAge,
    isBornBefore1995,
    getYearOptions
  };
})();
