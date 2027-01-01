# Rancangan Tugas Besar Aljabar Linear — Game **"Orbit Rescue"**

Dokumen ini berisi rangkuman lengkap rancangan game baru untuk **Tugas Besar Praktikum Aljabar Linear (25TI2103)** berdasarkan `Template_Laporan_Tugas_Besar_Aljabar_Linear (Deadline 9 Jan).pdf`. Dokumen ini disusun agar seluruh anggota kelompok (maupun AI yang membantu masing-masing anggota) langsung memahami konteks, pembagian tugas, topik terpilih, dan alur pengembangannya.

---

## 1. Konteks & Aturan Dasar

- **Deadline:** 9 Januari 2027.
- **Jumlah Anggota:** 3 orang (Kelas 2A / Kelompok 2):
  1. Aulia Rahmi Taufik (251524003)
  2. Salwa Zaida Nasrullah (251524030)
  3. Tania Putri Ramadhani (251524031)
  *(Pembagian sektor di bawah mengikuti urutan ini, silakan ditukar sesuai kesepakatan kelompok).*
- **Aturan Pembuatan Game:**
  - Tugas Besar ini **membangun game baru dari nol** (tidak mengumpulkan ulang game praktikum `starter1–5` / *Vector Valley* dari Sprint 01–05, karena topik-topik di sana sudah dinilai pada praktikum sebelumnya).
  - Setiap anggota wajib memilih **minimal 2 topik** dari daftar topik yang tersedia di template (total minimal 6 topik untuk 3 orang).
  - Game harus memiliki visual/mekanik interaktif yang langsung dikendalikan oleh perhitungan aljabar linear (bukan sekadar form kuis), serta mendukung **eksperimen perubahan parameter (Bab 4.7)** dan **penyimpanan progres/database (Bab 4.8)**.

---

## 2. Konsep Game: **"Orbit Rescue"** (Misi Penyelamatan Stasiun Antariksa)

- **Genre:** 2D Puzzle-Action berbasis web (HTML5 Canvas untuk visualisasi + logika matematika di Rust/WASM atau JavaScript, serta backend ringan dengan SQLite untuk login dan penyimpanan progres).
- **Alur Cerita:** Sebuah stasiun antariksa terkunci akibat badai magnetik. Pemain mengendalikan drone penyelamat yang harus melewati **3 Sektor** untuk memulihkan sistem dan menyalakan kembali reaktor utama.
- **Arsitektur Game (Agar Adil & Bisa Dikerjakan Paralel):**
  - **Hub Utama (Dikerjakan Bersama):** Halaman login, menu/peta pemilihan sektor (Sektor 1, Sektor 2, Sektor 3), HUD progres, dan penyimpanan progres ke database.
  - **3 Sektor Independen:** Masing-masing anggota memegang **1 Sektor penuh** (1 modul perhitungan matematika + 1 tampilan Canvas interaktif + 1 bagian analisis di Bab 4 laporan).

---

## 3. Pembagian Anggota, Sektor, dan Topik Terpilih (2 Topik per Orang)

| Sektor | Anggota | Topik Terpilih | Muncul di Game Sebagai |
| :--- | :--- | :--- | :--- |
| **Sektor 1: Brankas Reaktor** | Anggota 1 (Aulia) | **T03** Invers Matriks (Eliminasi Gauss-Jordan)<br>**T04** SPL Non-Homogen dan 3 Tipe Solusi | Dekripsi kode kunci brankas menggunakan $A^{-1}$, dan penyeimbang katup daya yang menampilkan grafik dua garis (unik, sejajar, atau berimpit). |
| **Sektor 2: Sabuk Asteroid** | Anggota 2 (Salwa) | **T07** Operasi Vektor (Dot Product & Proyeksi Vektor)<br>**T08** Kombinasi Linear dan Ruang Vektor | Navigasi drone dengan panah kecepatan $\mathbf{v}$, angin $\mathbf{a}$, dan proyeksi $\text{proj}_{\mathbf{a}}\mathbf{v}$; serta pendorong vektor basis $c_1\mathbf{b}_1 + c_2\mathbf{b}_2 = \mathbf{target}$. |
| **Sektor 3: Inti AI & Ruang Cermin** | Anggota 3 (Tania) | **T12** Transformasi Linear pada Vektor dan Matriks<br>**T13/T14** Nilai Eigen, Vektor Eigen, dan Ruang Eigen | Matriks $A$ membelokkan laser dan mengubah bentuk persegi satuan di grid; perisai drone diarahkan tepat ke arah vektor eigen $A\mathbf{v} = \lambda\mathbf{v}$. |

