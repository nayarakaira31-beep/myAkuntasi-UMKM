/* ============================================================
   DASHBOARD MODULE - Owner Dashboard + Real-time Summary
   ============================================================ */

const Dashboard = {
    chartInstance: null,
    doughnutInstance: null,

    async init() {},

    async refresh() {
        const page = document.getElementById('page-dashboard');
        const [
            incomeData, expenseData, cashData, debtData, inventoryData, salesData
        ] = await Promise.all([
            DB.getAll('income'), DB.getAll('expenses'), DB.getAll('cash'),
            DB.getAll('debts'), DB.getAll('inventory'),
            DB.getAll('sales').catch(() => [])
        ]);

        const user = (typeof Auth !== 'undefined') ? Auth.getUser() : null;
        const companyName = await DB.getSetting('companyName') || user?.businessName || user?.name || 'UMKM Saya';

        // Current month data
        const now = new Date();
        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

        const inMonth = (arr, s, e) => arr.filter(r => r.date >= s && r.date <= (e || now.toISOString().split('T')[0]));

        const thisMonthIncome = inMonth(incomeData, thisMonthStart);
        const lastMonthIncome = inMonth(incomeData, lastMonthStart, lastMonthEnd);
        const thisMonthExp = inMonth(expenseData, thisMonthStart);
        const lastMonthExp = inMonth(expenseData, lastMonthStart, lastMonthEnd);

        const totalIncome = incomeData.reduce((s, i) => s + (i.amount || 0), 0);
        const totalExpense = expenseData.reduce((s, i) => s + (i.amount || 0), 0);
        const netProfit = totalIncome - totalExpense;
        const totalTransactions = incomeData.length + expenseData.length;
        const cashBalance = cashData.reduce((s, c) => s + (c.type === 'masuk' ? c.amount : -c.amount), 0);
        const totalHutang = debtData.filter(d => d.type === 'hutang').reduce((s, d) => s + ((d.amount || 0) - (d.paid || 0)), 0);
        const totalPiutang = debtData.filter(d => d.type === 'piutang').reduce((s, d) => s + ((d.amount || 0) - (d.paid || 0)), 0);
        const lowStockItems = inventoryData.filter(i => i.stock <= (i.minStock || 0));

        // Monthly change percentages
        const thisMI = thisMonthIncome.reduce((s, r) => s + (r.amount || 0), 0);
        const lastMI = lastMonthIncome.reduce((s, r) => s + (r.amount || 0), 0);
        const thisME = thisMonthExp.reduce((s, r) => s + (r.amount || 0), 0);
        const lastME = lastMonthExp.reduce((s, r) => s + (r.amount || 0), 0);
        const pctIncome = lastMI > 0 ? ((thisMI - lastMI) / lastMI * 100).toFixed(1) : 0;
        const pctExp = lastME > 0 ? ((thisME - lastME) / lastME * 100).toFixed(1) : 0;

        // Gross margin & net margin
        const grossMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : 0;

        // Top 5 produk terlaris dari data penjualan kasir
        const productSales = {};
        salesData.forEach(sale => {
            if (sale.items) {
                (typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items).forEach(item => {
                    if (!productSales[item.name]) productSales[item.name] = { qty: 0, revenue: 0 };
                    productSales[item.name].qty += (item.qty || item.quantity || 1);
                    productSales[item.name].revenue += ((item.qty || item.quantity || 1) * (item.sellPrice || item.price || 0));
                });
            }
        });
        const topProducts = Object.entries(productSales)
            .sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);

        // 6-month trend data
        const months = [];
        const incTrend = [];
        const expTrend = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const ms = d.toISOString().split('T')[0];
            const me = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
            months.push(d.toLocaleDateString('id-ID', { month: 'short' }));
            incTrend.push(inMonth(incomeData, ms, me).reduce((s, r) => s + (r.amount || 0), 0));
            expTrend.push(inMonth(expenseData, ms, me).reduce((s, r) => s + (r.amount || 0), 0));
        }

        // Recent transactions
        const recentItems = [
            ...incomeData.map(i => ({ ...i, _type: 'income' })),
            ...expenseData.map(i => ({ ...i, _type: 'expense' }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

        const changeTag = (pct, inverse = false) => {
            const n = parseFloat(pct);
            const up = inverse ? n < 0 : n >= 0;
            if (n === 0) return `<span class="owner-metric-change change-neutral">= Sama</span>`;
            return `<span class="owner-metric-change ${up ? 'change-up' : 'change-down'}"><i class="fas fa-arrow-${n >= 0 ? 'up' : 'down'}"></i> ${Math.abs(n)}%</span>`;
        };

        page.innerHTML = `
            <!-- Owner Hero -->
            <div class="owner-hero">
                <div class="owner-hero-name"><i class="fas fa-store"></i> ${App.esc(companyName)}</div>
                <div class="owner-hero-sub">${user ? App.esc(user.email) : ''}</div>
                <div class="owner-hero-date">Dashboard Pemilik &bull; ${new Date().toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</div>
            </div>

            <!-- Low Stock Alert -->
            ${lowStockItems.length > 0 ? `
            <div class="alert-stock-card">
                <div class="alert-stock-header"><i class="fas fa-exclamation-triangle"></i> Peringatan Stok Kritis (${lowStockItems.length} barang)</div>
                ${lowStockItems.slice(0, 5).map(i => `
                    <div class="alert-stock-item">
                        <span class="alert-stock-name">${App.esc(i.name)}</span>
                        <span class="alert-stock-qty">Stok: ${i.stock} / Min: ${i.minStock || 0}</span>
                    </div>
                `).join('')}
                ${lowStockItems.length > 5 ? `<div style="font-size:0.72rem;color:#B45309;margin-top:6px;">+${lowStockItems.length - 5} barang lainnya...</div>` : ''}
            </div>` : ''}

            <!-- KPI Metrics -->
            <div class="owner-metrics-grid">
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:var(--success-light);color:var(--success);"><i class="fas fa-arrow-down"></i></div>
                    <div class="owner-metric-value">${App.formatCurrency(thisMI)}</div>
                    <div class="owner-metric-label">Pemasukan Bulan Ini</div>
                    ${changeTag(pctIncome)}
                </div>
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:var(--danger-light);color:var(--danger);"><i class="fas fa-arrow-up"></i></div>
                    <div class="owner-metric-value">${App.formatCurrency(thisME)}</div>
                    <div class="owner-metric-label">Pengeluaran Bulan Ini</div>
                    ${changeTag(pctExp, true)}
                </div>
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:var(--primary-bg);color:var(--primary);"><i class="fas fa-percentage"></i></div>
                    <div class="owner-metric-value">${grossMargin}%</div>
                    <div class="owner-metric-label">Margin Keuntungan</div>
                    <span class="owner-metric-change ${parseFloat(grossMargin) >= 20 ? 'change-up' : 'change-down'}">${parseFloat(grossMargin) >= 20 ? 'Sehat' : 'Perlu Perhatian'}</span>
                </div>
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:#EDE9FE;color:#7C3AED;"><i class="fas fa-coins"></i></div>
                    <div class="owner-metric-value">${App.formatCurrency(cashBalance)}</div>
                    <div class="owner-metric-label">Saldo Kas</div>
                    <span class="owner-metric-change ${cashBalance >= 0 ? 'change-up' : 'change-down'}">${cashBalance >= 0 ? 'Positif' : 'Negatif'}</span>
                </div>
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:var(--danger-light);color:var(--danger);"><i class="fas fa-file-invoice"></i></div>
                    <div class="owner-metric-value">${App.formatCurrency(totalHutang)}</div>
                    <div class="owner-metric-label">Total Hutang</div>
                </div>
                <div class="owner-metric-card">
                    <div class="owner-metric-icon" style="background:var(--success-light);color:var(--success);"><i class="fas fa-handshake"></i></div>
                    <div class="owner-metric-value">${App.formatCurrency(totalPiutang)}</div>
                    <div class="owner-metric-label">Total Piutang</div>
                </div>
            </div>

            <!-- Charts Row -->
            <div class="grid-2-col" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-chart-line"></i> Tren 6 Bulan</h3></div>
                    <div class="card-body">
                        <div class="chart-container" style="height:200px;"><canvas id="trendChart"></canvas></div>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-trophy"></i> Top Produk Terlaris</h3></div>
                    <div class="card-body no-padding">
                        ${topProducts.length > 0 ? `
                        <div class="top-products-list" style="padding:14px;">
                            ${topProducts.map(([name, stats], idx) => `
                                <div class="top-product-item">
                                    <div class="top-product-rank rank-${idx + 1}">${idx + 1}</div>
                                    <div class="top-product-info">
                                        <div class="top-product-name">${App.esc(name)}</div>
                                        <div class="top-product-sold">${App.formatNumber(stats.qty)} terjual</div>
                                    </div>
                                    <div class="top-product-revenue">${App.formatCurrency(stats.revenue)}</div>
                                </div>
                            `).join('')}
                        </div>` : `<div class="empty-state" style="padding:30px;"><div class="empty-state-icon"><i class="fas fa-trophy"></i></div><p>Belum ada data penjualan kasir</p></div>`}
                    </div>
                </div>
            </div>

            <!-- Summary Cards -->
            <div class="summary-grid stagger">
                <div class="summary-card card-green">
                    <div class="summary-icon"><i class="fas fa-arrow-down"></i></div>
                    <div class="summary-content">
                        <div class="summary-label">Total Pemasukan</div>
                        <div class="summary-value">${App.formatCurrency(totalIncome)}</div>
                    </div>
                </div>
                <div class="summary-card card-red">
                    <div class="summary-icon"><i class="fas fa-arrow-up"></i></div>
                    <div class="summary-content">
                        <div class="summary-label">Total Pengeluaran</div>
                        <div class="summary-value">${App.formatCurrency(totalExpense)}</div>
                    </div>
                </div>
                <div class="summary-card card-blue">
                    <div class="summary-icon"><i class="fas fa-chart-line"></i></div>
                    <div class="summary-content">
                        <div class="summary-label">Laba Bersih</div>
                        <div class="summary-value">${App.formatCurrency(netProfit)}</div>
                        <div class="summary-change ${netProfit >= 0 ? 'positive' : 'negative'}">
                            <i class="fas fa-${netProfit >= 0 ? 'arrow-up' : 'arrow-down'}"></i>
                            ${netProfit >= 0 ? 'Laba' : 'Rugi'}
                        </div>
                    </div>
                </div>
                <div class="summary-card card-purple">
                    <div class="summary-icon"><i class="fas fa-receipt"></i></div>
                    <div class="summary-content">
                        <div class="summary-label">Total Transaksi</div>
                        <div class="summary-value">${App.formatNumber(totalTransactions)}</div>
                    </div>
                </div>
            </div>

            <!-- Recent Transactions -->
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-clock-rotate-left"></i> Transaksi Terakhir</h3>
                    <button class="btn btn-ghost btn-sm" onclick="App.navigateTo('income')">Lihat Semua</button>
                </div>
                <div class="card-body no-padding">
                    ${recentItems.length > 0 ? `<div class="table-container"><table class="table">
                        <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Tipe</th><th class="text-right">Jumlah</th></tr></thead>
                        <tbody>${recentItems.map(r => `<tr>
                            <td>${App.formatDate(r.date)}</td>
                            <td>${App.esc(r.description || '-')}</td>
                            <td><span class="badge ${r._type === 'income' ? 'badge-green' : 'badge-red'}">${r._type === 'income' ? 'Masuk' : 'Keluar'}</span></td>
                            <td class="text-right text-bold" style="color:${r._type === 'income' ? 'var(--success)' : 'var(--danger)'}">${App.formatCurrency(r.amount || 0)}</td>
                        </tr>`).join('')}</tbody>
                    </table></div>` : `<div class="empty-state" style="padding:30px;"><div class="empty-state-icon"><i class="fas fa-inbox"></i></div><p>Belum ada transaksi</p></div>`}
                </div>
            </div>
        `;

        // Destroy old charts
        if (this.chartInstance) { this.chartInstance.destroy(); this.chartInstance = null; }
        if (this.doughnutInstance) { this.doughnutInstance.destroy(); this.doughnutInstance = null; }

        // Trend chart
        const trendCtx = document.getElementById('trendChart');
        if (trendCtx && typeof Chart !== 'undefined') {
            this.chartInstance = new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: months,
                    datasets: [
                        {
                            label: 'Pemasukan',
                            data: incTrend,
                            borderColor: '#10B981',
                            backgroundColor: 'rgba(16,185,129,0.1)',
                            tension: 0.4, fill: true, pointRadius: 4, pointBackgroundColor: '#10B981'
                        },
                        {
                            label: 'Pengeluaran',
                            data: expTrend,
                            borderColor: '#EF4444',
                            backgroundColor: 'rgba(239,68,68,0.07)',
                            tension: 0.4, fill: true, pointRadius: 4, pointBackgroundColor: '#EF4444'
                        }
                    ]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { labels: { font: { size: 10 }, boxWidth: 10 } } },
                    scales: {
                        x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                        y: { ticks: { font: { size: 10 }, callback: v => 'Rp' + (v >= 1000000 ? (v/1000000).toFixed(0)+'jt' : v >= 1000 ? (v/1000).toFixed(0)+'rb' : v) } }
                    }
                }
            });
        }

        // Responsive grid for mobile
        const grid2 = page.querySelector('.grid-2-col');
        if (grid2 && window.innerWidth < 768) {
            grid2.style.gridTemplateColumns = '1fr';
        }
    }
};
