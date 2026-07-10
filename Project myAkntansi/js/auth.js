/* ============================================================
   AUTH MODULE - Login, Register, Google Simulation
   ============================================================ */

const Auth = {
    SESSION_KEY: 'myakuntasi_session',

    isLoggedIn() {
        return !!localStorage.getItem(this.SESSION_KEY);
    },

    getUser() {
        const data = localStorage.getItem(this.SESSION_KEY);
        return data ? JSON.parse(data) : null;
    },

    login(profile) {
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(profile));
    },

    logout() {
        localStorage.removeItem(this.SESSION_KEY);
        location.reload();
    },

    init() {
        if (this.isLoggedIn()) {
            this.showApp();
            return true;
        }
        this.showLogin();
        this.setupLoginEvents();
        return false;
    },

    showLogin() {
        document.getElementById('loginPage').style.display = '';
        document.getElementById('mainApp').style.display = 'none';
        document.getElementById('loadingScreen').classList.add('hidden');
    },

    showApp() {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';

        const user = this.getUser();
        if (user) {
            const nameEl = document.getElementById('sidebarUserName');
            const roleEl = document.getElementById('sidebarUserRole');
            if (nameEl) nameEl.textContent = user.name || 'User';
            if (roleEl) roleEl.textContent = user.accountType === 'bisnis' ? 'Akun Bisnis' : 'Akun Individu';
        }
    },

    setupLoginEvents() {
        // Tab switching
        const tabLogin = document.getElementById('tabLogin');
        const tabRegister = document.getElementById('tabRegister');
        const formLogin = document.getElementById('formLogin');
        const formRegister = document.getElementById('formRegister');

        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabRegister.classList.remove('active');
            formLogin.classList.add('active');
            formRegister.classList.remove('active');
        });

        tabRegister.addEventListener('click', () => {
            tabRegister.classList.add('active');
            tabLogin.classList.remove('active');
            formRegister.classList.add('active');
            formLogin.classList.remove('active');
        });

        // Account type selector
        const typeIndividu = document.getElementById('typeIndividu');
        const typeBisnis = document.getElementById('typeBisnis');
        const bisnisFields = document.querySelectorAll('.bisnis-field');

        typeIndividu.addEventListener('click', () => {
            typeIndividu.classList.add('active');
            typeBisnis.classList.remove('active');
            bisnisFields.forEach(f => f.style.display = 'none');
            document.getElementById('labelNama').textContent = 'Nama Lengkap';
        });

        typeBisnis.addEventListener('click', () => {
            typeBisnis.classList.add('active');
            typeIndividu.classList.remove('active');
            bisnisFields.forEach(f => f.style.display = '');
            document.getElementById('labelNama').textContent = 'Nama Pemilik';
        });

        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;

            if (!email || !password) {
                this.showLoginError('Mohon isi email dan password.');
                return;
            }

            // Check stored credentials
            const storedUsers = JSON.parse(localStorage.getItem('myakuntasi_users') || '[]');
            const user = storedUsers.find(u => u.email === email);

            if (user && user.password === this.hashPassword(password)) {
                this.login(user);
                this.showApp();
                App.init().then(() => document.dispatchEvent(new CustomEvent('app:loggedIn')));
            } else if (user) {
                this.showLoginError('Password salah!');
            } else {
                this.showLoginError('Email tidak terdaftar. Silakan daftar terlebih dahulu.');
            }
        });

        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('registerName').value.trim();
            const email = document.getElementById('registerEmail').value.trim();
            const password = document.getElementById('registerPassword').value;
            const accountType = document.querySelector('input[name="accountType"]:checked').value;
            const business = document.getElementById('registerBusiness')?.value.trim() || '';
            const npwp = document.getElementById('registerNpwp')?.value.trim() || '';

            if (!name || !email || !password) {
                this.showLoginError('Mohon lengkapi semua field yang wajib.');
                return;
            }

            if (password.length < 6) {
                this.showLoginError('Password minimal 6 karakter.');
                return;
            }

            const storedUsers = JSON.parse(localStorage.getItem('myakuntasi_users') || '[]');
            if (storedUsers.find(u => u.email === email)) {
                this.showLoginError('Email sudah terdaftar. Silakan masuk.');
                return;
            }

            const profile = {
                name,
                email,
                password: this.hashPassword(password),
                accountType,
                businessName: business,
                npwp,
                authProvider: 'email',
                registeredAt: new Date().toISOString()
            };

            storedUsers.push(profile);
            localStorage.setItem('myakuntasi_users', JSON.stringify(storedUsers));

            this.login(profile);
            this.showApp();
            App.init().then(() => document.dispatchEvent(new CustomEvent('app:loggedIn')));
        });

        // Google login simulation
        document.getElementById('btnGoogleLogin').addEventListener('click', () => this.googleAuth());
        document.getElementById('btnGoogleRegister').addEventListener('click', () => this.googleAuth());
    },

    googleAuth() {
        const storedUsers = JSON.parse(localStorage.getItem('myakuntasi_users') || '[]');
        const googleUsers = storedUsers.filter(u => u.authProvider === 'google');

        if (googleUsers.length > 0) {
            this.showGoogleAccountSelector(googleUsers);
        } else {
            this.promptNewGoogleAccount();
        }
    },

    showGoogleAccountSelector(googleUsers) {
        const body = `
            <p style="color:var(--gray-500);margin-bottom:14px;font-size:0.85rem;">Pilih akun Google Anda yang tersimpan untuk masuk ke <strong>myAkuntasi</strong>:</p>
            <div class="google-accounts-list" style="display:flex;flex-direction:column;gap:10px;">
                ${googleUsers.map(u => `
                    <div class="google-account-item" data-email="${u.email}" style="display:flex;align-items:center;gap:12px;padding:12px;border:1.5px solid var(--gray-200);border-radius:10px;cursor:pointer;transition:all var(--transition-fast);">
                        <div style="width:36px;height:36px;background:var(--primary-bg);color:var(--primary);border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:1.1rem;flex-shrink:0;">
                            ${(u.name || 'G').charAt(0).toUpperCase()}
                        </div>
                        <div style="flex:1;text-align:left;min-width:0;overflow:hidden;">
                            <strong style="display:block;font-size:0.88rem;color:var(--gray-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.esc(u.name)}</strong>
                            <span style="font-size:0.75rem;color:var(--gray-500);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;">${this.esc(u.email)}</span>
                        </div>
                        <i class="fas fa-chevron-right" style="color:var(--gray-400);font-size:0.8rem;"></i>
                    </div>
                `).join('')}
            </div>
            <div style="margin-top:14px;text-align:center;">
                <button class="btn btn-ghost btn-sm btn-block" id="btnUseOtherGoogle" style="min-height:38px;">
                    <i class="fas fa-user-plus"></i> Gunakan Akun Google Lain
                </button>
            </div>
        `;

        const modalOverlay = document.getElementById('modalOverlay');
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalFooter = document.getElementById('modalFooter');

        if (!modalOverlay || !modalTitle || !modalBody || !modalFooter) return;

        modalTitle.innerHTML = '<i class="fab fa-google" style="color:#5194FF;"></i> Pilih Akun Google';
        modalBody.innerHTML = body;
        modalFooter.innerHTML = '<button class="btn btn-ghost" id="btnCancelGoogleSelect">Batal</button>';
        
        modalOverlay.classList.add('show');

        // Style elements hover effects
        const items = modalBody.querySelectorAll('.google-account-item');
        items.forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.style.borderColor = 'var(--primary-light)';
                item.style.background = 'var(--primary-bg)';
                item.style.transform = 'translateY(-1px)';
            });
            item.addEventListener('mouseleave', () => {
                item.style.borderColor = 'var(--gray-200)';
                item.style.background = 'transparent';
                item.style.transform = 'none';
            });
            item.addEventListener('click', () => {
                const email = item.dataset.email;
                const user = googleUsers.find(u => u.email === email);
                if (user) {
                    modalOverlay.classList.remove('show');
                    this.login(user);
                    this.showApp();
                    App.init().then(() => document.dispatchEvent(new CustomEvent('app:loggedIn')));
                }
            });
        });

        document.getElementById('btnUseOtherGoogle').addEventListener('click', () => {
            modalOverlay.classList.remove('show');
            this.promptNewGoogleAccount();
        });

        document.getElementById('btnCancelGoogleSelect').addEventListener('click', () => {
            modalOverlay.classList.remove('show');
        });
    },

    promptNewGoogleAccount() {
        const name = prompt('Masukkan nama Anda (simulasi Google Sign-In):');
        if (!name) return;

        const email = prompt('Masukkan email Anda:');
        if (!email) return;

        const profile = {
            name,
            email,
            accountType: 'individu',
            authProvider: 'google',
            registeredAt: new Date().toISOString()
        };

        const storedUsers = JSON.parse(localStorage.getItem('myakuntasi_users') || '[]');
        if (!storedUsers.find(u => u.email === email)) {
            storedUsers.push(profile);
            localStorage.setItem('myakuntasi_users', JSON.stringify(storedUsers));
        }

        this.login(profile);
        this.showApp();
        App.init().then(() => document.dispatchEvent(new CustomEvent('app:loggedIn')));
    },

    esc(str) {
        const d = document.createElement('div');
        d.textContent = str || '';
        return d.innerHTML;
    },

    showLoginError(msg) {
        // Create temporary error toast on login page
        const existing = document.querySelector('.login-error');
        if (existing) existing.remove();

        const div = document.createElement('div');
        div.className = 'login-error';
        div.style.cssText = 'background:#FEE2E2;color:#DC2626;padding:10px 16px;border-radius:8px;margin-bottom:14px;font-size:0.82rem;font-weight:500;display:flex;align-items:center;gap:8px;animation:fadeIn 0.3s ease;';
        div.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;

        const activeForm = document.querySelector('.login-form-container.active');
        activeForm.insertBefore(div, activeForm.firstChild);

        setTimeout(() => div.remove(), 5000);
    },

    hashPassword(password) {
        // Simple hash for demo (NOT for production!)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return 'h_' + Math.abs(hash).toString(36);
    }
};
