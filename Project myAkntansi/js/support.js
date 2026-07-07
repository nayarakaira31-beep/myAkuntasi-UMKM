/* ============================================================
   SUPPORT MODULE - Bantuan & Dukungan, Kritik & Saran
   Email: studiodevelopmentmarsel@gmail.com
   ============================================================ */
const Support = {
    SUPPORT_EMAIL: 'studiodevelopmentmarsel@gmail.com',

    init() {},

    render() {
        const page = document.getElementById('page-support');
        page.innerHTML = `
            <div class="page-header">
                <div class="page-header-title"><div class="icon-circle"><i class="fas fa-headset"></i></div><h2>Bantuan & Dukungan</h2></div>
            </div>

            <div class="support-grid">
                <!-- Left: FAQ & Guide -->
                <div>
                    <div class="card mb-2">
                        <div class="card-header"><h3><i class="fas fa-question-circle"></i> FAQ - Pertanyaan Umum</h3></div>
                        <div class="card-body" id="faqContainer">
                            ${this.renderFAQ()}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header"><h3><i class="fas fa-book"></i> Panduan Penggunaan</h3></div>
                        <div class="card-body">
                            <ul style="list-style:none;display:flex;flex-direction:column;gap:10px;">
                                <li style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--primary-bg);border-radius:var(--radius-sm);">
                                    <span style="width:28px;height:28px;background:var(--primary);color:var(--white);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">1</span>
                                    <span style="font-size:0.84rem"><strong>Dashboard</strong> — Lihat ringkasan keuangan real-time</span>
                                </li>
                                <li style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--success-light);border-radius:var(--radius-sm);">
                                    <span style="width:28px;height:28px;background:var(--success);color:var(--white);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">2</span>
                                    <span style="font-size:0.84rem"><strong>Pemasukan & Pengeluaran</strong> — Catat semua transaksi harian</span>
                                </li>
                                <li style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--warning-light);border-radius:var(--radius-sm);">
                                    <span style="width:28px;height:28px;background:var(--warning);color:var(--white);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">3</span>
                                    <span style="font-size:0.84rem"><strong>Kas, Hutang & Piutang</strong> — Kelola arus kas dan kewajiban</span>
                                </li>
                                <li style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--info-light);border-radius:var(--radius-sm);">
                                    <span style="width:28px;height:28px;background:var(--info);color:var(--white);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">4</span>
                                    <span style="font-size:0.84rem"><strong>Laporan</strong> — Lihat laporan keuangan lengkap (Neraca, Laba Rugi, dll.)</span>
                                </li>
                                <li style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--danger-light);border-radius:var(--radius-sm);">
                                    <span style="width:28px;height:28px;background:var(--danger);color:var(--white);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">5</span>
                                    <span style="font-size:0.84rem"><strong>Backup</strong> — Export/Import data JSON secara berkala</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <!-- Right: Contact & Feedback -->
                <div>
                    <div class="card mb-2">
                        <div class="card-header"><h3><i class="fas fa-envelope"></i> Kontak Dukungan</h3></div>
                        <div class="card-body">
                            <div style="text-align:center;padding:16px;">
                                <div style="width:64px;height:64px;background:var(--primary-bg);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:1.5rem;color:var(--primary);margin-bottom:12px;">
                                    <i class="fas fa-headset"></i>
                                </div>
                                <h4 style="color:var(--gray-800);margin-bottom:4px;">Tim Support myAkuntasi</h4>
                                <p style="font-size:0.82rem;color:var(--gray-500);margin-bottom:14px;">Kami siap membantu Anda</p>
                                <a href="mailto:${this.SUPPORT_EMAIL}" class="btn btn-primary" style="text-decoration:none">
                                    <i class="fas fa-envelope"></i> ${this.SUPPORT_EMAIL}
                                </a>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header"><h3><i class="fas fa-comment-dots"></i> Kritik & Saran</h3></div>
                        <div class="card-body">
                            <form id="feedbackForm">
                                <div class="form-group">
                                    <label class="form-label">Nama</label>
                                    <input type="text" class="form-control" id="fbName" placeholder="Nama Anda">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Email</label>
                                    <input type="email" class="form-control" id="fbEmail" placeholder="email@example.com">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Tipe</label>
                                    <select class="form-control" id="fbType">
                                        <option value="saran">💡 Saran</option>
                                        <option value="kritik">📝 Kritik</option>
                                        <option value="bug">🐛 Laporan Bug</option>
                                        <option value="fitur">✨ Permintaan Fitur</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Pesan <span class="required">*</span></label>
                                    <textarea class="form-control" id="fbMessage" rows="4" placeholder="Tuliskan kritik, saran, atau masukan Anda..." required></textarea>
                                </div>
                                <button type="submit" class="btn btn-primary btn-block">
                                    <i class="fas fa-paper-plane"></i> Kirim Masukan
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>`;

        // Setup FAQ toggles
        document.querySelectorAll('.faq-item').forEach(item => {
            item.addEventListener('click', () => item.classList.toggle('open'));
        });

        // Setup feedback form
        document.getElementById('feedbackForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const message = document.getElementById('fbMessage').value.trim();
            if (!message) { App.toast('Mohon tulis pesan Anda.', 'warning'); return; }

            const name = document.getElementById('fbName').value.trim() || 'Anonim';
            const email = document.getElementById('fbEmail').value.trim() || '-';
            const type = document.getElementById('fbType').value;

            // Open mailto link
            const subject = encodeURIComponent(`[myAkuntasi UMKM] ${type.charAt(0).toUpperCase()+type.slice(1)} dari ${name}`);
            const body = encodeURIComponent(`Nama: ${name}\nEmail: ${email}\nTipe: ${type}\n\nPesan:\n${message}`);
            window.open(`mailto:${this.SUPPORT_EMAIL}?subject=${subject}&body=${body}`, '_blank');

            App.toast('Terima kasih atas masukan Anda! Email client akan terbuka.', 'success');
            document.getElementById('feedbackForm').reset();
        });
    },

    renderFAQ() {
        const faqs = [
            { q: 'Apakah data saya aman?', a: 'Data disimpan di browser Anda menggunakan IndexedDB. Data tidak dikirim ke server manapun. Untuk keamanan ekstra, gunakan fitur PIN di Pengaturan dan backup data secara berkala.' },
            { q: 'Bagaimana cara backup data?', a: 'Klik tombol "Export" di topbar atau di halaman Pengaturan. Data akan di-download sebagai file JSON yang bisa di-import kembali kapan saja.' },
            { q: 'Apa itu Pajak UMKM 0.5%?', a: 'Berdasarkan PP 55 Tahun 2022, UMKM dikenakan PPh Final 0.5% dari omzet bruto. UMKM dengan omzet ≤ Rp 500 juta/tahun dibebaskan dari pajak ini.' },
            { q: 'Bagaimana cara mencatat transaksi?', a: 'Gunakan menu Pemasukan untuk mencatat pendapatan dan menu Pengeluaran untuk mencatat biaya. Untuk pencatatan formal, gunakan Jurnal Umum.' },
            { q: 'Apa perbedaan Kas dan Pemasukan?', a: 'Pemasukan mencatat semua pendapatan, sedangkan Kas khusus melacak arus uang tunai masuk dan keluar. Keduanya saling melengkapi.' },
            { q: 'Apakah data bisa diakses di perangkat lain?', a: 'Data disimpan lokal di browser. Untuk memindahkan ke perangkat lain, export data sebagai JSON dan import di perangkat tujuan.' },
        ];
        return faqs.map(f => `
            <div class="faq-item">
                <div class="faq-question"><span>${f.q}</span><i class="fas fa-chevron-down"></i></div>
                <div class="faq-answer">${f.a}</div>
            </div>`).join('');
    }
};
