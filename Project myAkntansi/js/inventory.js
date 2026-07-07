/* ============================================================
   INVENTORY MODULE - Stok Barang
   ============================================================ */
const Inventory = {
    data: [],
    async init() {},
    async refresh() { this.data = await DB.getAll('inventory'); this.render(); },

    render() {
        const page = document.getElementById('page-inventory');
        const sorted = [...this.data].sort((a,b) => (a.name||'').localeCompare(b.name||''));
        const totalItems = this.data.length;
        const totalValue = this.data.reduce((s,i) => s + ((i.stock||0)*(i.buyPrice||0)), 0);
        const lowStock = this.data.filter(i => i.stock <= (i.minStock||0));

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-boxes-stacked"></i></div><h2>Stok Barang</h2></div>
                <div class="page-header-actions"><button class="btn btn-primary" id="btnAddItem"><i class="fas fa-plus"></i> Tambah Barang</button></div>
            </div>
            <div class="summary-grid stagger">
                <div class="summary-card card-blue"><div class="summary-icon"><i class="fas fa-box"></i></div>
                    <div class="summary-content"><div class="summary-label">Total Produk</div><div class="summary-value">${totalItems}</div></div></div>
                <div class="summary-card card-green"><div class="summary-icon"><i class="fas fa-money-bill"></i></div>
                    <div class="summary-content"><div class="summary-label">Nilai Stok</div><div class="summary-value">${App.formatCurrency(totalValue)}</div></div></div>
                <div class="summary-card card-red"><div class="summary-icon"><i class="fas fa-exclamation-triangle"></i></div>
                    <div class="summary-content"><div class="summary-label">Stok Rendah</div><div class="summary-value">${lowStock.length}</div>
                    ${lowStock.length>0?`<div class="summary-change negative"><i class="fas fa-exclamation"></i> Perlu restock</div>`:``}</div></div>
            </div>
            <div class="filter-bar">
                <label><i class="fas fa-search"></i></label>
                <input type="text" class="form-control" id="invSearch" placeholder="Cari barang..." style="max-width:250px">
                <button class="btn btn-sm btn-primary" id="btnSearchInv"><i class="fas fa-search"></i> Cari</button>
            </div>
            <div class="card"><div class="card-body no-padding"><div class="table-container">
                ${sorted.length===0?`<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-boxes-stacked"></i></div><h4>Belum Ada Barang</h4><p>Tambahkan produk pertama Anda</p></div>`:
                `<table class="table"><thead><tr><th>SKU</th><th>Barcode</th><th>Nama Barang</th><th class="text-right">Harga Beli</th><th class="text-right">Harga Jual</th>
                <th class="text-center">Stok</th><th class="text-center">Min.</th><th>Satuan</th><th class="text-center">Status</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(i => {
                    const isLow = i.stock <= (i.minStock||0);
                    return `<tr>
                    <td><span class="badge badge-blue">${App.esc(i.sku||'-')}</span></td>
                    <td><span class="text-xs text-gray">${App.esc(i.barcode||'-')}</span></td>
                    <td><strong>${App.esc(i.name)}</strong>${i.category?`<br><span class="text-xs text-gray">${App.esc(i.category)}</span>`:''}</td>
                    <td class="text-right">${App.formatCurrency(i.buyPrice||0)}</td>
                    <td class="text-right">${App.formatCurrency(i.sellPrice||0)}</td>
                    <td class="text-center text-bold ${isLow?'stock-low':'stock-ok'}">${App.formatNumber(i.stock||0)}</td>
                    <td class="text-center text-gray">${i.minStock||0}</td>
                    <td>${App.esc(i.unit||'pcs')}</td>
                    <td class="text-center">${isLow?'<span class="badge badge-red">Rendah</span>':'<span class="badge badge-green">Aman</span>'}</td>
                    <td class="text-center"><div class="actions">
                        <button class="btn btn-sm btn-success btn-icon-only" onclick="Inventory.adjustStock(${i.id})" title="Ubah Stok"><i class="fas fa-boxes-stacked"></i></button>
                        <button class="btn btn-sm btn-ghost btn-icon-only" onclick="Inventory.edit(${i.id})"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger btn-icon-only" onclick="Inventory.del(${i.id})"><i class="fas fa-trash-alt"></i></button>
                    </div></td></tr>`;}).join('')}</tbody></table>`}
            </div></div></div>`;

        document.getElementById('btnAddItem').addEventListener('click', ()=>this.showForm());
        document.getElementById('btnSearchInv').addEventListener('click', ()=>this.search());
        document.getElementById('invSearch').addEventListener('keyup', e=>{if(e.key==='Enter')this.search();});
    },

    async search() {
        const q = document.getElementById('invSearch').value.toLowerCase().trim();
        const all = await DB.getAll('inventory');
        this.data = q ? all.filter(i => (i.name||'').toLowerCase().includes(q)||(i.sku||'').toLowerCase().includes(q)||(i.barcode||'').toLowerCase().includes(q)) : all;
        this.render();
    },

    showForm(item=null) {
        const isEdit=!!item;
        const body=`<form>
            <div class="form-row"><div class="form-group"><label class="form-label">Nama Barang <span class="required">*</span></label>
                <input type="text" class="form-control" id="invName" value="${isEdit?App.esc(item.name):''}" required></div>
            <div class="form-group"><label class="form-label">SKU/Kode</label>
                <input type="text" class="form-control" id="invSku" value="${isEdit?App.esc(item.sku||''):''}" placeholder="Opsional"></div></div>
            <div class="form-group"><label class="form-label"><i class="fas fa-barcode"></i> Barcode</label>
                <input type="text" class="form-control" id="invBarcode" value="${isEdit?App.esc(item.barcode||''):''}" placeholder="EAN-13, Code-128, dll."></div>
            <div class="form-group"><label class="form-label">Kategori</label>
                <input type="text" class="form-control" id="invCategory" value="${isEdit?App.esc(item.category||''):''}" placeholder="Makanan, Elektronik, dll."></div>
            <div class="form-row"><div class="form-group"><label class="form-label">Harga Beli (Rp)</label>
                <input type="number" class="form-control" id="invBuy" value="${isEdit?(item.buyPrice||0):''}" min="0"></div>
            <div class="form-group"><label class="form-label">Harga Jual (Rp)</label>
                <input type="number" class="form-control" id="invSell" value="${isEdit?(item.sellPrice||0):''}" min="0"></div></div>
            <div class="form-row"><div class="form-group"><label class="form-label">Stok Saat Ini</label>
                <input type="number" class="form-control" id="invStock" value="${isEdit?(item.stock||0):0}" min="0"></div>
            <div class="form-group"><label class="form-label">Stok Minimum</label>
                <input type="number" class="form-control" id="invMinStock" value="${isEdit?(item.minStock||0):5}" min="0"></div></div>
            <div class="form-group"><label class="form-label">Satuan</label>
                <select class="form-control" id="invUnit"><option value="pcs"${isEdit&&item.unit==='pcs'?' selected':''}>Pcs</option>
                <option value="kg"${isEdit&&item.unit==='kg'?' selected':''}>Kg</option>
                <option value="liter"${isEdit&&item.unit==='liter'?' selected':''}>Liter</option>
                <option value="unit"${isEdit&&item.unit==='unit'?' selected':''}>Unit</option>
                <option value="lusin"${isEdit&&item.unit==='lusin'?' selected':''}>Lusin</option>
                <option value="box"${isEdit&&item.unit==='box'?' selected':''}>Box</option></select></div></form>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnSaveInv"><i class="fas fa-save"></i> ${isEdit?'Update':'Simpan'}</button>`;
        App.showModal(`<i class="fas fa-${isEdit?'edit':'plus-circle'}"></i> ${isEdit?'Edit':'Tambah'} Barang`, body, footer);
        document.getElementById('btnSaveInv').addEventListener('click', ()=>this.save(isEdit?item.id:null));
    },

    async save(id) {
        const data={name:document.getElementById('invName').value.trim(),sku:document.getElementById('invSku').value.trim(),
            barcode:document.getElementById('invBarcode').value.trim(),
            category:document.getElementById('invCategory').value.trim(),
            buyPrice:parseFloat(document.getElementById('invBuy').value)||0,sellPrice:parseFloat(document.getElementById('invSell').value)||0,
            stock:parseInt(document.getElementById('invStock').value)||0,minStock:parseInt(document.getElementById('invMinStock').value)||0,
            unit:document.getElementById('invUnit').value};
        if(!data.name){App.toast('Nama barang wajib diisi.','warning');return;}
        try{if(id){data.id=id;await DB.put('inventory',data);}else{await DB.add('inventory',data);}
            App.hideModal();App.toast('Tersimpan!','success');await this.refresh();
        }catch(e){App.toast('Gagal: '+e.message,'error');}
    },

    async adjustStock(id) {
        const item=await DB.get('inventory',id); if(!item) return;
        const body=`<p>Barang: <strong>${App.esc(item.name)}</strong></p><p>Stok saat ini: <strong>${item.stock||0} ${item.unit||'pcs'}</strong></p>
            <div class="form-row mt-2"><div class="form-group"><label class="form-label">Tipe</label>
                <select class="form-control" id="stockType"><option value="masuk">Stok Masuk (+)</option><option value="keluar">Stok Keluar (−)</option></select></div>
            <div class="form-group"><label class="form-label">Jumlah</label>
                <input type="number" class="form-control" id="stockQty" min="1" value="1"></div></div>`;
        const footer=`<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-primary" id="btnConfirmStock"><i class="fas fa-check"></i> Update Stok</button>`;
        App.showModal('<i class="fas fa-boxes-stacked"></i> Ubah Stok', body, footer);
        document.getElementById('btnConfirmStock').addEventListener('click', async()=>{
            const type=document.getElementById('stockType').value;
            const qty=parseInt(document.getElementById('stockQty').value)||0;
            if(qty<=0){App.toast('Jumlah harus > 0.','warning');return;}
            if(type==='masuk') item.stock=(item.stock||0)+qty; else {
                if(qty>item.stock){App.toast('Stok tidak cukup!','error');return;}
                item.stock-=qty;}
            await DB.put('inventory',item);App.hideModal();App.toast('Stok diupdate!','success');await this.refresh();
        });
    },

    async edit(id){const i=await DB.get('inventory',id);if(i)this.showForm(i);},
    async del(id){App.confirm('Hapus barang ini?',async()=>{await DB.delete('inventory',id);App.toast('Dihapus!','success');await this.refresh();});}
};
