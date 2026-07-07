/* ============================================================
   LEDGER MODULE - Buku Besar (General Ledger)
   ============================================================ */
const Ledger = {
    selectedAccountId: null,

    async init() {},
    async refresh() { this.render(); },

    async render() {
        const page = document.getElementById('page-ledger');
        const accounts = await DB.getAll('accounts');
        const sorted = [...accounts].sort((a,b)=>(a.code||'').localeCompare(b.code||''));

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-book-open"></i></div><h2>Buku Besar</h2></div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-calendar"></i> Periode:</label>
                <input type="date" class="form-control" id="ledgerFrom"><span class="text-gray">s/d</span>
                <input type="date" class="form-control" id="ledgerTo">
            </div>
            <h4 style="margin-bottom:12px;color:var(--gray-700)"><i class="fas fa-layer-group" style="color:var(--primary-light)"></i> Pilih Akun</h4>
            <div class="ledger-accounts-grid">${sorted.map(a=>`
                <div class="ledger-account-card${this.selectedAccountId===a.id?' selected':''}" data-type="${a.type}" data-id="${a.id}">
                    <div class="ledger-account-icon"><i class="${App.getTypeIcon(a.type)}"></i></div>
                    <div class="ledger-account-info"><div class="ledger-account-name">${App.esc(a.name)}</div>
                        <div class="ledger-account-code">${a.code} • ${App.getTypeLabel(a.type)}</div></div>
                </div>`).join('')}</div>
            <div id="ledgerDetail"></div>`;

        document.querySelectorAll('.ledger-account-card').forEach(card => {
            card.addEventListener('click', () => {
                this.selectedAccountId = parseInt(card.dataset.id);
                document.querySelectorAll('.ledger-account-card').forEach(c=>c.classList.remove('selected'));
                card.classList.add('selected');
                this.renderLedgerDetail();
            });
        });

        if (this.selectedAccountId) this.renderLedgerDetail();
    },

    async renderLedgerDetail() {
        const container = document.getElementById('ledgerDetail');
        if (!this.selectedAccountId || !container) return;

        const account = await DB.get('accounts', this.selectedAccountId);
        if (!account) return;

        let journals = await DB.getAll('journals');
        const from = document.getElementById('ledgerFrom')?.value;
        const to = document.getElementById('ledgerTo')?.value;
        if (from) journals = journals.filter(j => j.date >= from);
        if (to) journals = journals.filter(j => j.date <= to);

        // Filter entries for this account
        const entries = [];
        journals.sort((a,b) => a.date.localeCompare(b.date)).forEach(j => {
            (j.entries||[]).forEach(e => {
                if (e.accountId === this.selectedAccountId) {
                    entries.push({ date:j.date, reference:j.reference, description:j.description, debit:e.debit||0, credit:e.credit||0 });
                }
            });
        });

        // Calculate running balance
        let balance = 0;
        const rows = entries.map(e => {
            if (account.normalBalance === 'debit') balance += e.debit - e.credit;
            else balance += e.credit - e.debit;
            return { ...e, balance };
        });

        container.innerHTML = `
            <div class="card mt-2">
                <div class="card-header">
                    <h3><i class="fas fa-book-open"></i> Buku Besar: ${App.esc(account.code)} - ${App.esc(account.name)}</h3>
                    <span class="badge badge-blue">${App.getTypeLabel(account.type)} / ${account.normalBalance==='debit'?'Debit':'Kredit'}</span>
                </div>
                <div class="card-body no-padding"><div class="table-container">
                    ${rows.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-book-open"></i></div><h4>Belum Ada Transaksi</h4><p>Tidak ada jurnal untuk akun ini</p></div>`:
                    `<table class="table"><thead><tr><th>Tanggal</th><th>Referensi</th><th>Keterangan</th>
                        <th class="text-right">Debit</th><th class="text-right">Kredit</th><th class="text-right">Saldo</th></tr></thead>
                    <tbody>${rows.map(r=>`<tr><td>${App.formatDate(r.date)}</td>
                        <td><span class="badge badge-blue">${App.esc(r.reference)}</span></td>
                        <td>${App.esc(r.description)}</td>
                        <td class="text-right">${r.debit?App.formatCurrency(r.debit):'-'}</td>
                        <td class="text-right">${r.credit?App.formatCurrency(r.credit):'-'}</td>
                        <td class="text-right text-bold">${App.formatCurrency(r.balance)}</td></tr>`).join('')}</tbody>
                    <tfoot><tr><td colspan="3"><strong>TOTAL</strong></td>
                        <td class="text-right"><strong>${App.formatCurrency(rows.reduce((s,r)=>s+r.debit,0))}</strong></td>
                        <td class="text-right"><strong>${App.formatCurrency(rows.reduce((s,r)=>s+r.credit,0))}</strong></td>
                        <td class="text-right"><strong>${App.formatCurrency(balance)}</strong></td></tr></tfoot></table>`}
                </div></div></div>`;
    }
};