### Alasan Pemilihan Topik Ini
1. **Sesuai dengan rancangan visual (mockup):** Seluruh topik langsung terlihat dan bisa dimainkan secara visual di Canvas.
2. **Beban kerja seimbang:** Setiap sektor memiliki 1 topik perhitungan aljabar dan 1 topik yang memiliki umpan balik visual langsung di layar.
3. **Saling melengkapi:** Determinan ($\det(A) \neq 0$) otomatis ikut digunakan di Sektor 1 sebagai syarat keberadaan invers, meski tidak dihitung sebagai topik terpisah.

---

## 4. Rincian Mekanik & Ilustrasi per Sektor

### Sektor 1 — *Brankas Reaktor* (Anggota 1)
- **Tampilan Layar:** Kiri menampilkan ruangan reaktor dengan pintu brankas terkunci dan drone; kanan menampilkan panel **"Penyeimbang Katup Daya"** dengan grafik 2D dua garis, input koefisien SPL ($a_1x + b_1y = c_1$, $a_2x + b_2y = c_2$), input matriks kunci $2\times 2$, dan tombol *"Periksa jawaban"*.
- **Mekanik 1 (T04 — SPL Non-Homogen & 3 Tipe Solusi):** Pemain mengatur koefisien dua saluran daya. Grafik 2D menggambar kedua garis secara *real-time*:
  - **Berpotongan di 1 titik (Solusi Unik):** Daya stabil → pintu brankas terbuka.
  - **Sejajar (Tidak Konsisten):** Sistem korslet → gagal.
  - **Berimpit (Solusi Tak Hingga):** Daya ambigu/overload → gagal.
- **Mekanik 2 (T03 — Invers Matriks Gauss-Jordan):** Pemain menentukan matriks kunci $2\times 2$ dan menghitung inversnya ($A^{-1}$) untuk mendekripsi kode akses brankas.

### Sektor 2 — *Sabuk Asteroid* (Anggota 2)
- **Tampilan Layar:** Arena luar angkasa berisi asteroid dan landasan pendaratan (*target*). Pada drone digambar panah vektor kecepatan $\mathbf{v}$ (cyan), vektor angin $\mathbf{a}$ (oranye), dan panah proyeksi $\text{proj}_{\mathbf{a}}\mathbf{v}$ (putus-putus). Panel kanan berisi slider skalar $c_1, c_2$, persamaan $c_1\mathbf{b}_1 + c_2\mathbf{b}_2 = \mathbf{target}$, dan pembacaan hasil kali titik $\mathbf{v} \cdot \mathbf{a}$.
- **Mekanik 1 (T07 — Operasi Vektor, Dot Product, & Proyeksi):** Pemain mengatur vektor dorong sambil memantau proyeksi kecepatan terhadap arah angin/badai agar drone lolos dari celah asteroid, serta memakai *dot product* untuk mengecek orientasi drone terhadap radar/target ($\mathbf{u} \cdot \mathbf{v} > 0$).
- **Mekanik 2 (T08 — Kombinasi Linear & Ruang Vektor):** Drone hanya memiliki 2 vektor pendorong $\mathbf{b}_1, \mathbf{b}_2$. Pemain mengatur skalar $(c_1, c_2)$ agar kombinasi linear $c_1\mathbf{b}_1 + c_2\mathbf{b}_2$ tepat mengenai koordinat landasan target.

### Sektor 3 — *Inti AI & Ruang Cermin* (Anggota 3)
- **Tampilan Layar:** Ruangan cermin dengan inti AI bercahaya, sinar laser yang memantul, serta grid koordinat yang menampilkan persegi satuan yang ditransformasikan (rotasi/shear) oleh matriks $2\times 2$ dan garis arah vektor eigen ($A\mathbf{v} = \lambda\mathbf{v}$). Panel kanan berisi input entri Matriks $A$ ($2\times 2$), tampilan nilai eigen $\lambda$, dan slider *Sudut Perisai*.
- **Mekanik 1 (T12 — Transformasi Linear):** Pemain memasukkan/mengubah matriks transformasi $2\times 2$ untuk membelokkan lintasan laser atau mentransformasikan objek di grid agar mengenai cermin/sensor.
- **Mekanik 2 (T13/T14 — Nilai Eigen, Vektor Eigen, & Ruang Eigen):** Inti AI memancarkan medan transformasi matriks $A$. Pemain harus mengarahkan perisai tepat sejajar dengan arah vektor eigen $\mathbf{v}$ (arah yang tidak berputar saat dikenai $A$, hanya memanjang/memendek sebesar $\lambda$) untuk menetralkan dan memantulkan serangan ke inti AI.

