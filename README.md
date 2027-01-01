# Orbit Rescue — Tugas Besar Aljabar Linear (25TI2103)

Permainan 2D puzzle-action berbasis web dengan logika matematika di **Rust (WebAssembly)** dan visualisasi interaktif di **HTML5 Canvas**.

## Pembagian Anggota & Sektor (Kelas 2A — Kelompok 2)
- **Sektor 1 (Brankas Reaktor):** Aulia Rahmi Taufik (251524003) — T03 Invers Matriks (Gauss-Jordan) & T04 SPL Non-Homogen
- **Sektor 2 (Sabuk Asteroid):** Salwa Zaida Nasrullah (251524030) — T07 Operasi Vektor (Dot Product & Proyeksi) & T08 Kombinasi Linear dan Ruang Vektor
- **Sektor 3 (Inti AI & Ruang Cermin):** Tania Putri Ramadhani (251524031) — T12 Transformasi Linear & T13/T14 Nilai Eigen, Vektor Eigen, Ruang Eigen

## Cara Menjalankan
1. Jalankan unit test Rust:
   ```powershell
   cd game_wasm
   cargo test
   ```
2. Compile Rust ke WebAssembly:
   ```powershell
   wasm-pack build --target web --out-dir ../public/pkg
   ```
3. Jalankan server lokal untuk membuka game di browser:
   ```powershell
   cd ../public
   python -m http.server 8000
   ```
   Lalu buka `http://localhost:8000/` di browser.