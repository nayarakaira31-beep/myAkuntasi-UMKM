/* ============================================================
   JOURNAL MODULE - Jurnal Umum (General Journal)
   ============================================================ */
const Journal = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('journals'); this.render(); },

    render() {
        const page = document.getElementById('page-journal');
        const sorted = [...this.data].sort((a,b) => new Date(b.date)-new Date(a.date));

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-pen-fancy"></i></div><h2>Jurnal Umum</h2></div>
                <div class="page-header-actions"><button class="btn btn-primary" id="btnAddJournal"><i class="fas fa-plus"></i> Tambah Jurnal</button></div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-calendar"></i> Periode:</label>
                <input type="date" class="form-control" id="jrnDateFrom"><span class="text-gray">s/d</span>
                <input type="date" class="form-control" id="jrnDateTo">
                <input type="text" class="form-control" id="jrnSearch" placeholder="Cari referensi..." style="max-width:180px">
                <button class="btn btn-sm btn-primary" id="btnFilterJrn"><i class="fas fa-search"></i></button>
                <button class="btn btn-sm btn-ghost" id="btnResetJrn"><i class="fas fa-undo"></i></button>
            </div>
            <div class="card"><div class="card-body no-padding"><div class="table-container">
                ${sorted.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-pen-fancy"></i></div><h4>Belum Ada Jurnal</h4><p>Buat entri jurnal pertama Anda</p>
                    <button class="btn btn-primary" onclick="Journal.showCreateForm()"><i class="fas fa-plus"></i> Buat Jurnal</button></div>`:
                `<table class="table"><thead><tr><th>Tanggal</th><th>Referensi</th><th>Keterangan</th><th>Entri</th><th class="text-right">Total</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(j => {
                    const total = (j.entries||[]).reduce((s,e)=>s+(e.debit||0),0);
                    return `<tr><td>${App.formatDate(j.date)}</td><td><span class="badge badge-blue">${App.esc(j.reference)}</span></td>
                    <td>${App.esc(j.description)}</td><td>${(j.entries||[]).length} baris</td>
                    <td class="text-right text-bold">${App.formatCurrency(total)}</td>
                    <td class="text-center"><div class="actions">
                        <button class="btn btn-sm btn-accent btn-icon-only" onclick="Journal.view(${j.id})" title="Detail"><i class="fas fa-eye"></i></button>
                        <button class="btn btn-sm btn-ghost btn-icon-only" onclick="Journal.editJournal(${j.id})"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger btn-icon-only" onclick="Journal.del(${j.id})"><i class="fas fa-trash-alt"></i></button>
                    </div></td></tr>`;}).join('')}</tbody></table>`}
            </div></div></div>`;

        document.getElementById('btnAddJournal').addEventListener('click', () => this.showCreateForm());
        document.getElementById('btnFilterJrn').addEventListener('click', () => this.filter());
        document.getElementById('btnResetJrn').addEventListener('click', () => this.refresh());
    },

    async filter() {
        const from=document.getElementById('jrnDateFrom').value, to=document.getElementById('jrnDateTo').value;
        const q=document.getElementById('jrnSearch').value.toLowerCase().trim();
        let data = from&&to ? await DB.getByDateRange('journals',from,to) : await DB.getAll('journals');
        if(q) data=data.filter(j=>(j.reference||'').toLowerCase().includes(q)||(j.description||'').toLowerCase().includes(q));
        this.data=data; this.render();
    },

    async showCreateForm(editItem=null) {
        const isEdit=!!editItem;
        const accounts=await DB.getAll('accounts');
        const accOpts=accounts.sort((a,b)=>(a.code||'').localeCompare(b.code||''))
            .map(a=>`<option value="${a.id}">${a.code} - ${a.name}</option>`).join('');

        const ref = isEdit ? editItem.reference : await DB.getNextReference();
        const today = new Date().toISOString().split('T')[0];
        const entries = isEdit ? editItem.entries : [{accountId:'',debit:'',credit:''},{accountId:'',debit:'',credit:''}];

        const body = `<div class="form-row"><div class="form-group"><label class="form-label">Tanggal <span class="required">*</span></label>
            <input type="date" class="form-control" id="jrnDate" value="${isEdit?editItem.date:today}" required></div>
            <div class="form-group"><label class="form-label">Referensi</label>
            <input type="text" class="form-control" id="jrnRef" value="${ref}" readonly></div></div>
            <div class="form-group"><label class="form-label">Keterangan <span class="required">*</span></label>
            <input type="text" class="form-control" id="jrnDesc" value="${isEdit?App.esc(editItem.description):''}" placeholder="Keterangan jurnal" required></div>
            <div class="table-container"><table class="journal-entries-table"><thead><tr><th style="width:40%">Akun</th><th style="width:22%">Debit</th><th style="width:22%">Kredit</th><th style="width:40px"></th></tr></thead>
            <tbody id="journalEntries">${entries.map((e,i)=>this.entryRow(accOpts,e,i)).join('')}</tbody></table></div>
            <button class="btn btn-sm btn-accent mt-1" id="btnAddRow"><i class="fas fa-plus"></i> Tambah Baris</button>
            <div class="journal-total-row"><div class="journal-total-item"><div class="label">Total Debit</div>
                <div class="value" id="totalDebit">${App.formatCurrency(0)}</div></div>
                <div class="journal-total-item"><div class="label">Total Kredit</div>
                <div class="value" id="totalCredit">${App.formatCurrency(0)}</div></div>
                <div class="journal-total-item"><div class="label">Selisih</div>
                <div class="value" id="totalDiff">${App.formatCurrency(0)}</div></div></div>`;

        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnSaveJrn"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isEdit?'edit':'pen-fancy'}"></i> ${isEdit?'Edit':'Buat'} Jurnal`, body, footer, 'lg');

        document.getElementById('btnAddRow').addEventListener('click', () => {
            const tbody=document.getElementById('journalEntries');
            const idx=tbody.children.length;
            tbody.insertAdjacentHTML('beforeend', this.entryRow(accOpts,{accountId:'',debit:'',credit:''},idx));
            this.attachEntryListeners();
        });
        document.getElementById('btnSaveJrn').addEventListener('click', () => this.saveJournal(isEdit?editItem.id:null));
        this.attachEntryListeners();
        this.updateTotals();
    },

    entryRow(accOpts, entry, idx) {
        return `<tr><td><select class="form-control jrn-acc" data-idx="${idx}"><option value="">-- Pilih Akun --</option>${accOpts}</select></td>
            <td><input type="number" class="form-control jrn-debit" data-idx="${idx}" value="${entry.debit||''}" placeholder="0" min="0"></td>
            <td><input type="number" class="form-control jrn-credit" data-idx="${idx}" value="${entry.credit||''}" placeholder="0" min="0"></td>
            <td><button class="btn-remove-row" onclick="this.closest('tr').remove();Journal.updateTotals()"><i class="fas fa-times"></i></button></td></tr>`;
    },

    attachEntryListeners() {
        document.querySelectorAll('.jrn-debit').forEach(el => {
            el.addEventListener('input', (e) => {
                if (parseFloat(e.target.value) > 0) {
                    const credit = e.target.closest('tr').querySelector('.jrn-credit');
                    if (credit) credit.value = '';
                }
                this.updateTotals();
            });
        });
        document.querySelectorAll('.jrn-credit').forEach(el => {
            el.addEventListener('input', (e) => {
                if (parseFloat(e.target.value) > 0) {
                    const debit = e.target.closest('tr').querySelector('.jrn-debit');
                    if (debit) debit.value = '';
                }
                this.updateTotals();
            });
        });
    },

    updateTotals() {
        let totalD=0, totalC=0;
        document.querySelectorAll('.jrn-debit').forEach(el => totalD += parseFloat(el.value)||0);
        document.querySelectorAll('.jrn-credit').forEach(el => totalC += parseFloat(el.value)||0);
        const diff=Math.abs(totalD-totalC);
        const dEl=document.getElementById('totalDebit'), cEl=document.getElementById('totalCredit'), diffEl=document.getElementById('totalDiff');
        if(dEl) dEl.textContent=App.formatCurrency(totalD);
        if(cEl) cEl.textContent=App.formatCurrency(totalC);
        if(diffEl) { diffEl.textContent=App.formatCurrency(diff); diffEl.className=`value ${diff===0?'balanced':'unbalanced'}`; }
    },

    async saveJournal(id) {
        const date=document.getElementById('jrnDate').value;
        const reference=document.getElementById('jrnRef').value;
        const description=document.getElementById('jrnDesc').value.trim();

        const entries=[];
        document.querySelectorAll('#journalEntries tr').forEach(row => {
            const acc=row.querySelector('.jrn-acc');
            const deb=row.querySelector('.jrn-debit');
            const cred=row.querySelector('.jrn-credit');
            if(acc&&acc.value) entries.push({accountId:parseInt(acc.value),debit:parseFloat(deb.value)||0,credit:parseFloat(cred.value)||0});
        });

        if(!date||!description){App.toast('Tanggal dan keterangan wajib diisi.','warning');return;}
        if(entries.length<2){App.toast('Minimal 2 baris entri.','warning');return;}

        const totalD=entries.reduce((s,e)=>s+e.debit,0);
        const totalC=entries.reduce((s,e)=>s+e.credit,0);
        if(Math.abs(totalD-totalC)>0.01){App.toast('Total debit harus sama dengan total kredit!','error');return;}

        const data={date,reference,description,entries};
        try{
            if(id){data.id=id;await DB.put('journals',data);}else{await DB.add('journals',data);}
            App.hideModal();App.toast(id?'Jurnal diupdate!':'Jurnal disimpan!','success');await this.refresh();
        }catch(e){App.toast('Gagal: '+e.message,'error');}
    },

    async view(id) {
        const j=await DB.get('journals',id); if(!j) return;
        const accounts=await DB.getAll('accounts');
        const accMap={}; accounts.forEach(a=>accMap[a.id]=a);
        const totalD=(j.entries||[]).reduce((s,e)=>s+e.debit,0);
        const body=`<div style="margin-bottom:14px;"><strong>Tanggal:</strong> ${App.formatDateLong(j.date)}<br>
            <strong>Referensi:</strong> ${App.esc(j.reference)}<br><strong>Keterangan:</strong> ${App.esc(j.description)}</div>
            <table class="table"><thead><tr><th>Akun</th><th class="text-right">Debit</th><th class="text-right">Kredit</th></tr></thead>
            <tbody>${(j.entries||[]).map(e=>{const a=accMap[e.accountId];
                return `<tr><td>${a?`<span class="badge badge-blue">${a.code}</span> ${App.esc(a.name)}`:'-'}</td>
                <td class="text-right">${e.debit?App.formatCurrency(e.debit):'-'}</td>
                <td class="text-right">${e.credit?App.formatCurrency(e.credit):'-'}</td></tr>`;}).join('')}</tbody>
            <tfoot><tr><td><strong>TOTAL</strong></td><td class="text-right"><strong>${App.formatCurrency(totalD)}</strong></td>
                <td class="text-right"><strong>${App.formatCurrency(totalD)}</strong></td></tr></tfoot></table>`;
        App.showModal('<i class="fas fa-eye"></i> Detail Jurnal', body, `<button class="btn btn-ghost" onclick="App.hideModal()">Tutup</button>`);
    },

    async editJournal(id) { const j=await DB.get('journals',id); if(j) this.showCreateForm(j); },
    async del(id) { App.confirm('Hapus jurnal ini?',async()=>{await DB.delete('journals',id);App.toast('Dihapus!','success');await this.refresh();}); }
};
