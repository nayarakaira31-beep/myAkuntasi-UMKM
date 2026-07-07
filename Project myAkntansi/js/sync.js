/* ============================================================
   SYNC MODULE — myAkuntasi UMKM
   Sinkronisasi real-time menggunakan Firebase Firestore
   Offline-first: data tetap di IndexedDB, sync saat online
   ============================================================ */

const SyncManager = {
    _db: null,
    _unsubscribe: null,
    _isOnline: navigator.onLine,
    _isSyncing: false,
    _lastSync: null,
    _userId: null,

    async init() {
        // Listen for online/offline events
        window.addEventListener('online', () => this.onOnline());
        window.addEventListener('offline', () => this.onOffline());
        this.updateIndicator();

        // Load saved Firebase config
        const config = this.getStoredConfig();
        if (config && config.projectId) {
            await this.connectFirebase(config);
        }
    },

    getStoredConfig() {
        try {
            const s = localStorage.getItem('myakuntasi_firebase_config');
            return s ? JSON.parse(s) : null;
        } catch { return null; }
    },

    async connectFirebase(config) {
        if (typeof firebase === 'undefined') {
            console.warn('[Sync] Firebase SDK not loaded.');
            return false;
        }
        try {
            // Initialize or reuse Firebase app
            if (!firebase.apps || firebase.apps.length === 0) {
                firebase.initializeApp(config);
            }
            this._db = firebase.firestore();
            this._db.settings({ merge: true });

            // Enable offline persistence
            await this._db.enablePersistence({ synchronizeTabs: true }).catch(err => {
                if (err.code === 'failed-precondition') {
                    console.warn('[Sync] Multiple tabs open, persistence only enabled in one tab.');
                } else if (err.code === 'unimplemented') {
                    console.warn('[Sync] Persistence not supported in this browser.');
                }
            });

            // Get or create user ID (based on logged-in user email)
            const user = (typeof Auth !== 'undefined') ? Auth.getUser() : null;
            this._userId = user ? btoa(user.email).replace(/=/g,'') : 'anonymous_' + this.deviceId();

            console.log('[Sync] Firebase connected. User ID:', this._userId);
            this.updateIndicator('syncing');
            await this.push();
            this.updateIndicator('online');
            App.toast('Firebase terhubung! Data tersinkronisasi.', 'success');
            return true;
        } catch (err) {
            console.error('[Sync] Firebase connection failed:', err);
            App.toast('Gagal terhubung ke Firebase: ' + err.message, 'error');
            this.updateIndicator('offline');
            return false;
        }
    },

    async push() {
        if (!this._db || this._isSyncing) return;
        this._isSyncing = true;
        this.updateIndicator('syncing');
        try {
            const data = await DB.exportAll();
            const docRef = this._db.collection('myakuntasi_users').doc(this._userId);
            
            // Split into chunks to avoid Firestore 1MB document limit
            const batch = this._db.batch();
            const stores = Object.keys(data);
            
            for (const store of stores) {
                const storeRef = docRef.collection('stores').doc(store);
                batch.set(storeRef, {
                    data: JSON.stringify(data[store] || []),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    deviceId: this.deviceId()
                }, { merge: true });
            }
            
            await batch.commit();
            this._lastSync = new Date();
            localStorage.setItem('myakuntasi_last_sync', this._lastSync.toISOString());
            this.updateIndicator('online');
            console.log('[Sync] Push complete.');
        } catch (err) {
            console.error('[Sync] Push failed:', err);
            this.updateIndicator(this._isOnline ? 'online' : 'offline');
        } finally {
            this._isSyncing = false;
        }
    },

    async pull() {
        if (!this._db) { App.toast('Firebase belum dikonfigurasi.', 'warning'); return; }
        this._isSyncing = true;
        this.updateIndicator('syncing');
        try {
            const docRef = this._db.collection('myakuntasi_users').doc(this._userId);
            const storesSnap = await docRef.collection('stores').get();
            
            if (storesSnap.empty) {
                App.toast('Tidak ada data di cloud untuk akun ini.', 'info');
                this.updateIndicator('online');
                return;
            }

            const data = {};
            storesSnap.forEach(doc => {
                try { data[doc.id] = JSON.parse(doc.data().data || '[]'); } catch { data[doc.id] = []; }
            });
            
            await DB.importAll(data);
            this._lastSync = new Date();
            this.updateIndicator('online');
            App.toast('Data berhasil disinkronkan dari cloud! Memuat ulang...', 'success');
            setTimeout(() => location.reload(), 1500);
        } catch (err) {
            console.error('[Sync] Pull failed:', err);
            App.toast('Gagal menarik data dari cloud: ' + err.message, 'error');
            this.updateIndicator('online');
        } finally {
            this._isSyncing = false;
        }
    },

    onOnline() {
        this._isOnline = true;
        this.updateIndicator('syncing');
        // Auto sync when back online
        if (this._db) {
            setTimeout(() => this.push(), 2000);
        } else {
            this.updateIndicator('online');
        }
    },

    onOffline() {
        this._isOnline = false;
        this.updateIndicator('offline');
        App.toast('Koneksi terputus. Aplikasi berjalan dalam mode offline.', 'warning');
    },

    updateIndicator(status) {
        const el = document.getElementById('syncIndicator');
        if (!el) return;
        const s = status || (this._isOnline ? 'online' : 'offline');
        const configs = {
            online:   { cls: 'sync-online',   icon: 'fa-cloud-check', text: 'Tersinkron' },
            offline:  { cls: 'sync-offline',  icon: 'fa-cloud-slash', text: 'Offline' },
            syncing:  { cls: 'sync-syncing',  icon: 'fa-rotate fa-spin', text: 'Sinkronisasi...' },
        };
        const cfg = configs[s] || configs.online;
        el.className = `sync-indicator ${cfg.cls}`;
        el.innerHTML = `<span class="sync-pulse"></span><i class="fas ${cfg.icon}"></i><span class="d-none d-sm-inline">${cfg.text}</span>`;
        el.title = cfg.text + (this._lastSync ? ` — Terakhir: ${this._lastSync.toLocaleTimeString('id-ID')}` : '');
    },

    deviceId() {
        let id = localStorage.getItem('myakuntasi_device_id');
        if (!id) {
            id = 'dev_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('myakuntasi_device_id', id);
        }
        return id;
    },

    getLastSyncText() {
        const ts = localStorage.getItem('myakuntasi_last_sync');
        if (!ts) return 'Belum pernah sync';
        const d = new Date(ts);
        const diff = Math.floor((Date.now() - d.getTime()) / 1000);
        if (diff < 60) return 'Baru saja';
        if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
        return d.toLocaleDateString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
};
