/* ============================================================
   TAX MODULE - Pajak UMKM (PP 55/2022)
   Tarif: 0.5% dari omzet bruto
   Threshold: Rp 500 juta/tahun (bebas pajak di bawah threshold)
   ============================================================ */
const Tax = {
    RATE: 0.005, // 0.5%
    THRESHOLD: 500000000, // Rp 500 juta

    async init() {},
    async refresh() { this.render(); },

    async render() {
        const page = document.getElementById('page-tax');
        const incomeData = await DB.getAll('income');
        const year = new Date().getFullYear();

        // Calculate monthly income for current year
        const monthlyIncome = {};
        const monthNames = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
        for (let m=0; m<12; m++) monthlyIncome[m] = 0;

        incomeData.forEach(i => {
            if (!i.date) return;
            const d = new Date(i.date);
            if (d.getFullYear() === year) monthlyIncome[d.getMonth()] += (i.amount||0);
        });

        const totalOmzet = Object.values(monthlyIncome).reduce((s,v)=>s+v, 0);
        const isBelowThreshold = totalOmzet < this.THRESHOLD;
        const pajakTahunan = isBelowThreshold ? 0 : totalOmzet * this.RATE;

        // Monthly tax calculation
        let cumulativeOmzet = 0;
        const monthlyTax = monthNames.map((name, idx) => {
            cumulativeOmzet += monthlyIncome[idx];
            const tax = (cumulativeOmzet <= this.THRESHOLD) ? 0 : monthlyIncome[idx] * this.RATE;
            return { month: name, income: monthlyIncome[idx], cumulative: cumulativeOmzet, tax };
        });

        const totalMonthlyTax = monthlyTax.reduce((s,m)=>s+m.tax, 0);

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-receipt"></i></div><h2>Pajak UMKM</h2></div>
                <div class="page-header-actions"><span class="badge badge-blue">Tahun ${year}</span></div>
            </div>

            <!-- Info PP 55/2022 -->
            <div class="card mb-2">
                <div class="card-body" style="background:var(--primary-bg);border-radius:var(--radius-lg);">
                    <div style="display:flex;align-items:flex-start;gap:14px;">
                        <div style="width:42px;height:42px;background:var(--primary);border-radius:var(--radius-sm);display:flex;align-items:center;justify-content:center;color:var(--white);font-size:1.1rem;flex-shrink:0"><i class="fas fa-info-circle"></i></div>
                        <div>
                            <h4 style="color:var(--primary);margin-bottom:6px;">PP 55 Tahun 2022 — Pajak UMKM</h4>
                            <p style="font-size:0.82rem;color:var(--gray-600);line-height:1.7;margin:0;">
                                Tarif PPh Final UMKM: <strong>0,5% dari omzet bruto</strong><br>
                                UMKM dengan omzet ≤ <strong>Rp 500 juta/tahun</strong> tidak dikenakan pajak (threshold bebas pajak).<br>
                                Pajak mulai dihitung setelah omzet kumulatif melewati threshold Rp 500 juta.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Summary Cards -->
            <div class="tax-summary-grid stagger">
                <div class="tax-card"><div class="tax-card-label">Total Omzet ${year}</div>
                    <div class="tax-card-value">${App.formatCurrency(totalOmzet)}</div></div>
                <div class="tax-card"><div class="tax-card-label">Threshold Bebas Pajak</div>
                    <div class="tax-card-value">${App.formatCurrency(this.THRESHOLD)}</div></div>
                <div class="tax-card"><div class="tax-card-label">Status</div>
                    <div class="tax-card-value ${isBelowThreshold?'success':'danger'}">${isBelowThreshold?'Bebas Pajak':'Wajib Pajak'}</div></div>
                <div class="tax-card"><div class="tax-card-label">Estimasi Pajak Terutang</div>
                    <div class="tax-card-value danger">${App.formatCurrency(totalMonthlyTax)}</div></div>
            </div>

            <!-- Kalkulator Pajak Manual -->
            <div class="card mb-2">
                <div class="card-header"><h3><i class="fas fa-calculator"></i> Kalkulator Pajak</h3></div>
                <div class="card-body">
                    <div class="form-row">
                        <div class="form-group"><label class="form-label">Omzet Bruto (Rp)</label>
                            <input type="number" class="form-control" id="taxCalcOmzet" placeholder="Masukkan omzet" min="0"></div>
                        <div class="form-group"><label class="form-label">Pajak (0.5%)</label>
                            <input type="text" class="form-control" id="taxCalcResult" readonly placeholder="Hasil kalkulasi"></div>
                    </div>
                    <button class="btn btn-primary btn-sm" id="btnCalcTax"><i class="fas fa-calculator"></i> Hitung Pajak</button>
                </div>
            </div>

            <!-- Monthly Breakdown -->
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-table"></i> Rincian Pajak Bulanan ${year}</h3></div>
                <div class="card-body no-padding"><div class="table-container">
                    <table class="table"><thead><tr><th>Bulan</th><th class="text-right">Omzet Bulan</th>
                        <th class="text-right">Omzet Kumulatif</th><th class="text-center">Status</th><th class="text-right">Pajak Terutang</th></tr></thead>
                    <tbody>${monthlyTax.map(m=>`<tr>
                        <td><strong>${m.month}</strong></td>
                        <td class="text-right">${App.formatCurrency(m.income)}</td>
                        <td class="text-right">${App.formatCurrency(m.cumulative)}</td>
                        <td class="text-center">${m.cumulative<=this.THRESHOLD?'<span class="badge badge-green">Di bawah threshold</span>':'<span class="badge badge-red">Di atas threshold</span>'}</td>
                        <td class="text-right text-bold" style="color:${m.tax>0?'var(--danger)':'var(--success)'}">${App.formatCurrency(m.tax)}</td>
                    </tr>`).join('')}</tbody>
                    <tfoot><tr><td><strong>TOTAL</strong></td><td class="text-right"><strong>${App.formatCurrency(totalOmzet)}</strong></td>
                        <td></td><td></td><td class="text-right"><strong style="color:var(--danger)">${App.formatCurrency(totalMonthlyTax)}</strong></td></tr></tfoot>
                    </table>
                </div></div>
            </div>`;

        document.getElementById('btnCalcTax').addEventListener('click', () => {
            const omzet = parseFloat(document.getElementById('taxCalcOmzet').value) || 0;
            const tax = omzet <= this.THRESHOLD ? 0 : omzet * this.RATE;
            document.getElementById('taxCalcResult').value = App.formatCurrency(tax);
        });
    }
};
