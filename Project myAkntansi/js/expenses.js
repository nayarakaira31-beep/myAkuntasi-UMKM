/* ============================================================
   EXPENSES MODULE - Pengeluaran
   ============================================================ */
const Expenses = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('expenses'); this.render(); },

    render() {
        const page = document.getElementById('page-expenses');
        const sorted = [...this.data].sort((a,b) => new Date(b.date)-new Date(a.date));
        const total = this.data.reduce((s,i) => s+(i.amount||0), 0);
        const categories = ['Operasional','Gaji','Sewa','Bahan Baku','Transportasi','Utilitas','Administrasi','Lainnya'];

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-arrow-up"></i></div><h2>Pengeluaran</h2></div>
                <div class="page-header-actions"><button class="btn btn-primary" id="btnAddExp"><i class="fas fa-plus"></i> Tambah Pengeluaran</button></div>
            </div>
            <div class="summary-grid stagger">
                <div class="summary-card card-red"><div class="summary-icon"><i class="fas fa-wallet"></i></div>
                    <div class="summary-content"><div class="summary-label">Total Pengeluaran</div><div class="summary-value">${App.formatCurrency(total)}</div></div></div>
                <div class="summary-card card-blue"><div class="summary-icon"><i class="fas fa-receipt"></i></div>
                    <div class="summary-content"><div class="summary-label">Jumlah Transaksi</div><div class="summary-value">${this.data.length}</div></div></div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-calendar"></i> Periode:</label>
                <input type="date" class="form-control" id="expDateFrom"><span class="text-gray">s/d</span>
                <input type="date" class="form-control" id="expDateTo">
                <select class="form-control" id="expCatFilter"><option value="">Semua Kategori</option>
                    ${categories.map(c=>`<option>${c}</option>`).join('')}</select>
                <button class="btn btn-sm btn-primary" id="btnFilterExp"><i class="fas fa-search"></i> Filter</button>
                <button class="btn btn-sm btn-ghost" id="btnResetExp"><i class="fas fa-undo"></i></button>
            </div>
            <div class="card"><div class="card-body no-padding"><div class="table-container">
                ${sorted.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-arrow-up"></i></div><h4>Belum Ada Pengeluaran</h4><p>Catat pengeluaran pertama Anda</p></div>`:
                `<table class="table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th>Metode</th><th class="text-right">Jumlah</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(i=>`<tr><td>${App.formatDate(i.date)}</td><td>${App.esc(i.description)}</td><td><span class="badge badge-red">${App.esc(i.category||'-')}</span></td>
                <td>${App.esc(i.paymentMethod||'-')}</td><td class="text-right text-bold" style="color:var(--danger)">${App.formatCurrency(i.amount)}</td>
                <td class="text-center"><div class="actions"><button class="btn btn-sm btn-ghost btn-icon-only" onclick="Expenses.edit(${i.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger btn-icon-only" onclick="Expenses.del(${i.id})"><i class="fas fa-trash-alt"></i></button></div></td></tr>`).join('')}</tbody>
                <tfoot><tr><td colspan="4" class="text-right"><strong>TOTAL</strong></td><td class="text-right"><strong>${App.formatCurrency(total)}</strong></td><td></td></tr></tfoot></table>`}
            </div></div></div>`;

        document.getElementById('btnAddExp').addEventListener('click', () => this.showForm());
        document.getElementById('btnFilterExp').addEventListener('click', () => this.filter());
        document.getElementById('btnResetExp').addEventListener('click', () => this.refresh());
    },

    async filter() {
        const from=document.getElementById('expDateFrom').value, to=document.getElementById('expDateTo').value, cat=document.getElementById('expCatFilter').value;
        let data = from&&to ? await DB.getByDateRange('expenses',from,to) : await DB.getAll('expenses');
        if(cat) data=data.filter(d=>d.category===cat);
        this.data=data; this.render();
    },

    showForm(item=null) {
        const isEdit=!!item; const today=new Date().toISOString().split('T')[0];
        const cats=['Operasional','Gaji','Sewa','Bahan Baku','Transportasi','Utilitas','Administrasi','Lainnya'];
        const body=`<form id="expForm">
            <div class="form-row"><div class="form-group"><label class="form-label">Tanggal <span class="required">*</span></label>
                <input type="date" class="form-control" id="expDate" value="${isEdit?item.date:today}" required></div>
            <div class="form-group"><label class="form-label">Kategori</label>
                <select class="form-control" id="expCat">${cats.map(c=>`<option${isEdit&&item.category===c?' selected':''}>${c}</option>`).join('')}</select></div></div>
            <div class="form-group"><label class="form-label">Keterangan <span class="required">*</span></label>
                <input type="text" class="form-control" id="expDesc" value="${isEdit?App.esc(item.description):''}" placeholder="Deskripsi pengeluaran" required></div>
            <div class="form-row"><div class="form-group"><label class="form-label">Jumlah (Rp) <span class="required">*</span></label>
                <input type="number" class="form-control" id="expAmount" value="${isEdit?item.amount:''}" min="1" required></div>
            <div class="form-group"><label class="form-label">Metode</label>
                <select class="form-control" id="expMethod"><option value="Tunai"${isEdit&&item.paymentMethod==='Tunai'?' selected':''}>Tunai</option>
                <option value="Transfer"${isEdit&&item.paymentMethod==='Transfer'?' selected':''}>Transfer</option>
                <option value="E-Wallet"${isEdit&&item.paymentMethod==='E-Wallet'?' selected':''}>E-Wallet</option></select></div></div></form>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnSaveExp"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isEdit?'edit':'plus-circle'}"></i> ${isEdit?'Edit':'Tambah'} Pengeluaran`, body, footer);
        document.getElementById('btnSaveExp').addEventListener('click', () => this.save(isEdit?item.id:null));
    },

    async save(id) {
        const data={date:document.getElementById('expDate').value,description:document.getElementById('expDesc').value.trim(),
            category:document.getElementById('expCat').value,amount:parseFloat(document.getElementById('expAmount').value)||0,
            paymentMethod:document.getElementById('expMethod').value};
        if(!data.date||!data.description||!data.amount){App.toast('Lengkapi field wajib.','warning');return;}
        try{if(id){data.id=id;await DB.put('expenses',data);}else{await DB.add('expenses',data);}
            App.hideModal();App.toast(id?'Diupdate!':'Ditambahkan!','success');await this.refresh();
        }catch(e){App.toast('Gagal: '+e.message,'error');}
    },

    async edit(id){const i=await DB.get('expenses',id);if(i)this.showForm(i);},
    async del(id){App.confirm('Hapus pengeluaran ini?',async()=>{await DB.delete('expenses',id);App.toast('Dihapus!','success');await this.refresh();});}
};
