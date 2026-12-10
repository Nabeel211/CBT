# CBT Sekolah (HTML, CSS, JS)

Aplikasi ujian berbasis komputer untuk guru dan siswa. Berjalan penuh di browser; data disimpan di localStorage.

## Cara pakai
Buka `index.html` di browser (atau jalankan `npx serve .`).
Akun demo: guru / guru123, siswa / siswa123. Tidak ada pendaftaran mandiri: akun siswa dibuat oleh guru lewat tab Siswa (satu per satu atau impor banyak sekaligus).

## Struktur
- index.html: login dan pendaftaran
- student.html: dashboard siswa, pengerjaan ujian, riwayat nilai
- teacher.html: kelola ujian dan soal, lihat hasil, ekspor CSV
- css/style.css: gaya, responsif, mendukung mode gelap
- js/common.js: penyimpanan data, helper, data contoh
- js/auth.js, js/student.js, js/teacher.js: logika per halaman

## Fitur
Siswa: dashboard, token ujian, jadwal buka/tutup, timer, navigasi dan tanda ragu-ragu, deteksi pindah tab (kirim otomatis jika melewati batas), status lulus sesuai KKM, pembahasan jawaban, riwayat nilai, profil dan ganti password.
Guru: ringkasan, buat/edit/duplikat ujian, KKM, token, jadwal, impor soal dari teks, pembahasan per soal, hasil dengan filter dan ekspor CSV, analisis butir soal, izinkan ulang, kelola siswa (reset password, hapus).

## Impor soal dari Word
Di form ujian, klik "Pilih file Word (.docx)". Format per soal: pertanyaan, pilihan A sampai D (satu baris tiap pilihan), lalu "Jawaban: B", dan opsional "Bobot: 2" serta "Pembahasan: ...". Contoh ada di contoh/template-soal.docx. Pembacaan dilakukan di browser tanpa library tambahan. Penomoran otomatis Word (daftar bernomor/berhuruf) tidak terbaca, jadi ketik nomor dan huruf pilihan secara manual. Gambar, tabel, dan rumus tidak ikut terimpor. File .doc lama harus disimpan ulang sebagai .docx.

## Pembobotan
Setiap soal punya bobot (bawaan 1, boleh desimal). Nilai akhir = poin yang diperoleh / total bobot x 100. Bobot bisa diisi di form soal atau lewat impor teks (baris "Bobot: 2").

## Tampilan
Halaman login dengan latar animasi, mode terang/gelap manual (tombol di header), animasi masuk kartu, hitung naik pada angka statistik dan nilai, bilah waktu ujian, transisi antar soal, dan konfeti saat siswa lulus. Semua animasi berhenti jika perangkat memakai pengaturan kurangi gerakan.

## Catatan
Data tersimpan per browser sehingga guru dan siswa harus memakai browser yang sama. Password disimpan polos untuk keperluan demo. Untuk penggunaan nyata, pindahkan penyimpanan ke backend (misalnya Laravel/Node) dengan password ter-hash.
