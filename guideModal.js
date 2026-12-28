/* =========================================================================
   2026 CPF & INCOME CALCULATION GUIDE MODAL (CONTENT & TAB CONTROLLER)
   ========================================================================= */
(() => {
  const guideModal = document.getElementById("guideModal");
  if (!guideModal) return;

  guideModal.innerHTML = `
    <div class="modal-card">
      <div class="modal-header">
        <h2 class="modal-title" id="guideModalTitle">2026 CPF &amp; Income Calculation Guide</h2>
        <button type="button" class="btn-ghost" id="closeGuideBtn" aria-label="Close guide">✕</button>
      </div>

      <div class="modal-tabs" role="tablist">
        <button type="button" class="tab-btn active" data-tab="tab-forward" role="tab" aria-selected="true">
          1. CPF from Income
        </button>
        <button type="button" class="tab-btn" data-tab="tab-reverse" role="tab" aria-selected="false">
          2. Income from CPF
        </button>
        <button type="button" class="tab-btn" data-tab="tab-derivation" role="tab" aria-selected="false">
          3. Formula Derivation
        </button>
      </div>

      <div class="modal-body">
        <!-- Tab 1: Forward Calculation & Core Concepts -->
        <div class="tab-panel active" id="tab-forward">
          <h3 class="guide-h3">Core Concept: The 4 Monthly Wage Tiers &amp; Smooth Transition</h3>
          <p>
            To protect lower-income workers' take-home pay, CPF does not deduct the full employee share immediately above $50. Instead, monthly wages (up to the <strong>2026 Ordinary Wage ceiling of $8,000</strong>) are divided into four tiers:
          </p>
          <table class="guide-table">
            <thead>
              <tr>
                <th>Monthly Wage Band</th>
                <th>Employer / Operator Share</th>
                <th>Employee / Worker Share</th>
                <th>Purpose of Tier</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>≤ $50</strong></td>
                <td>0%</td>
                <td>0%</td>
                <td>Exempts minimal casual earnings</td>
              </tr>
              <tr>
                <td><strong>$50.01 to $500</strong></td>
                <td>Full Employer Rate (e.g., 17%)</td>
                <td><strong>0%</strong> (Take-home protected)</td>
                <td>Builds CPF savings without reducing cash pay</td>
              </tr>
              <tr>
                <td><strong>$500.01 to $750</strong></td>
                <td>Full Employer Rate (e.g., 17%)</td>
                <td><strong>Phased-in</strong> (0% → full rate)</td>
                <td>Smooth transition bridge into full contribution</td>
              </tr>
              <tr>
                <td><strong>&gt; $750 (up to $8,000)</strong></td>
                <td>Full Employer Rate (e.g., 17%)</td>
                <td>Full Employee Rate (e.g., 20%)</td>
                <td>Standard full CPF contribution tier</td>
              </tr>
            </tbody>
          </table>
          <div class="formula-box">
            <strong>Why the $500–$750 Transition Band Exists:</strong><br/>
            If the 20% employee deduction kicked in all at once at $501, a worker getting a $1 raise from $500 to $501 would suddenly lose ~$100 in cash take-home pay. By phasing the employee deduction in gradually across the $250 window from $500 to $750, take-home pay rises smoothly alongside gross pay.
          </div>

          <h3 class="guide-h3">Normal Employees (SC &amp; 3rd+ Year PR, Wage &gt; $750)</h3>
          <table class="guide-table">
            <thead>
              <tr>
                <th>Age Group</th>
                <th>Employer</th>
                <th>Employee</th>
                <th>Total Rate</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>55 and below</td><td>17%</td><td>20%</td><td><strong>37%</strong></td></tr>
              <tr><td>Above 55 to 60</td><td>16%</td><td>18%</td><td><strong>34%</strong></td></tr>
              <tr><td>Above 60 to 65</td><td>12.5%</td><td>12.5%</td><td><strong>25%</strong></td></tr>
              <tr><td>Above 65 to 70</td><td>9%</td><td>7.5%</td><td><strong>16.5%</strong></td></tr>
              <tr><td>Above 70</td><td>7.5%</td><td>5%</td><td><strong>12.5%</strong></td></tr>
            </tbody>
          </table>

          <h3 class="guide-h3">1st &amp; 2nd Year Singapore PRs (Graduated Rates, Wage &gt; $750)</h3>
          <table class="guide-table">
            <thead>
              <tr>
                <th>Age Group</th>
                <th>1st Year PR (Emp + Wkr = Total)</th>
                <th>2nd Year PR (Emp + Wkr = Total)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>55 and below</td><td>4% + 5% = <strong>9%</strong></td><td>9% + 15% = <strong>24%</strong></td></tr>
              <tr><td>Above 55 to 60</td><td>4% + 5% = <strong>9%</strong></td><td>9% + 12.5% = <strong>21.5%</strong></td></tr>
              <tr><td>Above 60 to 65</td><td>3.5% + 5% = <strong>8.5%</strong></td><td>7.5% + 7.5% = <strong>15%</strong></td></tr>
              <tr><td>Above 65 to 70</td><td>3.5% + 5% = <strong>8.5%</strong></td><td>6.5% + 5% = <strong>11.5%</strong></td></tr>
              <tr><td>Above 70</td><td>3.5% + 5% = <strong>8.5%</strong></td><td>5% + 5% = <strong>10%</strong></td></tr>
            </tbody>
          </table>

          <div class="formula-box">
            <strong>Official Rounding Rule:</strong><br/>
            1. <strong>Total CPF</strong> = Round(Capped Wage × Total Rate) to nearest dollar.<br/>
            2. <strong>Employee Share</strong> = Floor(Capped Wage × Employee Rate) dropping cents.<br/>
            3. <strong>Employer Share</strong> = Total CPF − Employee Share.
          </div>

          <h3 class="guide-h3">Platform Workers (FEDA &amp; 2026 Cohort Rates)</h3>
          <p>
            Platform earnings first deduct a Fixed Expense Deduction Amount (<strong>FEDA</strong>) to obtain CPF-eligible <strong>Net Earnings</strong>: <strong>60%</strong> for cars/taxis (keep 40%), <strong>35%</strong> for motorcycles/PABs (keep 65%), and <strong>20%</strong> for bicycles/walkers (keep 80%).
          </p>
          <table class="guide-table">
            <thead>
              <tr>
                <th>Age Group</th>
                <th>Cohort A: Operator + Worker (Born ≥1995 or Opted In)</th>
                <th>Cohort B: MA-Only (Born &lt;1995, Not Opted In)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>35 and below</td><td>7.0% + 13.0% = <strong>20.0%</strong></td><td><strong>8.0%</strong> (0% Operator)</td></tr>
              <tr><td>Above 35 to 45</td><td>7.0% + 14.0% = <strong>21.0%</strong></td><td><strong>9.0%</strong> (0% Operator)</td></tr>
              <tr><td>Above 45 to 50</td><td>7.0% + 15.0% = <strong>22.0%</strong></td><td><strong>10.0%</strong> (0% Operator)</td></tr>
              <tr><td>Above 50 to 55</td><td>7.0% + 15.5% = <strong>22.5%</strong></td><td><strong>10.5%</strong> (0% Operator)</td></tr>
              <tr><td>Above 55 to 60</td><td>7.0% + 15.5% = <strong>22.5%</strong></td><td><strong>10.5%</strong> (0% Operator)</td></tr>
              <tr><td>Above 60 to 65</td><td>7.0% + 12.5% = <strong>19.5%</strong></td><td><strong>10.5%</strong> (0% Operator)</td></tr>
              <tr><td>Above 65 to 70</td><td>7.0% + 9.5% = <strong>16.5%</strong></td><td><strong>10.5%</strong> (0% Operator)</td></tr>
              <tr><td>Above 70</td><td>7.0% + 5.5% = <strong>12.5%</strong></td><td><strong>10.5%</strong> (0% Operator)</td></tr>
            </tbody>
          </table>

          <h3 class="guide-h3">Worked Case Examples (Income → 2026 CPF)</h3>
          <div class="formula-box">
            <strong>Case A — Normal Employee (Age 30, $4,000 Monthly Salary):</strong><br/>
            • Total CPF (37%): $4,000 × 0.37 = <strong>$1,480</strong><br/>
            • Employee Share (20%): $4,000 × 0.20 = <strong>$800</strong> deducted from pay (Take-home: $3,200)<br/>
            • Employer Share (17%): $1,480 − $800 = <strong>$680</strong> paid by employer
          </div>
          <div class="formula-box">
            <strong>Case B — 1st Year PR Employee (Age 34, $5,000 Monthly Salary):</strong><br/>
            • Total CPF (9% graduated): $5,000 × 0.09 = <strong>$450</strong><br/>
            • Employee Share (5%): <strong>$250</strong> &nbsp;|&nbsp; Employer Share (4%): <strong>$200</strong>
          </div>
          <div class="formula-box">
            <strong>Case C1 — Platform Worker Born After 1995 (Born 1998 / Age 28, Car, $3,000 Gross Fares):</strong><br/>
            • Mandatory Cohort A (OA, SA, MA + Operator Share):<br/>
            • Deduct 60% Car FEDA: $3,000 × (1 − 0.60) = <strong>$1,200 Net Earnings</strong><br/>
            • Total CPF (20%): $1,200 × 0.20 = <strong>$240</strong> ($156 Worker 13% + $84 Operator 7%)
          </div>
          <div class="formula-box">
            <strong>Case C2 — Platform Worker Born Before 1995 &amp; Opted In (Born 1984 / Age 42, Car, $3,000 Gross Fares):</strong><br/>
            • Opted into Cohort A (OA, SA, MA + Operator Share for ages 36–45):<br/>
            • Deduct 60% Car FEDA: $3,000 × (1 − 0.60) = <strong>$1,200 Net Earnings</strong><br/>
            • Total CPF (21%): $1,200 × 0.21 = <strong>$252</strong> ($168 Worker 14% + $84 Operator 7%)
          </div>
          <div class="formula-box">
            <strong>Case C3 — Platform Worker Born Before 1995 &amp; Did NOT Opt In (Born 1984 / Age 42, Car, $3,000 Gross Fares):</strong><br/>
            • Remains in Cohort B (100% MediSave-only, 0% Operator Share for ages 36–45):<br/>
            • Deduct 60% Car FEDA: $3,000 × (1 − 0.60) = <strong>$1,200 Net Earnings</strong><br/>
            • Total CPF (9% MA-only): $1,200 × 0.09 = <strong>$108</strong> credited entirely to MediSave (OA $0, SA $0)
          </div>
        </div>

        <!-- Tab 2: Reverse Calculation & Threshold Detection -->
        <div class="tab-panel" id="tab-reverse">
          <h3 class="guide-h3">Step 1: Sum Statement Accounts</h3>
          <div class="formula-box">
            <strong>Total CPF (C)</strong> = OA + SA + MA + RA
          </div>

          <h3 class="guide-h3">Step 2: Identify the Wage Tier via CPF Dollar Thresholds</h3>
          <p>
            Because each wage band produces a distinct range of Total CPF dollars, comparing <strong>C</strong> against the boundary amounts at <strong>$500</strong> and <strong>$750</strong> reveals which formula applies. For a <strong>Normal Employee aged 55 &amp; below</strong> (17% Employer, 20% Employee, 37% Total):
          </p>
          <table class="guide-table">
            <thead>
              <tr>
                <th>Wage Tier</th>
                <th>How Boundary CPF is Calculated</th>
                <th>Total CPF (C) Range</th>
                <th>Reverse Formula</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>$50.01 to $500</strong><br/><span class="guide-note">Employer-only</span></td>
                <td>At $500: $500 × 17% = <strong>$85.00</strong></td>
                <td><strong>$8.50 – $85.00</strong></td>
                <td>W = C ÷ 0.17</td>
              </tr>
              <tr>
                <td><strong>$500.01 to $750</strong><br/><span class="guide-note">Phased-in bridge</span></td>
                <td>Between $85.00 and $277.50</td>
                <td><strong>$85.01 – $277.49</strong></td>
                <td>W = (C + 500k) ÷ (0.17 + k)</td>
              </tr>
              <tr>
                <td><strong>Above $750</strong><br/><span class="guide-note">Standard full rate</span></td>
                <td>At $750: $750 × 37% = <strong>$277.50</strong></td>
                <td><strong>≥ $277.50</strong></td>
                <td>W = C ÷ 0.37</td>
              </tr>
            </tbody>
          </table>

          <h3 class="guide-h3">Step 3: Recover Net &amp; Gross Earnings (Platform Workers)</h3>
          <div class="formula-box">
            • <strong>Cohort A (Net &gt; $750, i.e., C ≥ $750 × Total Rate):</strong> Net Earnings = <strong>C ÷ Cohort Total Rate</strong><br/>
            • <strong>Cohort A ($50 &lt; Net ≤ $500, i.e., C ≤ $35.00):</strong> Net Earnings = <strong>C ÷ 0.07</strong> (since $500 × 7% = $35.00)<br/>
            • <strong>Cohort A ($500 &lt; Net ≤ $750):</strong> Net Earnings = <strong>(C + 500k<sub>pw</sub>) ÷ (0.07 + k<sub>pw</sub>)</strong>, where k<sub>pw</sub> = 3 × Worker Rate<br/>
            • <strong>Cohort B (Pre-1995 Not Opted In, Net &gt; $500):</strong> Net Earnings = <strong>MA ÷ MA Rate</strong><br/>
            • <strong>Gross Platform Earnings:</strong> Gross = <strong>Net Earnings ÷ (1 − FEDA Rate)</strong>
          </div>

          <h3 class="guide-h3">Worked Case Examples (2026 CPF → Gross Income)</h3>
          <div class="formula-box">
            <strong>Case 1 — Standard Normal Employee (Age 29):</strong><br/>
            • Statement shows: OA $920.00 + SA $240.00 + MA $320.00 = <strong>$1,480.00 Total CPF</strong> (≥ $277.50 standard tier)<br/>
            • Reverse Gross Wage: $1,480.00 ÷ 0.37 = <strong>$4,000.00</strong>
          </div>
          <div class="formula-box">
            <strong>Case 2 — Part-Time Employee in $500–$750 Phased-In Tier (Age 40):</strong><br/>
            • Statement shows: <strong>$162.00 Total CPF</strong> (falls between <strong>$85.00</strong> and <strong>$277.50</strong>)<br/>
            • Using k = 0.60 and Employer Rate = 0.17:<br/>
            • Reverse Gross Wage: ($162.00 + 500 × 0.60) ÷ (0.17 + 0.60) = $462.00 ÷ 0.77 = <strong>$600.00</strong>
          </div>
          <div class="formula-box">
            <strong>Case 3 — Platform Rider Born After 1995 (Born 1998 / Age 28, Motorcycle, 35% FEDA):</strong><br/>
            • Statement shows: OA $161.00 + SA $42.00 + MA $57.00 = <strong>$260.00 Total CPF</strong> (20% Cohort A rate)<br/>
            • Recover Net Earnings: $260.00 ÷ 0.20 = <strong>$1,300.00 Net</strong><br/>
            • Recover Gross Earnings: $1,300.00 ÷ (1 − 0.35) = $1,300.00 ÷ 0.65 = <strong>$2,000.00 Gross</strong>
          </div>
          <div class="formula-box">
            <strong>Case 4 — Platform Rider Born Before 1995 &amp; Opted In (Born 1984 / Age 42, Motorcycle, 35% FEDA):</strong><br/>
            • Statement shows: OA $155.00 + SA $52.00 + MA $66.00 = <strong>$273.00 Total CPF</strong> (21% Cohort A rate for ages 36–45)<br/>
            • Recover Net Earnings: $273.00 ÷ 0.21 = <strong>$1,300.00 Net</strong><br/>
            • Recover Gross Earnings: $1,300.00 ÷ (1 − 0.35) = $1,300.00 ÷ 0.65 = <strong>$2,000.00 Gross</strong>
          </div>
          <div class="formula-box">
            <strong>Case 5 — Platform Rider Born Before 1995 &amp; Did NOT Opt In (Born 1984 / Age 42, Motorcycle, 35% FEDA):</strong><br/>
            • Statement shows: OA $0, SA $0, <strong>MA $117.00</strong> (9% Cohort B MA-only rate for ages 36–45)<br/>
            • Recover Net Earnings: $117.00 ÷ 0.09 = <strong>$1,300.00 Net</strong><br/>
            • Recover Gross Earnings: $1,300.00 ÷ (1 − 0.35) = $1,300.00 ÷ 0.65 = <strong>$2,000.00 Gross</strong>
          </div>
        </div>

        <!-- Tab 3: Derivation -->
        <div class="tab-panel" id="tab-derivation">
          <h3 class="guide-h3">1. Deriving the $85.00 and $277.50 Boundary Thresholds</h3>
          <p>
            Every age group and cohort has two CPF dollar cutoffs corresponding to wages of <strong>$500</strong> and <strong>$750</strong>. Taking a Normal Employee aged 55 &amp; below (<em>r<sub>employer</sub></em> = 17%, <em>r<sub>employee</sub></em> = 20%, <em>r<sub>total</sub></em> = 37%):
          </p>
          <div class="formula-box">
            • <strong>Lower Cutoff ($500 Wage):</strong> At $500, the employee still contributes 0%, so Total CPF is strictly the employer share:<br/>
            &nbsp;&nbsp;C<sub>500</sub> = $500 × 17% = <strong>$85.00</strong><br/><br/>
            • <strong>Upper Cutoff ($750 Wage):</strong> At $750, the employee phase-in reaches the full 20% rate, so Total CPF equals the full 37% rate:<br/>
            &nbsp;&nbsp;C<sub>750</sub> = $750 × 37% = <strong>$277.50</strong>
          </div>
          <p>
            Any Total CPF strictly between <strong>$85.00</strong> and <strong>$277.50</strong> proves the worker earned between $500 and $750. (For older age bands or 1st/2nd-year PRs, the calculator computes C<sub>500</sub> = 500 × <em>r<sub>employer</sub></em> and C<sub>750</sub> = 750 × <em>r<sub>total</sub></em> automatically.)
          </p>

          <h3 class="guide-h3">2. Phased-In Tier ($500 to $750) Reverse Formula Derivation</h3>
          <p>
            Inside the $500–$750 transition bridge, the employee's contribution scales linearly from $0 at W = $500 up to (750 × <em>r<sub>employee</sub></em>) at W = $750—a span of $250:
          </p>
          <div class="formula-box">
            Employee Share = [(W − 500) ÷ 250] × (750 × r<sub>employee</sub>)<br/>
            Since 750 ÷ 250 = 3, this simplifies to: Employee Share = (3 × r<sub>employee</sub>) × (W − 500) = <strong>k × (W − 500)</strong><br/>
            <span class="guide-note">For age ≤ 55 (r<sub>employee</sub> = 0.20): k = 3 × 0.20 = 0.60 (meaning 60 cents of employee CPF per dollar earned above $500).</span>
          </div>
          <p>
            Adding the employer's full contribution (<em>W × r<sub>employer</sub></em>) gives Total CPF <em>C</em>, which we solve for <em>W</em>:
          </p>
          <div class="formula-box">
            C = (W × r<sub>employer</sub>) + k × (W − 500)<br/>
            C = W × (r<sub>employer</sub> + k) − 500k<br/>
            C + 500k = W × (r<sub>employer</sub> + k)<br/>
            <strong>W = (C + 500k) ÷ (r<sub>employer</sub> + k)</strong>
          </div>

          <h3 class="guide-h3">3. Platform Worker FEDA Gross-Up Derivation</h3>
          <p>
            Platform operators deduct fixed expenses <em>f</em> (60%, 35%, or 20%) before computing CPF on Net Earnings <em>N</em>:
          </p>
          <div class="formula-box">
            N = Gross × (1 − f) &nbsp;⇒&nbsp; <strong>Gross = N ÷ (1 − f)</strong>
          </div>
          <div class="formula-box">
            <strong>Numerical Verification (Car Driver, 60% FEDA):</strong><br/>
            • Suppose CPF statement credits OA $114 + SA $30 + MA $96 = <strong>$240 Total CPF</strong> (20% rate).<br/>
            • Step 1 (Net Earnings): N = $240 ÷ 0.20 = <strong>$1,200</strong>.<br/>
            • Step 2 (Gross Fares): Since 60% went to expenses, $1,200 is the remaining 40% (1 − 0.60 = 0.40).<br/>
            • Gross = $1,200 ÷ 0.40 = <strong>$3,000</strong> (Check: $3,000 − 60% FEDA of $1,800 = $1,200 Net).
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("openGuideBtn").addEventListener("click", () => {
    guideModal.classList.add("open");
  });

  document.getElementById("closeGuideBtn").addEventListener("click", () => {
    guideModal.classList.remove("open");
  });

  guideModal.addEventListener("click", (e) => {
    if (e.target === guideModal) guideModal.classList.remove("open");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && guideModal.classList.contains("open")) {
      guideModal.classList.remove("open");
    }
  });

  guideModal.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      guideModal.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      guideModal.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
})();
