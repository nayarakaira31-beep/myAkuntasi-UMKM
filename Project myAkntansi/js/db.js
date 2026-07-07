/* ============================================================
   DATABASE MODULE - IndexedDB Wrapper (Updated)
   Stores: accounts, journals, settings, income, expenses,
           cash, debts, inventory, users
   ============================================================ */

const DB = {
    db: null,
    DB_NAME: 'MyAkuntasiUMKM',
    DB_VERSION: 4,

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onupgradeneeded = (e) => {
                const db = e.target.result;

                if (!db.objectStoreNames.contains('accounts')) {
                    const s = db.createObjectStore('accounts', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('code', 'code', { unique: true });
                    s.createIndex('type', 'type', { unique: false });
                }
                if (!db.objectStoreNames.contains('journals')) {
                    const s = db.createObjectStore('journals', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('date', 'date', { unique: false });
                    s.createIndex('reference', 'reference', { unique: false });
                }
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }
                if (!db.objectStoreNames.contains('income')) {
                    const s = db.createObjectStore('income', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('date', 'date', { unique: false });
                    s.createIndex('category', 'category', { unique: false });
                }
                if (!db.objectStoreNames.contains('expenses')) {
                    const s = db.createObjectStore('expenses', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('date', 'date', { unique: false });
                    s.createIndex('category', 'category', { unique: false });
                }
                if (!db.objectStoreNames.contains('cash')) {
                    const s = db.createObjectStore('cash', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('date', 'date', { unique: false });
                    s.createIndex('type', 'type', { unique: false });
                }
                if (!db.objectStoreNames.contains('debts')) {
                    const s = db.createObjectStore('debts', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('type', 'type', { unique: false });
                    s.createIndex('status', 'status', { unique: false });
                    s.createIndex('dueDate', 'dueDate', { unique: false });
                }
                if (!db.objectStoreNames.contains('inventory')) {
                    const s = db.createObjectStore('inventory', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('name', 'name', { unique: false });
                    s.createIndex('sku', 'sku', { unique: false });
                    s.createIndex('barcode', 'barcode', { unique: false });
                }
                if (!db.objectStoreNames.contains('sales')) {
                    const s = db.createObjectStore('sales', { keyPath: 'id', autoIncrement: true });
                    s.createIndex('date', 'date', { unique: false });
                }
                // Add barcode index to existing inventory (upgrade)
                if (db.objectStoreNames.contains('inventory')) {
                    const invStore = e.target.transaction.objectStore('inventory');
                    if (!invStore.indexNames.contains('barcode')) {
                        invStore.createIndex('barcode', 'barcode', { unique: false });
                    }
                }
                if (!db.objectStoreNames.contains('users')) {
                    db.createObjectStore('users', { keyPath: 'key' });
                }
            };

            request.onsuccess = (e) => { this.db = e.target.result; resolve(this.db); };
            request.onerror = (e) => { console.error('DB Error:', e.target.error); reject(e.target.error); };
        });
    },

    _getStore(storeName, mode = 'readonly') {
        const tx = this.db.transaction(storeName, mode);
        return tx.objectStore(storeName);
    },

    async getAll(storeName) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName).getAll();
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async get(storeName, id) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName).get(id);
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async add(storeName, data) {
        return new Promise((resolve, reject) => {
            data.createdAt = new Date().toISOString();
            const r = this._getStore(storeName, 'readwrite').add(data);
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async put(storeName, data) {
        return new Promise((resolve, reject) => {
            data.updatedAt = new Date().toISOString();
            const r = this._getStore(storeName, 'readwrite').put(data);
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async delete(storeName, id) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName, 'readwrite').delete(id);
            r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
        });
    },

    async clear(storeName) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName, 'readwrite').clear();
            r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
        });
    },

    async count(storeName) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName).count();
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async getByIndex(storeName, indexName, value) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName).index(indexName).getAll(value);
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async getByDateRange(storeName, startDate, endDate) {
        return new Promise((resolve, reject) => {
            const r = this._getStore(storeName).index('date').getAll(IDBKeyRange.bound(startDate, endDate));
            r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
        });
    },

    async getSetting(key) {
        return new Promise((resolve, reject) => {
            const r = this._getStore('settings').get(key);
            r.onsuccess = () => resolve(r.result ? r.result.value : null); r.onerror = () => reject(r.error);
        });
    },

    async setSetting(key, value) {
        return new Promise((resolve, reject) => {
            const r = this._getStore('settings', 'readwrite').put({ key, value });
            r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
        });
    },

    async exportAll() {
        const stores = ['accounts', 'journals', 'settings', 'income', 'expenses', 'cash', 'debts', 'inventory', 'sales'];
        const data = {};
        for (const store of stores) {
            data[store] = await this.getAll(store);
        }
        return { version: this.DB_VERSION, exportDate: new Date().toISOString(), appName: 'myAkuntasi UMKM', data };
    },

    async importAll(jsonData) {
        if (!jsonData || !jsonData.data) throw new Error('Format data tidak valid');
        const stores = ['accounts', 'journals', 'settings', 'income', 'expenses', 'cash', 'debts', 'inventory', 'sales'];
        for (const storeName of stores) {
            if (this.db.objectStoreNames.contains(storeName)) {
                await this.clear(storeName);
                const items = jsonData.data[storeName];
                if (items && items.length > 0) {
                    for (const item of items) {
                        await new Promise((resolve, reject) => {
                            const r = this._getStore(storeName, 'readwrite').add(item);
                            r.onsuccess = () => resolve(); r.onerror = () => reject(r.error);
                        });
                    }
                }
            }
        }
    },

    async seedDefaultAccounts() {
        const cnt = await this.count('accounts');
        if (cnt > 0) return;

        const defaults = [
            { code: '1100', name: 'Kas', type: 'aset', normalBalance: 'debit' },
            { code: '1200', name: 'Bank', type: 'aset', normalBalance: 'debit' },
            { code: '1300', name: 'Piutang Usaha', type: 'aset', normalBalance: 'debit' },
            { code: '1400', name: 'Persediaan Barang', type: 'aset', normalBalance: 'debit' },
            { code: '1500', name: 'Perlengkapan', type: 'aset', normalBalance: 'debit' },
            { code: '1600', name: 'Peralatan', type: 'aset', normalBalance: 'debit' },
            { code: '1700', name: 'Akum. Penyusutan Peralatan', type: 'aset', normalBalance: 'kredit' },
            { code: '2100', name: 'Utang Usaha', type: 'kewajiban', normalBalance: 'kredit' },
            { code: '2200', name: 'Utang Bank', type: 'kewajiban', normalBalance: 'kredit' },
            { code: '2300', name: 'Utang Pajak', type: 'kewajiban', normalBalance: 'kredit' },
            { code: '2400', name: 'Utang Gaji', type: 'kewajiban', normalBalance: 'kredit' },
            { code: '3100', name: 'Modal Pemilik', type: 'modal', normalBalance: 'kredit' },
            { code: '3200', name: 'Prive', type: 'modal', normalBalance: 'debit' },
            { code: '3300', name: 'Laba Ditahan', type: 'modal', normalBalance: 'kredit' },
            { code: '4100', name: 'Pendapatan Usaha', type: 'pendapatan', normalBalance: 'kredit' },
            { code: '4200', name: 'Pendapatan Jasa', type: 'pendapatan', normalBalance: 'kredit' },
            { code: '4300', name: 'Pendapatan Lain-lain', type: 'pendapatan', normalBalance: 'kredit' },
            { code: '5100', name: 'Beban Gaji', type: 'beban', normalBalance: 'debit' },
            { code: '5200', name: 'Beban Sewa', type: 'beban', normalBalance: 'debit' },
            { code: '5300', name: 'Beban Listrik & Air', type: 'beban', normalBalance: 'debit' },
            { code: '5400', name: 'Beban Telepon & Internet', type: 'beban', normalBalance: 'debit' },
            { code: '5500', name: 'Beban Transportasi', type: 'beban', normalBalance: 'debit' },
            { code: '5600', name: 'Beban Perlengkapan', type: 'beban', normalBalance: 'debit' },
            { code: '5700', name: 'Beban Penyusutan', type: 'beban', normalBalance: 'debit' },
            { code: '5800', name: 'Beban Administrasi', type: 'beban', normalBalance: 'debit' },
            { code: '5900', name: 'Beban Lain-lain', type: 'beban', normalBalance: 'debit' },
        ];

        for (const a of defaults) await this.add('accounts', a);
        await this.setSetting('companyName', 'UMKM Saya');
        await this.setSetting('companyAddress', 'Indonesia');
        await this.setSetting('fiscalYearStart', '01');
        await this.setSetting('currency', 'Rp');
    },

    async getNextReference() {
        const journals = await this.getAll('journals');
        const now = new Date();
        const prefix = `JU-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
        let maxNum = 0;
        journals.forEach(j => {
            if (j.reference && j.reference.startsWith(prefix)) {
                const num = parseInt(j.reference.split('-').pop(), 10);
                if (num > maxNum) maxNum = num;
            }
        });
        return `${prefix}-${String(maxNum + 1).padStart(4, '0')}`;
    },

    async getAllAccountBalances(startDate = null, endDate = null) {
        const accounts = await this.getAll('accounts');
        const journals = await this.getAll('journals');
        const balances = {};
        accounts.forEach(acc => {
            balances[acc.id] = { ...acc, totalDebit: 0, totalCredit: 0, balance: 0 };
        });
        journals.forEach(journal => {
            if (startDate && journal.date < startDate) return;
            if (endDate && journal.date > endDate) return;
            journal.entries.forEach(entry => {
                if (balances[entry.accountId]) {
                    balances[entry.accountId].totalDebit += (entry.debit || 0);
                    balances[entry.accountId].totalCredit += (entry.credit || 0);
                }
            });
        });
        Object.values(balances).forEach(acc => {
            acc.balance = acc.normalBalance === 'debit' ? acc.totalDebit - acc.totalCredit : acc.totalCredit - acc.totalDebit;
        });
        return balances;
    }
};
