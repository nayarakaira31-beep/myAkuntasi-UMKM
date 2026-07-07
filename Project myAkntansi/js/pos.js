/* ============================================================
   POS MODULE - Kasir + Barcode Scanner (FIXED)
   Terintegrasi: Inventory, Pemasukan, Kas
   ============================================================ */
const POS = {
    cart: [],
    scanner: null,
    isScanning: false,
    _lastScan: '',
    _lastScanTime: 0,
    _productCache: [],

    async init() {
        // Pre-cache products
        try { this._productCache = await DB.getAll('inventory'); } catch(e) {}
    },

    async refresh() {
        // Stop scanner before re-render to prevent orphaned video streams
        await this.stopScannerSafe();
        try { this._productCache = await DB.getAll('inventory'); } catch(e) {}
        this.render();
    },

    render() {
        const page = document.getElementById('page-pos');
        if (!page) return;

        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title">
                    <div class="icon-circle" style="background:linear-gradient(135deg,#7C3AED,#A78BFA)"><i class="fas fa-cash-register"></i></div>
                    <h2>Kasir</h2>
                </div>
                <div class="page-header-actions">
                    <button class="btn btn-accent" id="btnSalesHistory"><i class="fas fa-history"></i> Riwayat</button>
                    <button class="btn btn-primary" id="btnNewTx"><i class="fas fa-plus"></i> Baru</button>
                </div>
            </div>

            <div class="pos-layout">
                <!-- LEFT: Scanner + Product Search -->
                <div class="pos-left">
                    <!-- Scanner Card -->
                    <div class="card mb-2">
                        <div class="card-header">
                            <h3><i class="fas fa-barcode"></i> Scan Barcode</h3>
                            <div style="display:flex;gap:6px">
                                <button class="btn btn-sm btn-ghost" id="btnSwitchCam" title="Ganti Kamera" style="display:none">
                                    <i class="fas fa-sync-alt"></i>
                                </button>
                                <button class="btn btn-sm btn-primary" id="btnToggleScan">
                                    <i class="fas fa-camera" id="scanIcon"></i> <span id="scanBtnText">Mulai Scan</span>
                                </button>
                            </div>
                        </div>
                        <div class="card-body">
                            <!-- Scanner viewport - ALWAYS in DOM, shown/hidden via CSS -->
                            <div id="scannerContainer" class="scanner-container" style="display:none;">
                                <div id="barcodeReader" class="scanner-viewport"></div>
                            </div>
                            <div id="scanStatus" class="scan-status" style="display:none;"></div>

                            <!-- Manual barcode input -->
                            <div class="pos-search-group mt-1">
                                <div class="pos-input-wrapper">
                                    <i class="fas fa-barcode pos-input-icon"></i>
                                    <input type="text" class="form-control pos-search-input" id="posSearchInput"
                                        placeholder="Ketik barcode atau cari nama produk..." inputmode="text" autocomplete="off">
                                </div>
                                <button class="btn btn-primary" id="btnPosSearch"><i class="fas fa-search"></i></button>
                            </div>
                        </div>
                    </div>

                    <!-- Search Results -->
                    <div class="card" id="searchResultsCard" style="display:none;">
                        <div class="card-header">
                            <h3><i class="fas fa-search"></i> Hasil Pencarian</h3>
                            <button class="btn btn-sm btn-ghost" id="btnCloseSearch"><i class="fas fa-times"></i></button>
                        </div>
                        <div class="card-body no-padding" id="searchResults"></div>
                    </div>

                    <!-- Quick Products -->
                    <div class="card" id="quickProductsCard">
                        <div class="card-header">
                            <h3><i class="fas fa-boxes-stacked"></i> Produk Tersedia</h3>
                            <span class="badge badge-blue" id="productCount">0</span>
                        </div>
                        <div class="card-body no-padding" id="quickProducts"></div>
                    </div>
                </div>

                <!-- RIGHT: Cart + Totals -->
                <div class="pos-right">
                    <div class="pos-cart-card">
                        <div class="pos-cart-header">
                            <div class="pos-cart-title">
                                <i class="fas fa-shopping-cart"></i>
                                <span>Keranjang</span>
                                <span class="badge badge-blue" id="cartBadge">0</span>
                            </div>
                            <button class="btn btn-sm btn-ghost" id="btnClearCart" title="Kosongkan" style="color:#fff;opacity:0.7">
                                <i class="fas fa-trash-alt"></i>
                            </button>
                        </div>

                        <div class="pos-cart-items" id="cartItems">
                            <div class="pos-cart-empty" id="cartEmpty">
                                <i class="fas fa-shopping-cart"></i>
                                <p>Keranjang kosong</p>
                                <span>Scan barcode atau cari produk</span>
                            </div>
                        </div>

                        <div class="pos-cart-summary">
                            <div class="pos-summary-row">
                                <span>Subtotal</span>
                                <span id="posSubtotal">Rp 0</span>
                            </div>
                            <div class="pos-summary-row">
                                <span>Diskon</span>
                                <div class="pos-discount-input">
                                    <input type="number" class="form-control" id="posDiscount" value="0" min="0" style="width:100px;text-align:right;min-height:34px;">
                                    <span>Rp</span>
                                </div>
                            </div>
                            <div class="pos-summary-row pos-total-row">
                                <span>TOTAL</span>
                                <span id="posTotal">Rp 0</span>
                            </div>
                        </div>

                        <div class="pos-pay-section">
                            <button class="pos-pay-btn" id="btnPay" disabled>
                                <i class="fas fa-credit-card"></i> BAYAR
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;

        this.setupEvents();
        this.loadQuickProducts();
        this.renderCart();
    },

    setupEvents() {
        const $ = id => document.getElementById(id);

        $('btnToggleScan').addEventListener('click', () => this.toggleScanner());
        $('btnPosSearch').addEventListener('click', () => this.searchProduct());
        $('posSearchInput').addEventListener('keyup', (e) => {
            if (e.key === 'Enter') this.searchProduct();
        });
        $('btnCloseSearch').addEventListener('click', () => {
            $('searchResultsCard').style.display = 'none';
        });
        $('btnClearCart').addEventListener('click', () => {
            if (this.cart.length === 0) return;
            App.confirm('Kosongkan keranjang?', () => { this.cart = []; this.renderCart(); });
        });
        $('btnPay').addEventListener('click', () => this.showPaymentModal());
        $('btnNewTx').addEventListener('click', () => this.newTransaction());
        $('btnSalesHistory').addEventListener('click', () => this.showHistory());
        $('posDiscount').addEventListener('input', () => this.updateTotals());
    },

    // ===== BARCODE SCANNER (FIXED) =====
    async toggleScanner() {
        if (this.isScanning) {
            await this.stopScanner();
        } else {
            await this.startScanner();
        }
    },

    async startScanner() {
        const container = document.getElementById('scannerContainer');
        const readerEl = document.getElementById('barcodeReader');
        const btnText = document.getElementById('scanBtnText');
        const icon = document.getElementById('scanIcon');

        // Check if library is loaded
        if (typeof Html5Qrcode === 'undefined') {
            App.toast('Library barcode scanner belum dimuat. Periksa koneksi internet Anda.', 'error');
            return;
        }

        // Check dynamically if browser supports mediaDevices / camera API
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            App.toast('Kamera tidak didukung di browser ini. Gunakan koneksi aman HTTPS atau localhost.', 'error');
            this.showScanStatus('⚠️ Browser memblokir akses kamera (membutuhkan HTTPS / Koneksi Aman). Gunakan input barcode manual di bawah.', 'error');
            return;
        }

        // Show container BEFORE initializing scanner
        container.style.display = 'block';
        // Clear any previous scanner content
        readerEl.innerHTML = '';

        // Update button state immediately
        btnText.textContent = 'Memulai...';
        icon.className = 'fas fa-spinner fa-spin';

        try {
            // Check camera availability first
            const devices = await Html5Qrcode.getCameras();
            if (!devices || devices.length === 0) {
                throw new Error('NotFoundError: tidak ada kamera');
            }

            // Show camera switch button if multiple cameras
            const switchBtn = document.getElementById('btnSwitchCam');
            if (devices.length > 1 && switchBtn) {
                switchBtn.style.display = 'inline-flex';
                this._cameraDevices = devices;
                if (typeof this._currentCameraIdx === 'undefined') {
                    this._currentCameraIdx = 0;
                }
                switchBtn.onclick = () => this.switchCamera();
            }

            // Create new scanner instance (correct signature: constructor only takes element ID and verbose flag)
            this.scanner = new Html5Qrcode('barcodeReader', { verbose: false });

            // Calculate optimal scan box size based on container width
            const containerWidth = container.clientWidth || 320;
            const qrboxWidth = Math.min(280, containerWidth - 40);
            const qrboxHeight = Math.min(160, Math.round(qrboxWidth * 0.57));

            // Select active camera or default back camera
            let cameraToUse;
            if (this._cameraDevices && this._cameraDevices.length > 0 && typeof this._currentCameraIdx !== 'undefined') {
                cameraToUse = this._cameraDevices[this._currentCameraIdx].id;
            } else {
                cameraToUse = { facingMode: 'environment' };
            }

            // Prepare safe format array
            const formats = window.Html5QrcodeSupportedFormats ? [
                window.Html5QrcodeSupportedFormats.EAN_13,
                window.Html5QrcodeSupportedFormats.EAN_8,
                window.Html5QrcodeSupportedFormats.CODE_128,
                window.Html5QrcodeSupportedFormats.CODE_39,
                window.Html5QrcodeSupportedFormats.UPC_A,
                window.Html5QrcodeSupportedFormats.UPC_E,
                window.Html5QrcodeSupportedFormats.QR_CODE
            ] : [];

            // Configuration for start() method
            const config = {
                fps: 10,
                qrbox: { width: qrboxWidth, height: qrboxHeight },
                aspectRatio: 1.5,
                disableFlip: false,
                formatsToSupport: formats,
                experimentalFeatures: { useBarCodeDetectorIfSupported: true }
            };

            try {
                if (typeof cameraToUse === 'object') {
                    // Try environment (back) camera first
                    await this.scanner.start(
                        { facingMode: 'environment' },
                        config,
                        (decodedText) => this.onScanSuccess(decodedText),
                        () => {} // ignore scan errors
                    );
                } else {
                    // Use explicitly selected camera ID
                    await this.scanner.start(
                        cameraToUse,
                        config,
                        (decodedText) => this.onScanSuccess(decodedText),
                        () => {}
                    );
                }
            } catch (envErr) {
                console.warn('Selected camera mode failed, trying first available device:', envErr);
                // Fallback: use first available camera by device ID
                await this.scanner.start(
                    devices[0].id,
                    config,
                    (decodedText) => this.onScanSuccess(decodedText),
                    () => {}
                );
            }

            this.isScanning = true;
            btnText.textContent = 'Stop Scan';
            icon.className = 'fas fa-stop';
            this.showScanStatus('📷 Kamera aktif — arahkan ke barcode...', 'info');

        } catch (err) {
            console.error('Scanner start error:', err);
            container.style.display = 'none';
            btnText.textContent = 'Mulai Scan';
            icon.className = 'fas fa-camera';

            // Provide specific error messages
            let msg = 'Tidak bisa mengakses kamera.';
            const errStr = String(err);
            if (errStr.includes('NotAllowedError') || errStr.includes('Permission')) {
                msg = 'Izin kamera ditolak. Buka pengaturan browser → izinkan kamera untuk situs ini.';
            } else if (errStr.includes('NotFoundError') || errStr.includes('tidak ada kamera')) {
                msg = 'Tidak ada kamera yang terdeteksi pada perangkat ini. Gunakan input barcode manual.';
            } else if (errStr.includes('NotReadableError') || errStr.includes('in use')) {
                msg = 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi kamera lain dan coba lagi.';
            } else if (errStr.includes('OverconstrainedError')) {
                msg = 'Kamera tidak mendukung konfigurasi yang diminta. Coba ganti kamera.';
            }

            App.toast(msg, 'error');
            this.showScanStatus('❌ ' + msg, 'error');
        }
    },

    async switchCamera() {
        if (!this._cameraDevices || this._cameraDevices.length < 2) return;
        this._currentCameraIdx = (this._currentCameraIdx + 1) % this._cameraDevices.length;
        await this.stopScannerSafe();
        // Short delay to allow cleanup
        setTimeout(() => this.startScanner(), 300);
    },

    async stopScanner() {
        const container = document.getElementById('scannerContainer');
        const btnText = document.getElementById('scanBtnText');
        const icon = document.getElementById('scanIcon');
        const switchBtn = document.getElementById('btnSwitchCam');

        try {
            if (this.scanner && this.isScanning) {
                await this.scanner.stop();
            }
        } catch (e) {
            console.warn('Stop scanner warning:', e);
        }

        try {
            if (this.scanner) {
                this.scanner.clear();
            }
        } catch (e) {
            // clear() may fail if element was removed, that's OK
        }

        this.scanner = null;
        this.isScanning = false;

        if (container) container.style.display = 'none';
        if (btnText) btnText.textContent = 'Mulai Scan';
        if (icon) icon.className = 'fas fa-camera';
        if (switchBtn) switchBtn.style.display = 'none';
        this.hideScanStatus();
    },

    // Safe version for re-render scenarios where DOM elements may be gone
    async stopScannerSafe() {
        try {
            if (this.scanner && this.isScanning) {
                await this.scanner.stop();
            }
        } catch (e) {}
        try {
            if (this.scanner) this.scanner.clear();
        } catch (e) {}
        this.scanner = null;
        this.isScanning = false;
    },

    async onScanSuccess(barcode) {
        if (!barcode) return;
        // Debounce: prevent double scan within 2 seconds
        if (this._lastScan === barcode && Date.now() - this._lastScanTime < 2000) return;
        this._lastScan = barcode;
        this._lastScanTime = Date.now();

        // Play beep sound
        this.playBeep();

        // Search product by barcode or SKU
        const inventory = await DB.getAll('inventory');
        const product = inventory.find(p =>
            (p.barcode && p.barcode === barcode) ||
            (p.sku && p.sku === barcode)
        );

        if (product) {
            this.addToCartById(product.id);
            this.showScanStatus(`✅ ${product.name} ditambahkan ke keranjang`, 'success');
        } else {
            this.showScanStatus(`❌ Barcode "${barcode}" tidak ditemukan`, 'error');
            // Open the quick add modal automatically
            this.showQuickAddProductModal(barcode);
        }
    },

    async showQuickAddProductModal(barcode) {
        // Pause scanning to allow focus on user input
        const wasScanning = this.isScanning;
        await this.stopScanner();

        const body = `
            <p class="text-gray mb-2">Barcode <strong>${App.esc(barcode)}</strong> belum terdaftar. Tambahkan produk secara otomatis ke dalam sistem:</p>
            <form id="quickAddProductForm" onsubmit="event.preventDefault();">
                <div class="form-group">
                    <label class="form-label">Nama Barang <span class="required">*</span></label>
                    <input type="text" class="form-control" id="quickName" placeholder="Contoh: Kopi Susu Instan" required autofocus>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Harga Beli (Rp)</label>
                        <input type="number" class="form-control" id="quickBuyPrice" value="0" min="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Harga Jual (Rp) <span class="required">*</span></label>
                        <input type="number" class="form-control" id="quickSellPrice" value="0" min="0" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Stok Awal</label>
                        <input type="number" class="form-control" id="quickStock" value="10" min="0">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Kategori</label>
                        <input type="text" class="form-control" id="quickCategory" placeholder="Makanan / Minuman">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label"><i class="fas fa-barcode"></i> Barcode (Otomatis)</label>
                    <input type="text" class="form-control" id="quickBarcode" value="${App.esc(barcode)}" readonly style="background:var(--gray-100);">
                </div>
            </form>
        `;

        const footer = `
            <button class="btn btn-ghost" id="btnCancelQuickAdd">Batal</button>
            <button class="btn btn-primary" id="btnSaveQuickAdd"><i class="fas fa-save"></i> Simpan & Tambah</button>
        `;

        App.showModal('<i class="fas fa-plus-circle"></i> Tambah Produk Cepat', body, footer);

        // Auto focus name input
        setTimeout(() => {
            const input = document.getElementById('quickName');
            if (input) input.focus();
        }, 300);

        document.getElementById('btnCancelQuickAdd').addEventListener('click', () => {
            App.hideModal();
            // If they cancel, resume scanning if they were scanning previously
            if (wasScanning) this.startScanner();
        });

        document.getElementById('btnSaveQuickAdd').addEventListener('click', async () => {
            const name = document.getElementById('quickName').value.trim();
            const buyPrice = parseFloat(document.getElementById('quickBuyPrice').value) || 0;
            const sellPrice = parseFloat(document.getElementById('quickSellPrice').value) || 0;
            const stock = parseInt(document.getElementById('quickStock').value) || 0;
            const category = document.getElementById('quickCategory').value.trim() || 'Umum';

            if (!name) {
                App.toast('Nama barang wajib diisi!', 'warning');
                return;
            }
            if (sellPrice <= 0) {
                App.toast('Harga jual harus lebih besar dari 0!', 'warning');
                return;
            }

            const data = {
                name,
                sku: barcode,
                barcode,
                category,
                buyPrice,
                sellPrice,
                stock,
                minStock: 2,
                unit: 'pcs'
            };

            try {
                const newId = await DB.add('inventory', data);
                App.hideModal();
                App.toast(`Produk "${name}" berhasil didaftarkan!`, 'success');
                
                // Refresh POS products cache
                try { this._productCache = await DB.getAll('inventory'); } catch(e) {}
                this.loadQuickProducts();

                // Auto add the newly created product to cart
                data.id = newId;
                this.addToCart(data);

                // Resume scanning
                if (wasScanning) {
                    setTimeout(() => this.startScanner(), 500);
                }

            } catch (e) {
                App.toast('Gagal menyimpan produk: ' + e.message, 'error');
            }
        });
    },

    showScanStatus(msg, type) {
        const el = document.getElementById('scanStatus');
        if (!el) return;
        el.style.display = 'flex';
        el.className = `scan-status scan-status-${type}`;
        el.innerHTML = `<i class="fas fa-${type === 'info' ? 'info-circle' : type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i> ${msg}`;
        if (type === 'success') setTimeout(() => {
            if (this.isScanning) this.showScanStatus('📷 Kamera aktif — arahkan ke barcode...', 'info');
            else this.hideScanStatus();
        }, 3000);
    },

    hideScanStatus() {
        const el = document.getElementById('scanStatus');
        if (el) el.style.display = 'none';
    },

    playBeep() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 1200;
            gain.gain.value = 0.3;
            osc.start();
            osc.stop(ctx.currentTime + 0.12);
        } catch (e) {}
    },

    // ===== PRODUCT SEARCH =====
    async searchProduct() {
        const query = document.getElementById('posSearchInput').value.trim().toLowerCase();
        if (!query) return;

        const inventory = await DB.getAll('inventory');

        // Check exact barcode/SKU match first (auto-add)
        const exactMatch = inventory.find(p =>
            (p.barcode && p.barcode.toLowerCase() === query) ||
            (p.sku && p.sku.toLowerCase() === query)
        );
        if (exactMatch) {
            this.addToCartById(exactMatch.id);
            document.getElementById('posSearchInput').value = '';
            document.getElementById('posSearchInput').focus();
            document.getElementById('searchResultsCard').style.display = 'none';
            return;
        }

        // Fuzzy name search
        const results = inventory.filter(p =>
            (p.name || '').toLowerCase().includes(query) ||
            (p.barcode || '').toLowerCase().includes(query) ||
            (p.sku || '').toLowerCase().includes(query) ||
            (p.category || '').toLowerCase().includes(query)
        );

        const card = document.getElementById('searchResultsCard');
        const container = document.getElementById('searchResults');

        if (results.length === 0) {
            card.style.display = 'block';
            container.innerHTML = `<div class="empty-state" style="padding:24px;text-align:center;">
                <div class="empty-state-icon"><i class="fas fa-search"></i></div>
                <h4>Tidak Ditemukan</h4>
                <p>Tidak ada produk untuk "${App.esc(query)}"</p>
                <button class="btn btn-sm btn-primary mt-2" onclick="POS.showQuickAddProductModal('${App.esc(query)}')">
                    <i class="fas fa-plus"></i> Tambah Cepat "${App.esc(query)}"
                </button>
            </div>`;
            return;
        }

        card.style.display = 'block';
        container.innerHTML = `<div class="table-container"><table class="table"><tbody>
            ${results.map(p => `<tr>
                <td style="width:36px"><div style="width:36px;height:36px;background:var(--primary-bg);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--primary)">
                    <i class="fas fa-box"></i></div></td>
                <td><strong>${App.esc(p.name)}</strong><br>
                    <span class="text-xs text-gray">${p.barcode ? 'BC: ' + App.esc(p.barcode) : ''} ${p.sku ? '| SKU: ' + App.esc(p.sku) : ''}</span></td>
                <td class="text-right"><span class="text-bold">${App.formatCurrency(p.sellPrice || 0)}</span><br>
                    <span class="text-xs ${p.stock <= (p.minStock || 0) ? 'stock-low' : 'text-gray'}">Stok: ${p.stock || 0} ${p.unit || 'pcs'}</span></td>
                <td style="width:50px"><button class="btn btn-sm btn-success btn-icon-only" onclick="POS.addToCartById(${p.id})" title="Tambah">
                    <i class="fas fa-plus"></i></button></td>
            </tr>`).join('')}</tbody></table></div>`;

        document.getElementById('posSearchInput').value = '';
    },

    async loadQuickProducts() {
        const inventory = await DB.getAll('inventory');
        this._productCache = inventory;
        const available = inventory.filter(p => (p.stock || 0) > 0).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        const el = document.getElementById('quickProducts');
        const countEl = document.getElementById('productCount');
        if (countEl) countEl.textContent = available.length;

        if (available.length === 0) {
            el.innerHTML = `<div class="empty-state" style="padding:24px;">
                <div class="empty-state-icon"><i class="fas fa-boxes-stacked"></i></div>
                <h4>Belum Ada Produk</h4>
                <p>Tambahkan produk di menu Stok Barang terlebih dulu</p>
                <button class="btn btn-sm btn-primary" onclick="App.navigateTo('inventory')"><i class="fas fa-plus"></i> Ke Stok Barang</button></div>`;
            return;
        }

        el.innerHTML = `<div class="pos-product-grid">${available.map(p => `
            <div class="pos-product-item" onclick="POS.addToCartById(${p.id})">
                <div class="pos-product-icon"><i class="fas fa-box"></i></div>
                <div class="pos-product-info">
                    <div class="pos-product-name">${App.esc(p.name)}</div>
                    <div class="pos-product-price">${App.formatCurrency(p.sellPrice || 0)}</div>
                    <div class="pos-product-stock text-xs ${p.stock <= (p.minStock || 0) ? 'stock-low' : 'text-gray'}">Stok: ${p.stock || 0}</div>
                </div>
            </div>`).join('')}</div>`;
    },

    // ===== CART MANAGEMENT =====

    // Safe method - fetch product from DB by id (avoids JSON.stringify in onclick)
    async addToCartById(productId) {
        const product = await DB.get('inventory', productId);
        if (!product) { App.toast('Produk tidak ditemukan', 'error'); return; }
        this.addToCart(product);
    },

    addToCart(product) {
        if (typeof product === 'string') {
            try { product = JSON.parse(product); } catch (e) { return; }
        }
        if ((product.stock || 0) <= 0) {
            App.toast(`Stok "${product.name}" habis!`, 'error');
            return;
        }

        const existingIdx = this.cart.findIndex(c => c.id === product.id);
        if (existingIdx >= 0) {
            if (this.cart[existingIdx].qty >= (product.stock || 0)) {
                App.toast(`Stok "${product.name}" tidak cukup!`, 'warning');
                return;
            }
            this.cart[existingIdx].qty += 1;
        } else {
            this.cart.push({
                id: product.id,
                name: product.name,
                barcode: product.barcode || '',
                price: product.sellPrice || 0,
                stock: product.stock || 0,
                unit: product.unit || 'pcs',
                qty: 1
            });
        }

        this.playBeep();
        this.renderCart();
        App.toast(`${product.name} ditambahkan`, 'success');
    },

    removeFromCart(idx) {
        this.cart.splice(idx, 1);
        this.renderCart();
    },

    updateCartQty(idx, newQty) {
        if (newQty <= 0) { this.removeFromCart(idx); return; }
        if (newQty > this.cart[idx].stock) {
            App.toast('Melebihi stok tersedia!', 'warning');
            return;
        }
        this.cart[idx].qty = newQty;
        this.renderCart();
    },

    renderCart() {
        const container = document.getElementById('cartItems');
        const badge = document.getElementById('cartBadge');
        const payBtn = document.getElementById('btnPay');

        if (!container) return;

        const totalItems = this.cart.reduce((s, c) => s + c.qty, 0);
        if (badge) badge.textContent = totalItems;
        if (payBtn) payBtn.disabled = this.cart.length === 0;

        if (this.cart.length === 0) {
            container.innerHTML = `<div class="pos-cart-empty">
                <i class="fas fa-shopping-cart"></i>
                <p>Keranjang kosong</p>
                <span>Scan barcode atau cari produk</span></div>`;
            this.updateTotals();
            return;
        }

        container.innerHTML = this.cart.map((item, idx) => `
            <div class="pos-cart-item">
                <div class="pos-item-info">
                    <div class="pos-item-name">${App.esc(item.name)}</div>
                    <div class="pos-item-price">${App.formatCurrency(item.price)} / ${item.unit}</div>
                </div>
                <div class="pos-item-qty">
                    <button class="pos-qty-btn" onclick="POS.updateCartQty(${idx},${item.qty - 1})"><i class="fas fa-minus"></i></button>
                    <span class="pos-qty-value">${item.qty}</span>
                    <button class="pos-qty-btn" onclick="POS.updateCartQty(${idx},${item.qty + 1})"><i class="fas fa-plus"></i></button>
                </div>
                <div class="pos-item-subtotal">${App.formatCurrency(item.price * item.qty)}</div>
                <button class="pos-item-remove" onclick="POS.removeFromCart(${idx})"><i class="fas fa-times"></i></button>
            </div>`).join('');

        this.updateTotals();
    },

    updateTotals() {
        const subtotal = this.cart.reduce((s, c) => s + (c.price * c.qty), 0);
        const discount = parseFloat(document.getElementById('posDiscount')?.value) || 0;
        const total = Math.max(0, subtotal - discount);

        const sub = document.getElementById('posSubtotal');
        const tot = document.getElementById('posTotal');
        if (sub) sub.textContent = App.formatCurrency(subtotal);
        if (tot) tot.textContent = App.formatCurrency(total);
    },

    getTotal() {
        const subtotal = this.cart.reduce((s, c) => s + (c.price * c.qty), 0);
        const discount = parseFloat(document.getElementById('posDiscount')?.value) || 0;
        return Math.max(0, subtotal - discount);
    },

    // ===== PAYMENT =====
    showPaymentModal() {
        if (this.cart.length === 0) return;
        const total = this.getTotal();

        const body = `
            <div class="pos-payment-summary">
                <div class="pos-payment-total-label">Total Pembayaran</div>
                <div class="pos-payment-total-value">${App.formatCurrency(total)}</div>
            </div>
            <div class="form-group mt-2">
                <label class="form-label"><i class="fas fa-wallet"></i> Metode Pembayaran</label>
                <select class="form-control" id="payMethod">
                    <option value="Tunai">💵 Tunai</option>
                    <option value="Transfer">🏦 Transfer Bank</option>
                    <option value="E-Wallet">📱 E-Wallet (QRIS/GoPay/OVO)</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label"><i class="fas fa-money-bill"></i> Jumlah Bayar (Rp)</label>
                <input type="number" class="form-control" id="payAmount" value="${total}" min="0"
                    style="font-size:1.2rem;font-weight:700;" inputmode="numeric">
            </div>
            <div class="pos-change-display" id="changeDisplay">
                <div class="pos-change-label">Kembalian</div>
                <div class="pos-change-value" id="changeValue">Rp 0</div>
            </div>`;

        const footer = `<button class="btn btn-ghost" onclick="App.hideModal()">Batal</button>
            <button class="btn btn-success" id="btnConfirmPay" style="min-width:160px">
                <i class="fas fa-check-circle"></i> Proses Pembayaran
            </button>`;

        App.showModal('<i class="fas fa-credit-card"></i> Pembayaran', body, footer);

        // Calculate change on input
        const payAmountInput = document.getElementById('payAmount');
        const updateChange = () => {
            const paid = parseFloat(payAmountInput.value) || 0;
            const change = paid - total;
            document.getElementById('changeValue').textContent = App.formatCurrency(Math.max(0, change));
            document.getElementById('changeDisplay').className =
                `pos-change-display ${change >= 0 ? 'pos-change-ok' : 'pos-change-insufficient'}`;
        };
        payAmountInput.addEventListener('input', updateChange);
        updateChange();

        document.getElementById('btnConfirmPay').addEventListener('click', () => {
            const method = document.getElementById('payMethod').value;
            const paid = parseFloat(payAmountInput.value) || 0;
            if (paid < total) {
                App.toast('Jumlah bayar kurang!', 'error');
                return;
            }
            this.processPayment(method, paid);
        });
    },

    async processPayment(method, amountPaid) {
        const subtotal = this.cart.reduce((s, c) => s + (c.price * c.qty), 0);
        const discount = parseFloat(document.getElementById('posDiscount')?.value) || 0;
        const total = this.getTotal();
        const change = amountPaid - total;
        const today = new Date().toISOString().split('T')[0];

        try {
            // 1. Save sale record
            const sale = {
                date: today,
                items: this.cart.map(c => ({
                    productId: c.id, name: c.name, barcode: c.barcode,
                    qty: c.qty, price: c.price, subtotal: c.price * c.qty
                })),
                subtotal, discount, total,
                paymentMethod: method, amountPaid, change,
                timestamp: new Date().toISOString()
            };
            const saleId = await DB.add('sales', sale);

            // 2. Deduct inventory stock
            for (const item of this.cart) {
                const product = await DB.get('inventory', item.id);
                if (product) {
                    product.stock = Math.max(0, (product.stock || 0) - item.qty);
                    await DB.put('inventory', product);
                }
            }

            // 3. Record income (Pemasukan)
            await DB.add('income', {
                date: today,
                category: 'Penjualan',
                description: `Penjualan Kasir #${saleId} (${this.cart.length} produk)`,
                amount: total,
                paymentMethod: method
            });

            // 4. Record cash entry
            await DB.add('cash', {
                date: today,
                type: 'masuk',
                description: `Penjualan Kasir #${saleId}`,
                amount: total,
                reference: `SALE-${saleId}`
            });

            App.hideModal();
            sale.id = saleId;
            this.showReceipt(sale);

        } catch (e) {
            App.toast('Gagal memproses pembayaran: ' + e.message, 'error');
        }
    },

    // ===== RECEIPT =====
    async showReceipt(sale) {
        const companyName = await DB.getSetting('companyName') || 'UMKM Saya';
        const companyAddr = await DB.getSetting('companyAddress') || '';

        const body = `
            <div class="receipt" id="receiptContent">
                <div class="receipt-header">
                    <div class="receipt-logo"><i class="fas fa-chart-pie"></i></div>
                    <h3>${App.esc(companyName)}</h3>
                    ${companyAddr ? `<p>${App.esc(companyAddr)}</p>` : ''}
                    <div class="receipt-divider">================================</div>
                    <p>No: SALE-${sale.id} | ${App.formatDate(sale.date)}</p>
                    <p>${new Date(sale.timestamp).toLocaleTimeString('id-ID')}</p>
                    <div class="receipt-divider">================================</div>
                </div>

                <div class="receipt-items">
                    ${sale.items.map(item => `
                        <div class="receipt-item">
                            <div class="receipt-item-name">${App.esc(item.name)}</div>
                            <div class="receipt-item-detail">
                                <span>${item.qty} x ${App.formatCurrency(item.price)}</span>
                                <span>${App.formatCurrency(item.subtotal)}</span>
                            </div>
                        </div>`).join('')}
                </div>

                <div class="receipt-divider">--------------------------------</div>

                <div class="receipt-totals">
                    <div class="receipt-row"><span>Subtotal</span><span>${App.formatCurrency(sale.subtotal)}</span></div>
                    ${sale.discount > 0 ? `<div class="receipt-row"><span>Diskon</span><span>-${App.formatCurrency(sale.discount)}</span></div>` : ''}
                    <div class="receipt-divider">================================</div>
                    <div class="receipt-row receipt-grand-total"><span>TOTAL</span><span>${App.formatCurrency(sale.total)}</span></div>
                    <div class="receipt-divider">================================</div>
                    <div class="receipt-row"><span>Bayar (${sale.paymentMethod})</span><span>${App.formatCurrency(sale.amountPaid)}</span></div>
                    <div class="receipt-row"><span>Kembalian</span><span>${App.formatCurrency(sale.change)}</span></div>
                </div>

                <div class="receipt-footer">
                    <div class="receipt-divider">================================</div>
                    <p>Terima kasih atas pembelian Anda!</p>
                    <p class="text-xs">myAkuntasi UMKM</p>
                </div>
            </div>`;

        const footer = `
            <button class="btn btn-ghost" id="btnCloseReceipt">Tutup</button>
            <button class="btn btn-accent" id="btnPrintReceipt"><i class="fas fa-print"></i> Cetak</button>
            <button class="btn btn-primary" id="btnNewTxFromReceipt"><i class="fas fa-plus"></i> Transaksi Baru</button>`;

        App.showModal('<i class="fas fa-receipt"></i> Struk Pembayaran', body, footer);

        document.getElementById('btnCloseReceipt').addEventListener('click', () => {
            App.hideModal();
            this.cart = [];
            this.renderCart();
            this.loadQuickProducts();
        });

        document.getElementById('btnPrintReceipt').addEventListener('click', () => {
            const receiptHtml = document.getElementById('receiptContent').innerHTML;
            const printWin = window.open('', '_blank', 'width=400,height=600');
            if (!printWin) {
                App.toast('Pop-up diblokir. Izinkan pop-up untuk mencetak struk.', 'warning');
                return;
            }
            printWin.document.write(`<!DOCTYPE html><html><head><title>Struk</title>
                <style>body{font-family:'Courier New',monospace;font-size:12px;padding:10px;max-width:300px;margin:0 auto;}
                .receipt-header{text-align:center;margin-bottom:8px;}
                .receipt-header h3{margin:4px 0;font-size:16px;}
                .receipt-header p{margin:2px 0;font-size:11px;}
                .receipt-logo{font-size:20px;color:#09216C;}
                .receipt-divider{text-align:center;color:#999;font-size:10px;margin:4px 0;}
                .receipt-item{margin:4px 0;}
                .receipt-item-name{font-weight:bold;}
                .receipt-item-detail{display:flex;justify-content:space-between;}
                .receipt-row{display:flex;justify-content:space-between;margin:3px 0;}
                .receipt-grand-total{font-weight:bold;font-size:14px;}
                .receipt-footer{text-align:center;margin-top:8px;}
                .receipt-footer p{margin:2px 0;font-size:11px;}
                </style></head><body>${receiptHtml}</body></html>`);
            printWin.document.close();
            setTimeout(() => printWin.print(), 300);
        });

        document.getElementById('btnNewTxFromReceipt').addEventListener('click', () => {
            App.hideModal();
            this.newTransaction();
        });
    },

    // ===== SALES HISTORY =====
    async showHistory() {
        const sales = await DB.getAll('sales');
        const sorted = [...sales].sort((a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date));
        const totalSales = sorted.reduce((s, sale) => s + (sale.total || 0), 0);

        const body = `
            <div class="pos-history-summary">
                <div class="summary-grid">
                    <div class="summary-card card-green" style="margin:0">
                        <div class="summary-icon"><i class="fas fa-receipt"></i></div>
                        <div class="summary-content">
                            <div class="summary-label">Total Penjualan</div>
                            <div class="summary-value">${App.formatCurrency(totalSales)}</div>
                        </div>
                    </div>
                    <div class="summary-card card-blue" style="margin:0">
                        <div class="summary-icon"><i class="fas fa-shopping-cart"></i></div>
                        <div class="summary-content">
                            <div class="summary-label">Jumlah Transaksi</div>
                            <div class="summary-value">${sorted.length}</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="table-container mt-2" style="max-height:400px;overflow-y:auto;">
                ${sorted.length === 0 ? `<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-receipt"></i></div><h4>Belum Ada Penjualan</h4></div>` :
                `<table class="table"><thead><tr><th>No</th><th>Tanggal</th><th>Item</th><th>Metode</th><th class="text-right">Total</th><th class="text-center">Aksi</th></tr></thead>
                <tbody>${sorted.map(s => `<tr>
                    <td><span class="badge badge-blue">SALE-${s.id}</span></td>
                    <td>${App.formatDate(s.date)}<br><span class="text-xs text-gray">${s.timestamp ? new Date(s.timestamp).toLocaleTimeString('id-ID') : ''}</span></td>
                    <td>${(s.items || []).length} produk</td>
                    <td><span class="badge badge-green">${s.paymentMethod || '-'}</span></td>
                    <td class="text-right text-bold">${App.formatCurrency(s.total || 0)}</td>
                    <td class="text-center"><button class="btn btn-sm btn-accent btn-icon-only" onclick="POS.viewSale(${s.id})" title="Detail"><i class="fas fa-eye"></i></button></td>
                </tr>`).join('')}</tbody></table>`}
            </div>`;

        App.showModal('<i class="fas fa-history"></i> Riwayat Penjualan', body,
            `<button class="btn btn-ghost" onclick="App.hideModal()">Tutup</button>`, 'lg');
    },

    async viewSale(id) {
        const sale = await DB.get('sales', id);
        if (!sale) return;
        App.hideModal();
        setTimeout(() => this.showReceipt(sale), 300);
    },

    // ===== HELPERS =====
    newTransaction() {
        this.cart = [];
        if (document.getElementById('posDiscount')) document.getElementById('posDiscount').value = 0;
        this.renderCart();
        this.loadQuickProducts();
        const input = document.getElementById('posSearchInput');
        if (input) { input.value = ''; input.focus(); }
        App.toast('Transaksi baru dimulai', 'info');
    }
};
