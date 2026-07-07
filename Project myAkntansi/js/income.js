/* ============================================================
   INCOME MODULE - Pemasukan
   ============================================================ */
const Income = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('income'); this.render(); },

    render() {
        const page = document.getElementById('page-income');
        const sorted = [...this.data].sort((a,b) => new Date(b.date)-new Date(a.date));
        const total = this.data.reduce((s,i) => s+(i.amount||0), 0);

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-arrow-down"></i></div><h2>Pemasukan</h2></div>
                <div class="page-header-actions">
                    <button class="btn btn-primary" id="btnAddIncome"><i class="fas fa-plus"></i> Tambah Pemasukan</button>
                </div>
            </div>
            <div class="summary-grid stagger">
                <div class="summary-card card-green"><div class="summary-icon"><i class="fas fa-wallet"></i></div>
                    <div class="summary-content"><div class="summary-label">Total Pemasukan</div><div class="summary-value">${App.formatCurrency(total)}</div></div>
                </div>
                <div class="summary-card card-blue"><div class="summary-icon"><i class="fas fa-receipt"></i></div>
                    <div class="summary-content"><div class="summary-label">Jumlah Transaksi</div><div class="summary-value">${this.data.length}</div></div>
                </div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-calendar"></i> Periode:</label>
                <input type="date" class="form-control" id="incDateFrom">
                <span class="text-gray">s/d</span>
                <input type="date" class="form-control" id="incDateTo">
                <select class="form-control" id="incCatFilter"><option value="">Semua Kategori</option>
                    <option>Penjualan</option><option>Jasa</option><option>Lainnya</option></select>
                <button class="btn btn-sm btn-primary" id="btnFilterInc"><i class="fas fa-search"></i> Filter</button>
                <button class="btn btn-sm btn-ghost" id="btnResetInc"><i class="fas fa-undo"></i></button>
            </div>
            <div class="card"><div class="card-body no-padding"><div class="table-container">
                ${sorted.length === 0 ? `<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-arrow-down"></i></div><h4>Belum Ada Pemasukan</h4><p>Catat pemasukan pertama Anda</p></div>` :
                `<table class="table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Metode</th><th class="text-right">Jumlah</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(i => `<tr><td>${App.formatDate(i.date)}</td><td>${App.esc(i.description)}</td><td><span class="badge badge-green">${App.esc(i.category||'-')}</span></td><td>${App.esc(i.paymentMethod||'-')}</td>
                <td class="text-right text-bold" style="color:var(--success)">${App.formatCurrency(i.amount)}</td>
                <td class="text-center"><div class="actions"><button class="btn btn-sm btn-ghost btn-icon-only" onclick="Income.edit(${i.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger btn-icon-only" onclick="Income.del(${i.id})"><i class="fas fa-trash-alt"></i></button></div></td></tr>`).join('')}</tbody>
                <tfoot><tr><td colspan="4" class="text-right"><strong>TOTAL</strong></td><td class="text-right"><strong>${App.formatCurrency(total)}</strong></td><td></td></tr></tfoot></table>`}
            </div></div></div>`;

        document.getElementById('btnAddIncome').addEventListener('click', () => this.showForm());
        document.getElementById('btnFilterInc').addEventListener('click', () => this.filter());
        document.getElementById('btnResetInc').addEventListener('click', () => this.refresh());
    },

    async filter() {
        const from = document.getElementById('incDateFrom').value;
        const to = document.getElementById('incDateTo').value;
        const cat = document.getElementById('incCatFilter').value;
        let data = from && to ? await DB.getByDateRange('income', from, to) : await DB.getAll('income');
        if (cat) data = data.filter(d => d.category === cat);
        this.data = data; this.render();
    },

    showForm(item = null) {
        const isEdit = !!item;
        const today = new Date().toISOString().split('T')[0];
        const body = `<form id="incForm">
            <div class="form-row"><div class="form-group"><label class="form-label">Tanggal <span class="required">*</span></label>
                <input type="date" class="form-control" id="incDate" value="${isEdit?item.date:today}" required></div>
            <div class="form-group"><label class="form-label">Kategori</label>
                <select class="form-control" id="incCat"><option value="Penjualan" ${isEdit&&item.category==='Penjualan'?'selected':''}>Penjualan</option>
                <option value="Jasa" ${isEdit&&item.category==='Jasa'?'selected':''}>Jasa</option>
                <option value="Lainnya" ${isEdit&&item.category==='Lainnya'?'selected':''}>Lainnya</option></select></div></div>
            <div class="form-group"><label class="form-label">Keterangan <span class="required">*</span></label>
                <input type="text" class="form-control" id="incDesc" value="${isEdit?App.esc(item.description):''}" placeholder="Deskripsi pemasukan" required></div>
            <div class="form-row"><div class="form-group"><label class="form-label">Jumlah (Rp) <span class="required">*</span></label>
                <input type="number" class="form-control" id="incAmount" value="${isEdit?item.amount:''}" placeholder="0" min="1" required></div>
            <div class="form-group"><label class="form-label">Metode Pembayaran</label>
                <select class="form-control" id="incMethod"><option value="Tunai" ${isEdit&&item.paymentMethod==='Tunai'?'selected':''}>Tunai</option>
                <option value="Transfer" ${isEdit&&item.paymentMethod==='Transfer'?'selected':''}>Transfer Bank</option>
                <option value="E-Wallet" ${isEdit&&item.paymentMethod==='E-Wallet'?'selected':''}>E-Wallet</option></select></div></div></form>`;
        const footer = `<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnSaveInc"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isEdit?'edit':'plus-circle'}"></i> ${isEdit?'Edit':'Tambah'} Pemasukan`, body, footer);
        document.getElementById('btnSaveInc').addEventListener('click', () => this.save(isEdit?item.id:null));
    },

    async save(id) {
        const data = { date: document.getElementById('incDate').value, description: document.getElementById('incDesc').value.trim(),
            category: document.getElementById('incCat').value, amount: parseFloat(document.getElementById('incAmount').value)||0,
            paymentMethod: document.getElementById('incMethod').value };
        if (!data.date||!data.description||!data.amount) { App.toast('Lengkapi semua field wajib.','warning'); return; }
        try {
            if (id) { data.id = id; await DB.put('income', data); } else { await DB.add('income', data); }
            App.hideModal(); App.toast(id?'Pemasukan diupdate!':'Pemasukan ditambahkan!','success'); await this.refresh();
        } catch(e) { App.toast('Gagal simpan: '+e.message,'error'); }
    },

    async edit(id) { const item = await DB.get('income', id); if(item) this.showForm(item); },
    async del(id) { App.confirm('Hapus pemasukan ini?', async()=>{ await DB.delete('income',id); App.toast('Dihapus!','success'); await this.refresh(); }); }
};