---

## 5. Keadilan Beban Kerja & Pemetaan ke Template Laporan

### Pembagian Kode
- **Bersama:** Kerangka web, halaman login, peta pemilihan sektor, dan sistem penyimpanan progres (SQLite / save file).
- **Per Anggota:** 1 file logika matematika (fungsi-fungsi aljabar + unit test) + 1 file tampilan/interaksi Canvas untuk sektor masing-masing.

### Pembagian Laporan (Mengacu Template Tugas Besar)
- **Dikerjakan Bersama / Dibagi Rata:**
  - Ringkasan, Bab 1 (Pendahuluan), Bab 2 (Landasan Teori & Pemodelan), Bab 3.1 (Deskripsi Permainan), Bab 3.3 (Implementasi Arsitektur), Bab 4.8 (Pengujian Lengkap & Penyimpanan Progres), Bab 5 (Kesimpulan & Saran), Daftar Pustaka, dan Lampiran A–D.
- **Dikerjakan Per Anggota (Sesuai Sektor):**
  - **Bab 3.2 (Tabel 3-1):** Tiap anggota mengisi baris topik miliknya (momen permainan, masukan pemain, fungsi & berkas, dampak & data tersimpan).
  - **Bab 4 (Perhitungan, Pengujian, Pembahasan):**
    - Anggota 1 menulis **Subbab 4.2** (Analisis Matriks, Invers, dan SPL).
    - Anggota 2 menulis **Subbab 4.3 & 4.4** (Analisis Vektor, Proyeksi, dan Kombinasi Linear/Ruang Vektor).
    - Anggota 3 menulis **Subbab 4.5** (Analisis Transformasi Linear, Nilai Eigen, Vektor Eigen, dan Ruang Eigen).
  - **Bab 4.7 (Eksperimen Perubahan Parameter):** Tiap anggota menyumbang minimal 1 baris eksperimen dari sektornya (misal: Anggota 1 mengubah matriks hingga hampir singular; Anggota 2 mengubah sudut dua vektor basis hingga hampir sejajar; Anggota 3 mengubah entri matriks $A$ dari nilai eigen riil menjadi akar kembar/kompleks).

> **Catatan Penting Soal Template:**
> 1. Penomoran topik di template tidak konsisten: di Bab 3 eigen tertulis `T1` (salah ketik dari `T13`), sedangkan di Bab 4 eigen adalah `T14`. Selalu tulis **nama topik di samping kodenya** agar jelas.
> 2. Untuk subbab/topik yang tidak diambil (misalnya T01, T02, T05, T06, T09, T10, T11, dan Bab 4.6), tanyakan ke dosen apakah subbab kosong tersebut dihapus atau diberi keterangan *"Tidak diambil"*.
> 3. Tanyakan juga ke dosen apakah kerangka teknis (login/Axum/SQLite/WASM) dari praktikum boleh dipakai ulang selama game, tema, soal, dan fungsi aljabarnya dibuat baru dari nol.

---

## 6. Langkah Selanjutnya (Checklist)

1. **Konfirmasi ke dosen** mengenai 3 hal di atas (penggunaan ulang kerangka server/login, perlakuan terhadap topik yang tidak dipilih di laporan, serta kecukupan 2 topik per orang).
2. **Tentukan teknologi (Tech Stack):** Pilih apakah ingin menggunakan HTML5 Canvas + JS/TS murni (lebih cepat untuk membuat visual interaktif) dengan backend sederhana (Node/Python/Rust + SQLite), atau tetap menggunakan Rust + WASM + Axum.
3. **Buat kontrak fungsi (Input & Output)** untuk masing-masing sektor sebelum mulai ngoding, sehingga tiap anggota bisa bekerja paralel tanpa bentrok.
4. **Buat repositori GitHub baru** (terpisah dari `AlinGame-2` yang berisi `starter1–5`) dengan struktur folder yang rapi (`hub/` atau `shared/`, `sector1/`, `sector2/`, `sector3/`).
