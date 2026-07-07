/* ============================================================
   DEBT MODULE - Hutang & Piutang
   ============================================================ */
const Debt = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('debts'); this.render(); },

    render() {
        const page = document.getElementById('page-debt');
        const hutang = this.data.filter(d=>d.type==='hutang');
        const piutang = this.data.filter(d=>d.type==='piutang');
        const totalHutang = hutang.reduce((s,d)=>s+((d.amount||0)-(d.paid||0)),0);
        const totalPiutang = piutang.reduce((s,d)=>s+((d.amount||0)-(d.paid||0)),0);
        const jatuhTempo = this.data.filter(d=>{
            if(d.status==='lunas') return false;
            const due = new Date(d.dueDate);
            const now = new Date();
            return due <= new Date(now.getTime() + 7*24*60*60*1000);
        }).length;

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-handshake"></i></div><h2>Hutang & Piutang</h2></div>
                <div class="page-header-actions">
                    <button class="btn btn-danger" id="btnAddHutang"><i class="fas fa-plus"></i> Tambah Hutang</button>
                    <button class="btn btn-success" id="btnAddPiutang"><i class="fas fa-plus"></i> Tambah Piutang</button>
                </div>
            </div>
            <div class="summary-grid stagger">
                <div class="summary-card card-red"><div class="summary-icon"><i class="fas fa-file-invoice-dollar"></i></div>
                    <div class="summary-content"><div class="summary-label">Total Hutang</div><div class="summary-value">${App.formatCurrency(totalHutang)}</div></div></div>
                <div class="summary-card card-green"><div class="summary-icon"><i class="fas fa-hand-holding-dollar"></i></div>
                    <div class="summary-content"><div class="summary-label">Total Piutang</div><div class="summary-value">${App.formatCurrency(totalPiutang)}</div></div></div>
                <div class="summary-card card-orange"><div class="summary-icon"><i class="fas fa-bell"></i></div>
                    <div class="summary-content"><div class="summary-label">Jatuh Tempo (7 Hari)</div><div class="summary-value">${jatuhTempo}</div>
                    ${jatuhTempo>0?'<div class="summary-change negative"><i class="fas fa-exclamation"></i> Segera lunasi</div>':''}</div></div>
            </div>

            <!-- Tabs -->
            <div class="tabs">
                <button class="tab-btn active" data-debt-tab="hutang">Hutang (${hutang.length})</button>
                <button class="tab-btn" data-debt-tab="piutang">Piutang (${piutang.length})</button>
                <button class="tab-btn" data-debt-tab="lunas">Lunas</button>
            </div>
            <div class="tab-content active" id="debtTab-hutang">${this.renderTable(hutang.filter(d=>d.status!=='lunas'),'hutang')}</div>
            <div class="tab-content" id="debtTab-piutang">${this.renderTable(piutang.filter(d=>d.status!=='lunas'),'piutang')}</div>
            <div class="tab-content" id="debtTab-lunas">${this.renderTable(this.data.filter(d=>d.status==='lunas'),'lunas')}</div>`;

        document.getElementById('btnAddHutang').addEventListener('click', ()=>this.showForm('hutang'));
        document.getElementById('btnAddPiutang').addEventListener('click', ()=>this.showForm('piutang'));
        document.querySelectorAll('[data-debt-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-debt-tab]').forEach(b=>b.classList.remove('active'));
                document.querySelectorAll('[id^="debtTab-"]').forEach(c=>c.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('debtTab-'+btn.dataset.debtTab).classList.add('active');
            });
        });
    },

    renderTable(items, type) {
        if(items.length===0) return `<div class="card"><div class="card-body"><div class="empty-state"><div class="empty-state-icon"><i class="fas fa-handshake"></i></div><h4>Tidak Ada Data</h4><p>Belum ada ${type==='lunas'?'yang lunas':type}</p></div></div></div>`;
        const sorted=[...items].sort((a,b)=>new Date(a.dueDate||'9999')-new Date(b.dueDate||'9999'));
        return `<div class="card"><div class="card-body no-padding"><div class="table-container">
            <table class="table"><thead><tr><th>${type==='hutang'?'Kepada':'Dari'}</th><th>Keterangan</th><th class="text-right">Jumlah</th><th class="text-right">Dibayar</th><th class="text-right">Sisa</th><th>Jatuh Tempo</th><th>Status</th><th class="text-center">Aksi</th></tr></thead>
            <tbody>${sorted.map(d=>{
                const sisa=(d.amount||0)-(d.paid||0);
                const overdue=d.dueDate&&new Date(d.dueDate)<new Date()&&d.status!=='lunas';
                return `<tr${overdue?' style="background:var(--danger-light)"':''}>
                <td><strong>${App.esc(d.name)}</strong></td><td>${App.esc(d.notes||'-')}</td>
                <td class="text-right">${App.formatCurrency(d.amount)}</td><td class="text-right">${App.formatCurrency(d.paid||0)}</td>
                <td class="text-right text-bold">${App.formatCurrency(sisa)}</td>
                <td>${d.dueDate?App.formatDate(d.dueDate):'-'}${overdue?' <span class="badge badge-red">Lewat!</span>':''}</td>
                <td>${this.getStatusBadge(d.status)}</td>
                <td class="text-center"><div class="actions">
                    ${d.status!=='lunas'?`<button class="btn btn-sm btn-success btn-icon-only" onclick="Debt.bayar(${d.id})" title="Bayar"><i class="fas fa-money-bill-wave"></i></button>`:``}
                    <button class="btn btn-sm btn-ghost btn-icon-only" onclick="Debt.edit(${d.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger btn-icon-only" onclick="Debt.del(${d.id})"><i class="fas fa-trash-alt"></i></button>
                </div></td></tr>`;
            }).join('')}</tbody></table></div></div></div>`;
    },

    getStatusBadge(status) {
        const m={lunas:['status-lunas','Lunas'],sebagian:['status-sebagian','Sebagian'],belum:['status-belum','Belum Lunas']};
        const [c,l]=m[status]||m.belum;
        return `<span class="status-badge ${c}">${l}</span>`;
    },

    showForm(type, item=null) {
        const isEdit=!!item; const today=new Date().toISOString().split('T')[0];
        const isHutang=(isEdit?item.type:type)==='hutang';
        const body=`<form>
            <div class="form-group"><label class="form-label">${isHutang?'Kepada (Supplier/Vendor)':'Dari (Pelanggan)'} <span class="required">*</span></label>
                <input type="text" class="form-control" id="debtName" value="${isEdit?App.esc(item.name):''}" required></div>
            <div class="form-group"><label class="form-label">Keterangan</label>
                <input type="text" class="form-control" id="debtNotes" value="${isEdit?App.esc(item.notes||''):''}" placeholder="Catatan"></div>
            <div class="form-row"><div class="form-group"><label class="form-label">Jumlah (Rp) <span class="required">*</span></label>
                <input type="number" class="form-control" id="debtAmount" value="${isEdit?item.amount:''}" min="1" required></div>
            <div class="form-group"><label class="form-label">Sudah Dibayar (Rp)</label>
                <input type="number" class="form-control" id="debtPaid" value="${isEdit?(item.paid||0):0}" min="0"></div></div>
            <div class="form-group"><label class="form-label">Tanggal Jatuh Tempo</label>
                <input type="date" class="form-control" id="debtDue" value="${isEdit?(item.dueDate||''):today}"></div></form>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn ${isHutang?'btn-danger':'btn-success'}" id="btnSaveDebt"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isHutang?'file-invoice-dollar':'hand-holding-dollar'}"></i> ${isEdit?'Edit':'Tambah'} ${isHutang?'Hutang':'Piutang'}`, body, footer);
        document.getElementById('btnSaveDebt').addEventListener('click', ()=>this.save(isEdit?item.id:null, isEdit?item.type:type));
    },

    async save(id, type) {
        const amount=parseFloat(document.getElementById('debtAmount').value)||0;
        const paid=parseFloat(document.getElementById('debtPaid').value)||0;
        let status='belum'; if(paid>=amount&&amount>0) status='lunas'; else if(paid>0) status='sebagian';
        const data={type,name:document.getElementById('debtName').value.trim(),notes:document.getElementById('debtNotes').value.trim(),
            amount,paid,dueDate:document.getElementById('debtDue').value,status};
        if(!data.name||!data.amount){App.toast('Lengkapi field wajib.','warning');return;}
        try{if(id){data.id=id;await DB.put('debts',data);}else{await DB.add('debts',data);}
            App.hideModal();App.toast('Tersimpan!','success');await this.refresh();
        }catch(e){App.toast('Gagal: '+e.message,'error');}
    },

    async bayar(id) {
        const d=await DB.get('debts',id); if(!d) return;
        const sisa=(d.amount||0)-(d.paid||0);
        const body=`<p>Sisa ${d.type==='hutang'?'hutang':'piutang'}: <strong>${App.formatCurrency(sisa)}</strong></p>
            <div class="form-group mt-2"><label class="form-label">Jumlah Bayar (Rp)</label>
            <input type="number" class="form-control" id="bayarAmount" value="${sisa}" min="1" max="${sisa}"></div>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-success" id="btnConfirmBayar"><i class="fas fa-check"></i> Bayar</button>`;
        App.showModal(`<i class="fas fa-money-bill-wave"></i> Pembayaran`, body, footer);
        document.getElementById('btnConfirmBayar').addEventListener('click', async()=>{
            const bayar=parseFloat(document.getElementById('bayarAmount').value)||0;
            if(bayar<=0||bayar>sisa){App.toast('Jumlah tidak valid.','warning');return;}
            d.paid=(d.paid||0)+bayar;
            if(d.paid>=d.amount) d.status='lunas'; else d.status='sebagian';
            await DB.put('debts',d);App.hideModal();App.toast('Pembayaran dicatat!','success');await this.refresh();
        });
    },

    async edit(id){const d=await DB.get('debts',id);if(d)this.showForm(d.type,d);},
    async del(id){App.confirm('Hapus data ini?',async()=>{await DB.delete('debts',id);App.toast('Dihapus!','success');await this.refresh();});}
};
