/* ============================================================
   REPORTS MODULE - Laporan Keuangan
   Laba Rugi, Neraca, Arus Kas, Neraca Saldo
   ============================================================ */
const Reports = {
    currentReport: 'income-statement',

    async init() {},
    async refresh() { this.render(); },

    async render() {
        const page = document.getElementById('page-reports');
        const { start, end } = App.getCurrentYearRange();

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-chart-bar"></i></div><h2>Laporan Keuangan</h2></div>
                <div class="page-header-actions">
                    <button class="btn btn-success btn-sm" id="btnExportExcel"><i class="fas fa-file-excel"></i> Export Excel</button>
                    <button class="btn btn-accent btn-sm" onclick="window.print()"><i class="fas fa-print"></i> Cetak</button>
                </div>
            </div>
            <div class="filter-bar">
                <label>Periode:</label>
                <select class="form-control" id="reportPeriod" style="max-width:160px">
                    <option value="month">Bulan Ini</option><option value="year" selected>Tahun Ini</option><option value="custom">Custom</option></select>
                <input type="date" class="form-control" id="reportFrom" value="${start}" style="display:none">
                <input type="date" class="form-control" id="reportTo" value="${end}" style="display:none">
                <button class="btn btn-sm btn-primary" id="btnGenReport"><i class="fas fa-sync"></i> Tampilkan</button>
            </div>
            <div class="tabs">
                <button class="tab-btn ${this.currentReport==='income-statement'?'active':''}" data-report="income-statement">Laba Rugi</button>
                <button class="tab-btn ${this.currentReport==='balance-sheet'?'active':''}" data-report="balance-sheet">Neraca</button>
                <button class="tab-btn ${this.currentReport==='cash-flow'?'active':''}" data-report="cash-flow">Arus Kas</button>
                <button class="tab-btn ${this.currentReport==='trial-balance'?'active':''}" data-report="trial-balance">Neraca Saldo</button>
            </div>
            <div id="reportContent"></div>`;

        document.querySelectorAll('[data-report]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentReport = btn.dataset.report;
                document.querySelectorAll('[data-report]').forEach(b=>b.classList.remove('active'));
                btn.classList.add('active');
                this.generateReport();
            });
        });

        document.getElementById('reportPeriod').addEventListener('change', (e) => {
            const custom = e.target.value === 'custom';
            document.getElementById('reportFrom').style.display = custom ? '' : 'none';
            document.getElementById('reportTo').style.display = custom ? '' : 'none';
        });

        document.getElementById('btnGenReport').addEventListener('click', () => this.generateReport());
        this.generateReport();

        // Excel export button
        const btnExcel = document.getElementById('btnExportExcel');
        if (btnExcel) btnExcel.addEventListener('click', () => this.exportAllToExcel());
    },

    getDateRange() {
        const period = document.getElementById('reportPeriod')?.value || 'year';
        if (period === 'month') return App.getCurrentMonthRange();
        if (period === 'year') return App.getCurrentYearRange();
        return { start: document.getElementById('reportFrom').value, end: document.getElementById('reportTo').value };
    },

    async generateReport() {
        const { start, end } = this.getDateRange();
        const container = document.getElementById('reportContent');
        const companyName = await DB.getSetting('companyName') || 'UMKM Saya';
        const periodLabel = `${App.formatDateLong(start)} - ${App.formatDateLong(end)}`;

        try {
            switch (this.currentReport) {
                case 'income-statement': container.innerHTML = await this.renderIncomeStatement(companyName, periodLabel, start, end); break;
                case 'balance-sheet': container.innerHTML = await this.renderBalanceSheet(companyName, periodLabel, start, end); break;
                case 'cash-flow': container.innerHTML = await this.renderCashFlow(companyName, periodLabel, start, end); break;
                case 'trial-balance': container.innerHTML = await this.renderTrialBalance(companyName, periodLabel, start, end); break;
            }
        } catch(e) { container.innerHTML = `<div class="empty-state"><h4>Error</h4><p>${e.message}</p></div>`; }
    },

    async renderIncomeStatement(company, period, start, end) {
        const balances = await DB.getAllAccountBalances(start, end);
        const bArr = Object.values(balances);
        const pendapatan = bArr.filter(a=>a.type==='pendapatan');
        const beban = bArr.filter(a=>a.type==='beban');
        const totalPendapatan = pendapatan.reduce((s,a)=>s+a.balance,0);
        const totalBeban = beban.reduce((s,a)=>s+a.balance,0);
        const laba = totalPendapatan - totalBeban;

        return `<div class="report-container">
            <div class="report-header"><h2>${App.esc(company)}</h2><h3>LAPORAN LABA RUGI</h3><p>${period}</p></div>
            <div class="report-body">
                <div class="report-section"><div class="report-section-title">Pendapatan</div>
                    ${pendapatan.filter(a=>a.balance).map(a=>`<div class="report-line indent"><span>${App.esc(a.code)} - ${App.esc(a.name)}</span><span>${App.formatCurrency(a.balance)}</span></div>`).join('')}
                    <div class="report-line total"><span>Total Pendapatan</span><span>${App.formatCurrency(totalPendapatan)}</span></div></div>
                <div class="report-section"><div class="report-section-title">Beban</div>
                    ${beban.filter(a=>a.balance).map(a=>`<div class="report-line indent"><span>${App.esc(a.code)} - ${App.esc(a.name)}</span><span>${App.formatCurrency(a.balance)}</span></div>`).join('')}
                    <div class="report-line total"><span>Total Beban</span><span>${App.formatCurrency(totalBeban)}</span></div></div>
                <div class="report-line grand-total"><span>${laba>=0?'LABA BERSIH':'RUGI BERSIH'}</span>
                    <span style="color:${laba>=0?'var(--success)':'var(--danger)'}">${App.formatCurrency(Math.abs(laba))}</span></div>
            </div></div>`;
    },

    async renderBalanceSheet(company, period, start, end) {
        const balances = await DB.getAllAccountBalances(start, end);
        const bArr = Object.values(balances);
        const aset = bArr.filter(a=>a.type==='aset');
        const kewajiban = bArr.filter(a=>a.type==='kewajiban');
        const modal = bArr.filter(a=>a.type==='modal');
        const pendapatan = bArr.filter(a=>a.type==='pendapatan');
        const beban = bArr.filter(a=>a.type==='beban');

        const totalAset = aset.reduce((s,a)=>s+a.balance,0);
        const totalKewajiban = kewajiban.reduce((s,a)=>s+a.balance,0);
        const totalModal = modal.reduce((s,a)=>s+a.balance,0);
        const laba = pendapatan.reduce((s,a)=>s+a.balance,0) - beban.reduce((s,a)=>s+a.balance,0);
        const totalKewajibanModal = totalKewajiban + totalModal + laba;
        const isBalanced = Math.abs(totalAset - totalKewajibanModal) < 1;

        return `<div class="report-container">
            <div class="report-header"><h2>${App.esc(company)}</h2><h3>LAPORAN NERACA</h3><p>${period}</p></div>
            <div class="report-body">
                <div class="report-section"><div class="report-section-title">ASET</div>
                    ${aset.filter(a=>a.balance).map(a=>`<div class="report-line indent"><span>${App.esc(a.code)} - ${App.esc(a.name)}</span><span>${App.formatCurrency(a.balance)}</span></div>`).join('')}
                    <div class="report-line total"><span>Total Aset</span><span>${App.formatCurrency(totalAset)}</span></div></div>
                <div class="report-section"><div class="report-section-title">KEWAJIBAN</div>
                    ${kewajiban.filter(a=>a.balance).map(a=>`<div class="report-line indent"><span>${App.esc(a.code)} - ${App.esc(a.name)}</span><span>${App.formatCurrency(a.balance)}</span></div>`).join('')}
                    <div class="report-line total"><span>Total Kewajiban</span><span>${App.formatCurrency(totalKewajiban)}</span></div></div>
                <div class="report-section"><div class="report-section-title">MODAL</div>
                    ${modal.filter(a=>a.balance).map(a=>`<div class="report-line indent"><span>${App.esc(a.code)} - ${App.esc(a.name)}</span><span>${App.formatCurrency(a.balance)}</span></div>`).join('')}
                    <div class="report-line indent"><span>Laba Periode Berjalan</span><span style="color:${laba>=0?'var(--success)':'var(--danger)'}">${App.formatCurrency(laba)}</span></div>
                    <div class="report-line total"><span>Total Modal + Laba</span><span>${App.formatCurrency(totalModal + laba)}</span></div></div>
                <div class="report-line grand-total"><span>Total Kewajiban + Modal</span><span>${App.formatCurrency(totalKewajibanModal)}</span></div>
                <div style="text-align:center;padding:14px;"><span class="badge ${isBalanced?'badge-green':'badge-red'}" style="font-size:0.78rem;padding:6px 14px;">
                    <i class="fas fa-${isBalanced?'check-circle':'exclamation-triangle'}"></i> ${isBalanced?'BALANCE — Neraca Seimbang':'TIDAK BALANCE — Periksa kembali data Anda'}</span></div>
            </div></div>`;
    },

    async renderCashFlow(company, period, start, end) {
        const balances = await DB.getAllAccountBalances(start, end);
        const bArr = Object.values(balances);
        const pendapatan = bArr.filter(a=>a.type==='pendapatan').reduce((s,a)=>s+a.balance,0);
        const beban = bArr.filter(a=>a.type==='beban').reduce((s,a)=>s+a.balance,0);
        const operasional = pendapatan - beban;

        // Cash flow from investing and financing
        const peralatan = bArr.find(a=>a.code==='1600');
        const utangBank = bArr.find(a=>a.code==='2200');
        const modal = bArr.find(a=>a.code==='3100');
        const investasi = -(peralatan?.balance || 0);
        const pendanaan = (utangBank?.balance || 0) + (modal?.balance || 0);
        const totalCashFlow = operasional + investasi + pendanaan;

        return `<div class="report-container">
            <div class="report-header"><h2>${App.esc(company)}</h2><h3>LAPORAN ARUS KAS</h3><p>${period}</p></div>
            <div class="report-body">
                <div class="report-section"><div class="report-section-title">Aktivitas Operasional</div>
                    <div class="report-line indent"><span>Pendapatan</span><span>${App.formatCurrency(pendapatan)}</span></div>
                    <div class="report-line indent"><span>Beban</span><span>(${App.formatCurrency(beban)})</span></div>
                    <div class="report-line total"><span>Arus Kas Operasional</span><span>${App.formatCurrency(operasional)}</span></div></div>
                <div class="report-section"><div class="report-section-title">Aktivitas Investasi</div>
                    <div class="report-line indent"><span>Pembelian Peralatan</span><span>${App.formatCurrency(investasi)}</span></div>
                    <div class="report-line total"><span>Arus Kas Investasi</span><span>${App.formatCurrency(investasi)}</span></div></div>
                <div class="report-section"><div class="report-section-title">Aktivitas Pendanaan</div>
                    <div class="report-line indent"><span>Utang Bank</span><span>${App.formatCurrency(utangBank?.balance||0)}</span></div>
                    <div class="report-line indent"><span>Modal Pemilik</span><span>${App.formatCurrency(modal?.balance||0)}</span></div>
                    <div class="report-line total"><span>Arus Kas Pendanaan</span><span>${App.formatCurrency(pendanaan)}</span></div></div>
                <div class="report-line grand-total"><span>KENAIKAN (PENURUNAN) KAS</span><span style="color:${totalCashFlow>=0?'var(--success)':'var(--danger)'}">${App.formatCurrency(totalCashFlow)}</span></div>
            </div></div>`;
    },

    async renderTrialBalance(company, period, start, end) {
        const balances = await DB.getAllAccountBalances(start, end);
        const bArr = Object.values(balances).filter(a=>a.totalDebit||a.totalCredit).sort((a,b)=>(a.code||'').localeCompare(b.code||''));
        const totalD = bArr.reduce((s,a)=>s+a.totalDebit,0);
        const totalC = bArr.reduce((s,a)=>s+a.totalCredit,0);
        const isBalanced = Math.abs(totalD-totalC) < 1;

        return `<div class="report-container">
            <div class="report-header"><h2>${App.esc(company)}</h2><h3>NERACA SALDO (Trial Balance)</h3><p>${period}</p></div>
            <div class="report-body"><div class="table-container">
                <table class="table"><thead><tr><th>Kode</th><th>Nama Akun</th><th>Tipe</th><th class="text-right">Debit</th><th class="text-right">Kredit</th></tr></thead>
                <tbody>${bArr.map(a=>`<tr><td>${App.esc(a.code)}</td><td>${App.esc(a.name)}</td><td>${App.getTypeBadge(a.type)}</td>
                    <td class="text-right">${a.normalBalance==='debit'?App.formatCurrency(a.balance):'-'}</td>
                    <td class="text-right">${a.normalBalance==='kredit'?App.formatCurrency(a.balance):'-'}</td></tr>`).join('')}</tbody>
                <tfoot><tr><td colspan="3"><strong>TOTAL</strong></td>
                    <td class="text-right"><strong>${App.formatCurrency(bArr.filter(a=>a.normalBalance==='debit').reduce((s,a)=>s+a.balance,0))}</strong></td>
                    <td class="text-right"><strong>${App.formatCurrency(bArr.filter(a=>a.normalBalance==='kredit').reduce((s,a)=>s+a.balance,0))}</strong></td></tr></tfoot></table>
                <div style="text-align:center;padding:14px;"><span class="badge ${isBalanced?'badge-green':'badge-red'}" style="font-size:0.78rem;padding:6px 14px;">
                    <i class="fas fa-${isBalanced?'check-circle':'exclamation-triangle'}"></i> ${isBalanced?'BALANCE — Debit = Kredit':'TIDAK BALANCE'}</span></div>
            </div></div></div>`;
    },

    async exportAllToExcel() {
        if (typeof XLSX === 'undefined') {
            App.toast('Library Excel belum dimuat. Periksa koneksi internet.', 'error');
            return;
        }
        try {
            App.toast('Menyiapkan file Excel...', 'info');
            const { start, end } = this.getDateRange();
            const [incomeData, expenseData, inventoryData, cashData] = await Promise.all([
                DB.getAll('income'),
                DB.getAll('expenses'),
                DB.getAll('inventory'),
                DB.getAll('cash')
            ]);

            const wb = XLSX.utils.book_new();
            const company = await DB.getSetting('companyName') || 'UMKM Saya';
            const periodLabel = `${start} - ${end}`;

            // Filter by date range
            const inRange = (d) => { if (!d) return false; return d >= start && d <= end; };
            const incFiltered = incomeData.filter(r => inRange(r.date));
            const expFiltered = expenseData.filter(r => inRange(r.date));

            // Sheet 1: Pemasukan
            const incRows = [['Pemasukan \u2014 ' + company, '', '', '', ''], ['Periode: ' + periodLabel, '', '', '', ''], [],
                ['Tanggal', 'Keterangan', 'Kategori', 'Akun', 'Jumlah (Rp)'],
                ...incFiltered.map(r => [r.date, r.description, r.category || '', r.accountName || '', r.amount || 0]),
                [], ['TOTAL', '', '', '', incFiltered.reduce((s, r) => s + (r.amount || 0), 0)]
            ];
            const wsInc = XLSX.utils.aoa_to_sheet(incRows);
            wsInc['!cols'] = [{wch:14},{wch:30},{wch:18},{wch:20},{wch:18}];
            XLSX.utils.book_append_sheet(wb, wsInc, 'Pemasukan');

            // Sheet 2: Pengeluaran
            const expRows = [['Pengeluaran \u2014 ' + company, '', '', '', ''], ['Periode: ' + periodLabel, '', '', '', ''], [],
                ['Tanggal', 'Keterangan', 'Kategori', 'Akun', 'Jumlah (Rp)'],
                ...expFiltered.map(r => [r.date, r.description, r.category || '', r.accountName || '', r.amount || 0]),
                [], ['TOTAL', '', '', '', expFiltered.reduce((s, r) => s + (r.amount || 0), 0)]
            ];
            const wsExp = XLSX.utils.aoa_to_sheet(expRows);
            wsExp['!cols'] = [{wch:14},{wch:30},{wch:18},{wch:20},{wch:18}];
            XLSX.utils.book_append_sheet(wb, wsExp, 'Pengeluaran');

            // Sheet 3: Laba Rugi
            const totalInc = incFiltered.reduce((s, r) => s + (r.amount || 0), 0);
            const totalExp = expFiltered.reduce((s, r) => s + (r.amount || 0), 0);
            const laba = totalInc - totalExp;
            const lrRows = [['LAPORAN LABA RUGI', '', ''], [company, '', ''], ['Periode: ' + periodLabel, '', ''], [],
                ['Keterangan', '', 'Jumlah (Rp)'],
                ['PENDAPATAN', '', ''],
                ['Total Pendapatan', '', totalInc],
                ['', '', ''],
                ['BEBAN', '', ''],
                ['Total Beban', '', totalExp],
                ['', '', ''],
                [laba >= 0 ? 'LABA BERSIH' : 'RUGI BERSIH', '', Math.abs(laba)]
            ];
            const wsLR = XLSX.utils.aoa_to_sheet(lrRows);
            wsLR['!cols'] = [{wch:30},{wch:10},{wch:20}];
            XLSX.utils.book_append_sheet(wb, wsLR, 'Laba Rugi');

            // Sheet 4: Stok Barang
            const stkRows = [['DATA STOK BARANG \u2014 ' + company, '', '', '', '', '', ''], [],
                ['Nama Barang', 'SKU', 'Barcode', 'Kategori', 'Harga Beli', 'Harga Jual', 'Stok', 'Min Stok', 'Satuan'],
                ...inventoryData.map(r => [r.name || '', r.sku || '', r.barcode || '', r.category || '', r.buyPrice || 0, r.sellPrice || 0, r.stock || 0, r.minStock || 0, r.unit || 'pcs'])
            ];
            const wsStk = XLSX.utils.aoa_to_sheet(stkRows);
            wsStk['!cols'] = [{wch:25},{wch:14},{wch:14},{wch:14},{wch:16},{wch:16},{wch:10},{wch:10},{wch:10}];
            XLSX.utils.book_append_sheet(wb, wsStk, 'Stok Barang');

            // Sheet 5: Riwayat Kas
            const cashRows = [['RIWAYAT KAS \u2014 ' + company, '', '', ''], [],
                ['Tanggal', 'Keterangan', 'Tipe', 'Jumlah (Rp)'],
                ...cashData.map(r => [r.date, r.description, r.type === 'masuk' ? 'Masuk' : 'Keluar', r.amount || 0])
            ];
            const wsCash = XLSX.utils.aoa_to_sheet(cashRows);
            wsCash['!cols'] = [{wch:14},{wch:30},{wch:12},{wch:18}];
            XLSX.utils.book_append_sheet(wb, wsCash, 'Riwayat Kas');

            // Generate file
            const filename = `Laporan_${company.replace(/\s+/g,'_')}_${start}_sd_${end}.xlsx`;
            XLSX.writeFile(wb, filename);
            App.toast('File Excel berhasil diunduh!', 'success');

        } catch (err) {
            console.error('Excel export error:', err);
            App.toast('Gagal membuat file Excel: ' + err.message, 'error');
        }
    }
};
