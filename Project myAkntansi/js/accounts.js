/* ============================================================
   ACCOUNTS MODULE - Daftar Akun (Chart of Accounts)
   ============================================================ */
const Accounts = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('accounts'); this.render(); },

    render() {
        const page = document.getElementById('page-accounts');
        const sorted = [...this.data].sort((a,b) => (a.code||'').localeCompare(b.code||''));
        const types = ['aset','kewajiban','modal','pendapatan','beban'];
        const typeCounts = {};
        types.forEach(t => typeCounts[t] = this.data.filter(a => a.type === t).length);

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-layer-group"></i></div><h2>Daftar Akun</h2></div>
                <div class="page-header-actions"><button class="btn btn-primary" id="btnAddAccount"><i class="fas fa-plus"></i> Tambah Akun</button></div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-filter"></i> Tipe:</label>
                <select class="form-control" id="accTypeFilter"><option value="">Semua (${this.data.length})</option>
                    ${types.map(t => `<option value="${t}">${App.getTypeLabel(t)} (${typeCounts[t]})</option>`).join('')}</select>
                <label><i class="fas fa-search"></i></label>
                <input type="text" class="form-control" id="accSearch" placeholder="Cari akun..." style="max-width:200px">
                <button class="btn btn-sm btn-primary" id="btnFilterAcc"><i class="fas fa-search"></i></button>
                <button class="btn btn-sm btn-ghost" id="btnResetAcc"><i class="fas fa-undo"></i></button>
            </div>
            <div class="card"><div class="card-body no-padding"><div class="table-container">
                ${sorted.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-layer-group"></i></div><h4>Belum Ada Akun</h4><p>Tambahkan akun pertama Anda</p></div>`:
                `<table class="table"><thead><tr><th style="width:80px">Kode</th><th>Nama Akun</th><th>Tipe</th><th>Saldo Normal</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(a => `<tr>
                    <td><span class="badge badge-blue">${App.esc(a.code)}</span></td>
                    <td><div style="display:flex;align-items:center;gap:8px;"><i class="${App.getTypeIcon(a.type)}" style="color:var(--primary-light);font-size:0.82rem;"></i><strong>${App.esc(a.name)}</strong></div></td>
                    <td>${App.getTypeBadge(a.type)}</td>
                    <td><span class="badge ${a.normalBalance==='debit'?'badge-blue':'badge-green'}">${a.normalBalance==='debit'?'Debit':'Kredit'}</span></td>
                    <td class="text-center"><div class="actions">
                        <button class="btn btn-sm btn-ghost btn-icon-only" onclick="Accounts.edit(${a.id})"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger btn-icon-only" onclick="Accounts.del(${a.id})"><i class="fas fa-trash-alt"></i></button>
                    </div></td></tr>`).join('')}</tbody></table>`}
            </div></div></div>`;

        document.getElementById('btnAddAccount').addEventListener('click', () => this.showForm());
        document.getElementById('btnFilterAcc').addEventListener('click', () => this.filter());
        document.getElementById('btnResetAcc').addEventListener('click', () => this.refresh());
        document.getElementById('accSearch').addEventListener('keyup', e => { if(e.key==='Enter') this.filter(); });
    },

    async filter() {
        const type = document.getElementById('accTypeFilter').value;
        const q = document.getElementById('accSearch').value.toLowerCase().trim();
        let data = await DB.getAll('accounts');
        if (type) data = data.filter(a => a.type === type);
        if (q) data = data.filter(a => (a.name||'').toLowerCase().includes(q) || (a.code||'').includes(q));
        this.data = data; this.render();
    },

    showForm(item = null) {
        const isEdit = !!item;
        const body = `<form>
            <div class="form-row"><div class="form-group"><label class="form-label">Kode Akun <span class="required">*</span></label>
                <input type="text" class="form-control" id="accCode" value="${isEdit?App.esc(item.code):''}" placeholder="1100" required></div>
            <div class="form-group"><label class="form-label">Tipe Akun <span class="required">*</span></label>
                <select class="form-control" id="accType"><option value="aset"${isEdit&&item.type==='aset'?' selected':''}>Aset</option>
                <option value="kewajiban"${isEdit&&item.type==='kewajiban'?' selected':''}>Kewajiban</option>
                <option value="modal"${isEdit&&item.type==='modal'?' selected':''}>Modal</option>
                <option value="pendapatan"${isEdit&&item.type==='pendapatan'?' selected':''}>Pendapatan</option>
                <option value="beban"${isEdit&&item.type==='beban'?' selected':''}>Beban</option></select></div></div>
            <div class="form-group"><label class="form-label">Nama Akun <span class="required">*</span></label>
                <input type="text" class="form-control" id="accName" value="${isEdit?App.esc(item.name):''}" placeholder="Nama akun" required></div>
            <div class="form-group"><label class="form-label">Saldo Normal</label>
                <select class="form-control" id="accNormal"><option value="debit"${isEdit&&item.normalBalance==='debit'?' selected':''}>Debit</option>
                <option value="kredit"${isEdit&&item.normalBalance==='kredit'?' selected':''}>Kredit</option></select></div></form>`;
        const footer = `<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnSaveAcc"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isEdit?'edit':'plus-circle'}"></i> ${isEdit?'Edit':'Tambah'} Akun`, body, footer);

        // Auto-select normal balance
        document.getElementById('accType').addEventListener('change', (e) => {
            const nb = ['aset','beban'].includes(e.target.value) ? 'debit' : 'kredit';
            document.getElementById('accNormal').value = nb;
        });

        document.getElementById('btnSaveAcc').addEventListener('click', () => this.save(isEdit ? item.id : null));
    },

    async save(id) {
        const data = {
            code: document.getElementById('accCode').value.trim(),
            name: document.getElementById('accName').value.trim(),
            type: document.getElementById('accType').value,
            normalBalance: document.getElementById('accNormal').value
        };
        if (!data.code || !data.name) { App.toast('Lengkapi field wajib.', 'warning'); return; }

        // Check duplicate code
        const all = await DB.getAll('accounts');
        const dup = all.find(a => a.code === data.code && a.id !== id);
        if (dup) { App.toast('Kode akun sudah digunakan!', 'error'); return; }

        try {
            if (id) { data.id = id; await DB.put('accounts', data); }
            else { await DB.add('accounts', data); }
            App.hideModal(); App.toast('Akun tersimpan!', 'success'); await this.refresh();
        } catch(e) { App.toast('Gagal: ' + e.message, 'error'); }
    },

    async edit(id) { const a = await DB.get('accounts', id); if(a) this.showForm(a); },

    async del(id) {
        // Check if account is used in journals
        const journals = await DB.getAll('journals');
        const used = journals.some(j => j.entries && j.entries.some(e => e.accountId === id));
        if (used) { App.toast('Akun ini digunakan di jurnal dan tidak bisa dihapus!', 'error'); return; }
        App.confirm('Hapus akun ini?', async () => {
            await DB.delete('accounts', id); App.toast('Dihapus!', 'success'); await this.refresh();
        });
    }
};
