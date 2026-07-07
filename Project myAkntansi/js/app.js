/* ============================================================
   APP MODULE - Main Controller (Updated for myAkuntasi UMKM)
   ============================================================ */

const App = {
    currentPage: 'dashboard',

    async init() {
        try {
            await DB.init();
            await DB.seedDefaultAccounts();

            this.setupNavigation();
            this.setupSidebar();
            this.setupExportImport();
            this.setupLogout();
            this.updateDate();
            await this.loadSettings();

            // Init all modules
            if (typeof Dashboard !== 'undefined') await Dashboard.init();
            if (typeof Income !== 'undefined') await Income.init();
            if (typeof Expenses !== 'undefined') await Expenses.init();
            if (typeof Cash !== 'undefined') await Cash.init();
            if (typeof Debt !== 'undefined') await Debt.init();
            if (typeof Inventory !== 'undefined') await Inventory.init();
            if (typeof Accounts !== 'undefined') await Accounts.init();
            if (typeof Journal !== 'undefined') await Journal.init();
            if (typeof Ledger !== 'undefined') await Ledger.init();
            if (typeof Reports !== 'undefined') await Reports.init();
            if (typeof Tax !== 'undefined') await Tax.init();
            if (typeof Calculator !== 'undefined') Calculator.init();
            if (typeof Support !== 'undefined') Support.init();
            if (typeof POS !== 'undefined') await POS.init();
            this.renderSettingsPage();

            this.navigateTo('dashboard');
            setTimeout(() => document.getElementById('loadingScreen').classList.add('hidden'), 600);
        } catch (err) {
            console.error('App init error:', err);
            document.getElementById('loadingScreen').classList.add('hidden');
            this.toast('Gagal memuat aplikasi: ' + err.message, 'error');
        }
    },

    setupNavigation() {
        // Sidebar nav items
        document.querySelectorAll('[data-page]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                if (page) this.navigateTo(page);
            });
        });

        // Mobile bottom nav 'More' button opens sidebar
        const moreBtn = document.getElementById('mobileNavMore');
        if (moreBtn) {
            moreBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleSidebar();
            });
        }
    },

    navigateTo(page) {
        this.currentPage = page;
        // Sync all [data-page] elements (sidebar + mobile nav)
        document.querySelectorAll('[data-page]').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });
        document.querySelectorAll('.page').forEach(p => {
            p.classList.toggle('active', p.id === `page-${page}`);
        });
        const titles = {
            dashboard:'Dashboard',pos:'Kasir',income:'Pemasukan',expenses:'Pengeluaran',cash:'Kas',
            debt:'Hutang & Piutang',inventory:'Stok Barang',journal:'Jurnal Umum',
            ledger:'Buku Besar',accounts:'Daftar Akun',reports:'Laporan Keuangan',
            tax:'Pajak UMKM',calculator:'Kalkulator',settings:'Pengaturan',support:'Bantuan & Dukungan'
        };
        document.getElementById('pageTitle').textContent = titles[page] || page;
        // Scroll to top on page change
        const container = document.getElementById('pageContainer');
        if (container) container.scrollTop = 0;
        window.scrollTo({ top: 0, behavior: 'instant' });
        this.refreshPage(page);
        this.closeSidebar();
    },

    async refreshPage(page) {
        try {
            switch (page) {
                case 'dashboard': if(typeof Dashboard!=='undefined') await Dashboard.refresh(); break;
                case 'pos': if(typeof POS!=='undefined') await POS.refresh(); break;
                case 'income': if(typeof Income!=='undefined') await Income.refresh(); break;
                case 'expenses': if(typeof Expenses!=='undefined') await Expenses.refresh(); break;
                case 'cash': if(typeof Cash!=='undefined') await Cash.refresh(); break;
                case 'debt': if(typeof Debt!=='undefined') await Debt.refresh(); break;
                case 'inventory': if(typeof Inventory!=='undefined') await Inventory.refresh(); break;
                case 'accounts': if(typeof Accounts!=='undefined') await Accounts.refresh(); break;
                case 'journal': if(typeof Journal!=='undefined') await Journal.refresh(); break;
                case 'ledger': if(typeof Ledger!=='undefined') await Ledger.refresh(); break;
                case 'reports': if(typeof Reports!=='undefined') await Reports.refresh(); break;
                case 'tax': if(typeof Tax!=='undefined') await Tax.refresh(); break;
                case 'calculator': if(typeof Calculator!=='undefined') Calculator.render(); break;
                case 'support': if(typeof Support!=='undefined') Support.render(); break;
            }
        } catch(e) { console.error('Refresh error:', e); }
    },

    setupSidebar() {
        document.getElementById('menuToggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('sidebarOverlay').addEventListener('click', () => this.closeSidebar());

        // Swipe right from left edge to open sidebar (mobile)
        let touchStartX = 0;
        let touchStartY = 0;
        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });
        document.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - touchStartX;
            const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
            // Swipe right from left edge
            if (touchStartX < 30 && dx > 60 && dy < 80) this.toggleSidebar();
            // Swipe left to close
            if (dx < -60 && dy < 80 && document.getElementById('sidebar').classList.contains('open')) this.closeSidebar();
        }, { passive: true });
    },
    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebarOverlay').classList.toggle('show');
    },
    closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('show');
    },

    setupLogout() {
        document.getElementById('btnLogout').addEventListener('click', () => {
            this.confirm('Yakin ingin keluar dari aplikasi?', () => Auth.logout());
        });
    },

    setupExportImport() {
        // btnExport is now handled by AutoBackup (index.html DOMContentLoaded)
        // Keep import only
        document.getElementById('btnImport').addEventListener('click', () => document.getElementById('importFile').click());
        document.getElementById('importFile').addEventListener('change', (e) => this.importData(e));
    },

    async exportData() {
        try {
            const data = await DB.exportAll();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `backup_myakuntasi_${new Date().toISOString().split('T')[0]}.json`;
            a.click(); URL.revokeObjectURL(a.href);
            this.toast('Data berhasil di-export!', 'success');
        } catch (err) { this.toast('Gagal export: ' + err.message, 'error'); }
    },

    async importData(e) {
        const file = e.target.files[0];
        if (!file) return;
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            this.confirm('Data saat ini akan ditimpa. Lanjutkan?', async () => {
                try {
                    await DB.importAll(data);
                    this.toast('Import berhasil! Memuat ulang...', 'success');
                    setTimeout(() => location.reload(), 1500);
                } catch (err) { this.toast('Gagal import: ' + err.message, 'error'); }
            });
        } catch (err) { this.toast('File tidak valid.', 'error'); }
        e.target.value = '';
    },

    async loadSettings() {
        const name = await DB.getSetting('companyName') || 'UMKM Saya';
        const user = Auth.getUser();
        if (user && user.businessName) {
            document.getElementById('sidebarUserName').textContent = user.businessName || user.name;
        }
    },

    renderSettingsPage() {
        const page = document.getElementById('page-settings');
        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title">
                    <div class="icon-circle"><i class="fas fa-cog"></i></div>
                    <h2>Pengaturan</h2>
                </div>
            </div>
            <div class="settings-grid">
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-building"></i> Informasi Perusahaan</h3></div>
                    <div class="card-body">
                        <div class="form-group">
                            <label class="form-label">Nama Perusahaan / UMKM</label>
                            <input type="text" class="form-control" id="settingCompanyName" placeholder="Nama usaha">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Alamat</label>
                            <textarea class="form-control" id="settingCompanyAddress" rows="2" placeholder="Alamat"></textarea>
                        </div>
                        <div class="form-group">
                            <label class="form-label">NPWP</label>
                            <input type="text" class="form-control" id="settingNpwp" placeholder="XX.XXX.XXX.X-XXX.XXX">
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Tahun Fiskal Mulai</label>
                                <select class="form-control" id="settingFiscalYear">
                                    <option value="01">Januari</option><option value="02">Februari</option>
                                    <option value="03">Maret</option><option value="04">April</option>
                                    <option value="05">Mei</option><option value="06">Juni</option>
                                    <option value="07">Juli</option><option value="08">Agustus</option>
                                    <option value="09">September</option><option value="10">Oktober</option>
                                    <option value="11">November</option><option value="12">Desember</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Mata Uang</label>
                                <select class="form-control" id="settingCurrency">
                                    <option value="Rp">Rupiah (Rp)</option><option value="$">Dollar ($)</option>
                                </select>
                            </div>
                        </div>
                        <button class="btn btn-primary" id="btnSaveSettings"><i class="fas fa-save"></i> Simpan</button>
                    </div>
                </div>
                <div>
                    <div class="card mb-2">
                        <div class="card-header">
                            <h3><i class="fas fa-cloud"></i> Sinkronisasi Firebase</h3>
                            <span id="syncStatusBadge" class="badge badge-gray">Belum Dikonfigurasi</span>
                        </div>
                        <div class="card-body">
                            <p style="font-size:0.78rem;color:var(--gray-500);margin-bottom:12px;">
                                Masukkan konfigurasi Firebase untuk sinkronisasi antar perangkat secara real-time.
                                <a href="https://console.firebase.google.com" target="_blank" style="color:var(--primary-light)">Buat project gratis &rarr;</a>
                            </p>
                            <div class="form-group">
                                <label class="form-label">API Key</label>
                                <input type="text" class="form-control" id="fbApiKey" placeholder="AIzaSy...">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Project ID</label>
                                <input type="text" class="form-control" id="fbProjectId" placeholder="my-project-12345">
                            </div>
                            <div class="form-group">
                                <label class="form-label">App ID</label>
                                <input type="text" class="form-control" id="fbAppId" placeholder="1:123456:web:abcdef">
                            </div>
                            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                                <button class="btn btn-primary btn-sm" id="btnSaveFirebase"><i class="fas fa-plug"></i> Hubungkan</button>
                                <button class="btn btn-success btn-sm" id="btnSyncNow"><i class="fas fa-rotate"></i> Sync Sekarang</button>
                                <button class="btn btn-accent btn-sm" id="btnPullData"><i class="fas fa-cloud-download-alt"></i> Tarik Data Cloud</button>
                                <button class="btn btn-ghost btn-sm" id="btnDisconnectSync"><i class="fas fa-unlink"></i> Putuskan</button>
                            </div>
                            <div style="font-size:0.72rem;color:var(--gray-400);" id="syncLastText">Sinkronisasi terakhir: -</div>
                        </div>
                    </div>
                    <div class="card mb-2">
                        <div class="card-header"><h3><i class="fas fa-hdd"></i> Backup Otomatis</h3></div>
                        <div class="card-body">
                            <div style="font-size:0.78rem;margin-bottom:12px;" id="backupStatusText">
                                <i class="fas fa-clock" style="color:var(--gray-400)"></i> Menunggu backup pertama...
                            </div>
                            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                                <button class="btn btn-accent btn-sm" id="btnDownloadBackup"><i class="fas fa-download"></i> Download Backup</button>
                                <button class="btn btn-ghost btn-sm" id="btnImportSettings"><i class="fas fa-upload"></i> Import Data</button>
                            </div>
                        </div>
                    </div>
                    <div class="card mb-2">
                        <div class="card-header"><h3><i class="fas fa-shield-alt"></i> Keamanan Database</h3></div>
                        <div class="card-body">
                            <div class="form-group">
                                <label class="form-label">PIN Keamanan (4-6 digit)</label>
                                <input type="password" class="form-control" id="settingPin" placeholder="****" maxlength="6">
                                <span class="form-hint">PIN untuk mengakses data sensitif</span>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Konfirmasi PIN</label>
                                <input type="password" class="form-control" id="settingPinConfirm" placeholder="****" maxlength="6">
                            </div>
                            <button class="btn btn-primary btn-sm" id="btnSavePin"><i class="fas fa-lock"></i> Simpan PIN</button>
                        </div>
                    </div>
                    <div class="card">
                        <div class="card-header"><h3><i class="fas fa-database"></i> Manajemen Data</h3></div>
                        <div class="card-body">
                            <div class="form-group">
                                <label class="form-label">Email Notifikasi</label>
                                <input type="email" class="form-control" id="settingBackupEmail" placeholder="email@example.com">
                            </div>
                            <button class="btn btn-accent btn-sm mb-1" id="btnSaveEmail" style="width:100%"><i class="fas fa-save"></i> Simpan Email</button>
                            <button class="btn btn-danger" id="btnResetData" style="width:100%"><i class="fas fa-trash-alt"></i> Reset Semua Data</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupSettingsEvents();
        this.loadSettingsValues();
    },

    async loadSettingsValues() {
        const fields = {
            settingCompanyName: 'companyName', settingCompanyAddress: 'companyAddress',
            settingNpwp: 'npwp', settingFiscalYear: 'fiscalYearStart',
            settingCurrency: 'currency', settingBackupEmail: 'backupEmail',
        };
        for (const [elId, key] of Object.entries(fields)) {
            const val = await DB.getSetting(key);
            const el = document.getElementById(elId);
            if (val && el) el.value = val;
        }

        // Load Firebase Config if exists
        if (typeof SyncManager !== 'undefined') {
            const config = SyncManager.getStoredConfig();
            if (config) {
                const elApiKey = document.getElementById('fbApiKey');
                const elProjId = document.getElementById('fbProjectId');
                const elAppId = document.getElementById('fbAppId');
                if (elApiKey) elApiKey.value = config.apiKey || '';
                if (elProjId) elProjId.value = config.projectId || '';
                if (elAppId) elAppId.value = config.appId || '';

                const badge = document.getElementById('syncStatusBadge');
                if (badge) {
                    badge.className = 'badge badge-green';
                    badge.textContent = 'Dikonfigurasi';
                }
                const lastSyncText = document.getElementById('syncLastText');
                if (lastSyncText) {
                    lastSyncText.textContent = `Sinkronisasi terakhir: ${SyncManager.getLastSyncText()}`;
                }
            }
        }
        if (typeof AutoBackup !== 'undefined') {
            AutoBackup.updateStatusDisplay();
        }
    },

    setupSettingsEvents() {
        document.getElementById('btnSaveSettings').addEventListener('click', async () => {
            await DB.setSetting('companyName', document.getElementById('settingCompanyName').value.trim() || 'UMKM Saya');
            await DB.setSetting('companyAddress', document.getElementById('settingCompanyAddress').value.trim());
            await DB.setSetting('npwp', document.getElementById('settingNpwp').value.trim());
            await DB.setSetting('fiscalYearStart', document.getElementById('settingFiscalYear').value);
            await DB.setSetting('currency', document.getElementById('settingCurrency').value);
            this.toast('Pengaturan berhasil disimpan!', 'success');
        });

        document.getElementById('btnSaveEmail').addEventListener('click', async () => {
            await DB.setSetting('backupEmail', document.getElementById('settingBackupEmail').value.trim());
            this.toast('Email backup disimpan!', 'success');
        });

        document.getElementById('btnSavePin').addEventListener('click', async () => {
            const pin = document.getElementById('settingPin').value;
            const confirm = document.getElementById('settingPinConfirm').value;
            if (pin.length < 4) { this.toast('PIN minimal 4 digit.', 'warning'); return; }
            if (pin !== confirm) { this.toast('PIN tidak cocok!', 'error'); return; }
            await DB.setSetting('securityPin', pin);
            this.toast('PIN keamanan berhasil disimpan!', 'success');
            document.getElementById('settingPin').value = '';
            document.getElementById('settingPinConfirm').value = '';
        });

        // Firebase Event Listeners
        document.getElementById('btnSaveFirebase')?.addEventListener('click', async () => {
            const apiKey = document.getElementById('fbApiKey').value.trim();
            const projectId = document.getElementById('fbProjectId').value.trim();
            const appId = document.getElementById('fbAppId').value.trim();

            if (!apiKey || !projectId || !appId) {
                this.toast('Lengkapi semua data Firebase config!', 'warning');
                return;
            }

            const config = { apiKey, projectId, appId };
            localStorage.setItem('myakuntasi_firebase_config', JSON.stringify(config));
            
            this.toast('Menghubungkan ke Firebase...', 'info');
            const connected = await SyncManager.connectFirebase(config);
            if (connected) {
                const badge = document.getElementById('syncStatusBadge');
                if (badge) {
                    badge.className = 'badge badge-green';
                    badge.textContent = 'Terhubung';
                }
                const lastSyncText = document.getElementById('syncLastText');
                if (lastSyncText) lastSyncText.textContent = `Sinkronisasi terakhir: ${SyncManager.getLastSyncText()}`;
            }
        });

        document.getElementById('btnSyncNow')?.addEventListener('click', async () => {
            if (!SyncManager || !SyncManager._db) {
                this.toast('Hubungkan ke Firebase terlebih dahulu.', 'warning');
                return;
            }
            this.toast('Memulai sinkronisasi data...', 'info');
            await SyncManager.push();
            const lastSyncText = document.getElementById('syncLastText');
            if (lastSyncText) lastSyncText.textContent = `Sinkronisasi terakhir: ${SyncManager.getLastSyncText()}`;
        });

        document.getElementById('btnPullData')?.addEventListener('click', () => {
            this.confirm('Data lokal saat ini akan digantikan oleh data cloud. Lanjutkan?', async () => {
                await SyncManager.pull();
            });
        });

        document.getElementById('btnDisconnectSync')?.addEventListener('click', () => {
            this.confirm('Putuskan sinkronisasi dan hapus konfigurasi Firebase dari perangkat ini?', () => {
                localStorage.removeItem('myakuntasi_firebase_config');
                localStorage.removeItem('myakuntasi_last_sync');
                SyncManager._db = null;
                SyncManager._userId = null;
                SyncManager.updateIndicator('offline');
                document.getElementById('fbApiKey').value = '';
                document.getElementById('fbProjectId').value = '';
                document.getElementById('fbAppId').value = '';
                const badge = document.getElementById('syncStatusBadge');
                if (badge) {
                    badge.className = 'badge badge-gray';
                    badge.textContent = 'Belum Dikonfigurasi';
                }
                const lastSyncText = document.getElementById('syncLastText');
                if (lastSyncText) lastSyncText.textContent = 'Sinkronisasi terakhir: -';
                this.toast('Koneksi Firebase diputuskan.', 'info');
            });
        });

        // Backup Listeners
        document.getElementById('btnDownloadBackup')?.addEventListener('click', () => {
            if (typeof AutoBackup !== 'undefined') AutoBackup.downloadBackup();
        });

        document.getElementById('btnImportSettings').addEventListener('click', () => document.getElementById('importFile').click());
        document.getElementById('btnResetData').addEventListener('click', () => {
            this.confirm('PERINGATAN: Semua data akan dihapus permanen!', async () => {
                const stores = ['journals','income','expenses','cash','debts','inventory'];
                for (const s of stores) await DB.clear(s);
                this.toast('Data berhasil direset. Memuat ulang...', 'success');
                setTimeout(() => location.reload(), 1500);
            });
        });
    },

    updateDate() {
        const el = document.getElementById('currentDate');
        if (el) el.textContent = new Date().toLocaleDateString('id-ID', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
    },

    showModal(title, bodyHTML, footerHTML = '', size = '') {
        const o = document.getElementById('modalOverlay');
        const m = document.getElementById('modal');
        document.getElementById('modalTitle').innerHTML = title;
        document.getElementById('modalBody').innerHTML = bodyHTML;
        document.getElementById('modalFooter').innerHTML = footerHTML;
        m.className = 'modal' + (size ? ` modal-${size}` : '');
        o.classList.add('show');
        document.getElementById('modalClose').onclick = () => this.hideModal();
        o.addEventListener('click', (e) => { if (e.target === o) this.hideModal(); });
    },
    hideModal() { document.getElementById('modalOverlay').classList.remove('show'); },

    confirm(message, onConfirm) {
        const o = document.getElementById('confirmOverlay');
        document.getElementById('confirmMessage').textContent = message;
        o.classList.add('show');
        const cleanup = () => o.classList.remove('show');
        document.getElementById('confirmOk').onclick = () => { cleanup(); onConfirm(); };
        document.getElementById('confirmCancel').onclick = cleanup;
        document.getElementById('confirmClose').onclick = cleanup;
        o.addEventListener('click', (e) => { if (e.target === o) cleanup(); });
    },

    toast(message, type = 'info') {
        const c = document.getElementById('toastContainer');
        const icons = { success:'fas fa-check', error:'fas fa-times', warning:'fas fa-exclamation', info:'fas fa-info' };
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.innerHTML = `<div class="toast-icon"><i class="${icons[type]||icons.info}"></i></div>
            <div class="toast-message">${message}</div>
            <button class="toast-close"><i class="fas fa-times"></i></button>
            <div class="toast-progress"></div>`;
        c.appendChild(t);
        const remove = () => { t.classList.add('removing'); setTimeout(() => t.remove(), 300); };
        t.querySelector('.toast-close').addEventListener('click', remove);
        setTimeout(remove, 4000);
    },

    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',minimumFractionDigits:0,maximumFractionDigits:0}).format(amount);
    },
    formatNumber(amount) { return new Intl.NumberFormat('id-ID').format(amount); },
    formatDate(dateStr) {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'});
    },
    formatDateLong(dateStr) {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
    },
    getTypeLabel(type) {
        return {aset:'Aset',kewajiban:'Kewajiban',modal:'Modal',pendapatan:'Pendapatan',beban:'Beban'}[type]||type;
    },
    getTypeBadge(type) {
        const c = {aset:'blue',kewajiban:'red',modal:'green',pendapatan:'orange',beban:'gray'};
        return `<span class="badge badge-${c[type]||'gray'}">${this.getTypeLabel(type)}</span>`;
    },
    getTypeIcon(type) {
        return {aset:'fas fa-wallet',kewajiban:'fas fa-file-invoice-dollar',modal:'fas fa-landmark',pendapatan:'fas fa-arrow-trend-up',beban:'fas fa-arrow-trend-down'}[type]||'fas fa-circle';
    },
    getCurrentMonthRange() {
        const n = new Date();
        return { start: new Date(n.getFullYear(),n.getMonth(),1).toISOString().split('T')[0], end: new Date(n.getFullYear(),n.getMonth()+1,0).toISOString().split('T')[0] };
    },
    getCurrentYearRange() {
        const y = new Date().getFullYear();
        return { start:`${y}-01-01`, end:`${y}-12-31` };
    },
    esc(str) { const d=document.createElement('div'); d.textContent=str||''; return d.innerHTML; }
};

/* ---------- BOOT ---------- */
document.addEventListener('DOMContentLoaded', () => {
    const loggedIn = Auth.init();
    if (loggedIn) {
        App.init().then(() => {
            document.dispatchEvent(new CustomEvent('app:loggedIn'));
        });
    }
});

// Also dispatch when Auth calls showApp externally
const _origAuthLogin = typeof Auth !== 'undefined' ? null : null; // placeholder
