/* ============================================================
   CASH MODULE - Kas (Cash Management)
   ============================================================ */
const Cash = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('cash'); this.render(); },

    render() {
        const page = document.getElementById('page-cash');
        const sorted = [...this.data].sort((a,b) => new Date(b.date)-new Date(a.date));
        const masuk = this.data.filter(c=>c.type==='masuk').reduce((s,c)=>s+(c.amount||0),0);
        const keluar = this.data.filter(c=>c.type==='keluar').reduce((s,c)=>s+(c.amount||0),0);
        const saldo = masuk - keluar;

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-coins"></i></div><h2>Kas</h2></div>
                <div class="page-header-actions">
                    <button class="btn btn-success" id="btnCashIn"><i class="fas fa-plus"></i> Kas Masuk</button>
                    <button class="btn btn-danger" id="btnCashOut"><i class="fas fa-minus"></i> Kas Keluar</button>
                </div>
            </div>
            <div class="summary-grid stagger">
                <div class="summary-card card-green"><div class="summary-icon"><i class="fas fa-arrow-down"></i></div>
                    <div class="summary-content"><div class="summary-label">Kas Masuk</div><div class="summary-value">${App.formatCurrency(masuk)}</div></div></div>
                <div class="summary-card card-red"><div class="summary-icon"><i class="fas fa-arrow-up"></i></div>
                    <div class="summary-content"><div class="summary-label">Kas Keluar</div><div class="summary-value">${App.formatCurrency(keluar)}</div></div></div>
                <div class="summary-card card-blue"><div class="summary-icon"><i class="fas fa-coins"></i></div>
                    <div class="summary-content"><div class="summary-label">Saldo Kas</div><div class="summary-value">${App.formatCurrency(saldo)}</div>
                    <div class="summary-change ${saldo>=0?'positive':'negative'}"><i class="fas fa-${saldo>=0?'check':'exclamation'}"></i> ${saldo>=0?'Positif':'Negatif'}</div></div></div>
            </div>
            <div class="card"><div class="card-header"><h3><i class="fas fa-list"></i> Riwayat Kas</h3><span class="badge badge-blue">${sorted.length} Transaksi</span></div>
            <div class="card-body no-padding"><div class="table-container">
                ${sorted.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-coins"></i></div><h4>Belum Ada Data Kas</h4><p>Catat kas masuk atau keluar</p></div>`:
                `<table class="table"><thead><tr><th>Tanggal</th><th>Tipe</th><th>Keterangan</th><th>Referensi</th><th class="text-right">Jumlah</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(c => {
                    const isIn = c.type==='masuk';
                    return `<tr><td>${App.formatDate(c.date)}</td>
                    <td><span class="badge ${isIn?'badge-green':'badge-red'}">${isIn?'Masuk':'Keluar'}</span></td>
                    <td>${App.esc(c.description)}</td><td>${App.esc(c.reference||'-')}</td>
                    <td class="text-right text-bold" style="color:${isIn?'var(--success)':'var(--danger)'}">${isIn?'+':'−'}${App.formatCurrency(c.amount)}</td>
                    <td class="text-center"><div class="actions"><button class="btn btn-sm btn-ghost btn-icon-only" onclick="Cash.edit(${c.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger btn-icon-only" onclick="Cash.del(${c.id})"><i class="fas fa-trash-alt"></i></button></div></td></tr>`;
                }).join('')}</tbody></table>`}
            </div></div></div>`;

        document.getElementById('btnCashIn').addEventListener('click', () => this.showForm('masuk'));
        document.getElementById('btnCashOut').addEventListener('click', () => this.showForm('keluar'));
    },

    showForm(type, item=null) {
        const isEdit=!!item; const today=new Date().toISOString().split('T')[0];
        const isIn = (isEdit ? item.type : type) === 'masuk';
        const body=`<form><div class="form-row"><div class="form-group"><label class="form-label">Tanggal <span class="required">*</span></label>
                <input type="date" class="form-control" id="cashDate" value="${isEdit?item.date:today}" required></div>
            <div class="form-group"><label class="form-label">Referensi</label>
                <input type="text" class="form-control" id="cashRef" value="${isEdit?App.esc(item.reference||''):''}" placeholder="No. bukti"></div></div>
            <div class="form-group"><label class="form-label">Keterangan <span class="required">*</span></label>
                <input type="text" class="form-control" id="cashDesc" value="${isEdit?App.esc(item.description):''}" placeholder="Deskripsi" required></div>
            <div class="form-group"><label class="form-label">Jumlah (Rp) <span class="required">*</span></label>
                <input type="number" class="form-control" id="cashAmount" value="${isEdit?item.amount:''}" min="1" required></div></form>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn ${isIn?'btn-success':'btn-danger'}" id="btnSaveCash"><i class="fas fa-save"></i> Simpan</button>`;
        App.showModal(`<i class="fas fa-${isIn?'arrow-down':'arrow-up'}"></i> Kas ${isIn?'Masuk':'Keluar'}`, body, footer);
        document.getElementById('btnSaveCash').addEventListener('click', () => this.save(isEdit?item.id:null, isEdit?item.type:type));
    },

    async save(id, type) {
        const data={date:document.getElementById('cashDate').value,type,description:document.getElementById('cashDesc').value.trim(),
            amount:parseFloat(document.getElementById('cashAmount').value)||0,reference:document.getElementById('cashRef').value.trim()};
        if(!data.date||!data.description||!data.amount){App.toast('Lengkapi field wajib.','warning');return;}
        try{if(id){data.id=id;await DB.put('cash',data);}else{await DB.add('cash',data);}
            App.hideModal();App.toast('Kas tersimpan!','success');await this.refresh();
        }catch(e){App.toast('Gagal: '+e.message,'error');}
    },

    async edit(id){const c=await DB.get('cash',id);if(c)this.showForm(c.type,c);},
    async del(id){App.confirm('Hapus data kas ini?',async()=>{await DB.delete('cash',id);App.toast('Dihapus!','success');await this.refresh();});}
};
