/* ============================================================
   AUTO BACKUP MODULE — myAkuntasi UMKM
   Backup otomatis ke localStorage setiap 30 menit
   Max 7 backup terakhir (rotasi)
   ============================================================ */

const AutoBackup = {
    BACKUP_PREFIX: 'myakuntasi_backup_',
    MAX_BACKUPS: 7,
    INTERVAL_MS: 30 * 60 * 1000, // 30 menit
    _timer: null,
    _lastDataHash: null,

    async init() {
        console.log('[AutoBackup] Initializing...');
        // Run first backup after 10 seconds
        setTimeout(() => this.run(), 10000);
        // Then every 30 minutes
        this._timer = setInterval(() => this.run(), this.INTERVAL_MS);
        // Update backup status display if on settings page
        this.updateStatusDisplay();
    },

    async run() {
        try {
            const data = await DB.exportAll();
            const json = JSON.stringify(data);
            
            // Simple hash to detect changes
            const hash = this.simpleHash(json);
            if (hash === this._lastDataHash) {
                console.log('[AutoBackup] No changes detected, skipping.');
                return;
            }
            this._lastDataHash = hash;

            const key = this.BACKUP_PREFIX + new Date().toISOString().replace(/[:.]/g, '-');
            
            // Rotate old backups
            this.rotate();

            // Save new backup
            localStorage.setItem(key, json);
            localStorage.setItem('myakuntasi_last_backup', new Date().toISOString());
            
            console.log('[AutoBackup] Backup saved:', key);
            this.updateStatusDisplay();

        } catch (err) {
            console.warn('[AutoBackup] Backup failed:', err);
        }
    },

    rotate() {
        const keys = this.getBackupKeys();
        // Keep only MAX_BACKUPS-1 (to make room for new one)
        while (keys.length >= this.MAX_BACKUPS) {
            const oldest = keys.shift(); // oldest first (sorted ascending)
            localStorage.removeItem(oldest);
            console.log('[AutoBackup] Removed old backup:', oldest);
        }
    },

    getBackupKeys() {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.BACKUP_PREFIX)) {
                keys.push(key);
            }
        }
        return keys.sort(); // ascending = oldest first
    },

    getLastBackupTime() {
        const ts = localStorage.getItem('myakuntasi_last_backup');
        if (!ts) return null;
        return new Date(ts);
    },

    formatBackupTime(date) {
        if (!date) return 'Belum ada backup';
        const diff = Math.floor((Date.now() - date.getTime()) / 1000);
        if (diff < 60) return 'Baru saja';
        if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
        if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
        return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    },

    updateStatusDisplay() {
        const el = document.getElementById('backupStatusText');
        if (!el) return;
        const last = this.getLastBackupTime();
        const count = this.getBackupKeys().length;
        el.innerHTML = `<i class="fas fa-check-circle" style="color:var(--success)"></i> Backup terakhir: <strong>${this.formatBackupTime(last)}</strong> (${count} backup tersimpan)`;
    },

    async downloadBackup() {
        try {
            const data = await DB.exportAll();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `backup_myakuntasi_${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
            App.toast('Backup berhasil diunduh!', 'success');
            await this.run(); // save to localStorage too
        } catch (err) {
            App.toast('Gagal download backup: ' + err.message, 'error');
        }
    },

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < Math.min(str.length, 5000); i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }
};
