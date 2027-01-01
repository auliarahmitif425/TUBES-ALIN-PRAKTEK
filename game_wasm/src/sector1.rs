//! Sektor 1 - Brankas Reaktor: T03 (invers Gauss-Jordan) dan T04 (SPL non-homogen).

use serde::Serialize;
use wasm_bindgen::prelude::*;

/// Selisih di bawah nilai ini dianggap nol.
const EPS: f64 = 1e-6;

#[derive(Serialize, Debug, PartialEq)]
#[serde(tag = "jenis", rename_all = "snake_case")]
pub enum Solusi {
    Unik { x: f64, y: f64 },
    TidakAda,
    TakHingga,
}

#[derive(Serialize, Debug)]
pub struct Langkah {
    pub operasi: String,
    pub matriks: Vec<Vec<f64>>,
}

#[derive(Serialize, Debug)]
pub struct HasilInvers {
    /// None jika matriks singular.
    pub invers: Option<[[f64; 2]; 2]>,
    pub langkah: Vec<Langkah>,
}

fn catat(log: &mut Vec<Langkah>, operasi: String, m: &[Vec<f64>]) {
    log.push(Langkah { operasi, matriks: m.to_vec() });
}

/// Eliminasi Gauss-Jordan pada `kolom` pertama. Mengembalikan rank dan langkah OBE.
fn gauss_jordan(m: &mut [Vec<f64>], kolom: usize) -> (usize, Vec<Langkah>) {
    let mut log = Vec::new();
    let mut r = 0;
    for k in 0..kolom {
        let Some(p) = (r..m.len()).find(|&i| m[i][k].abs() >= EPS) else { continue };
        if p != r {
            m.swap(p, r);
            catat(&mut log, format!("B{} <-> B{}", r + 1, p + 1), m);
        }
        let pivot = m[r][k];
        if (pivot - 1.0).abs() >= EPS {
            m[r].iter_mut().for_each(|v| *v /= pivot);
            catat(&mut log, format!("B{} = B{} / ({})", r + 1, r + 1, pivot), m);
        }
        for i in 0..m.len() {
            let f = m[i][k];
            if i != r && f.abs() >= EPS {
                for j in 0..m[i].len() {
                    m[i][j] -= f * m[r][j];
                }
                catat(&mut log, format!("B{} = B{} - ({}) B{}", i + 1, i + 1, f, r + 1), m);
            }
        }
        r += 1;
        if r == m.len() {
            break;
        }
    }
    (r, log)
}

/// a1 x + b1 y = c1 ; a2 x + b2 y = c2
pub fn selesaikan_spl(a1: f64, b1: f64, c1: f64, a2: f64, b2: f64, c2: f64) -> Solusi {
    let mut m = vec![vec![a1, b1, c1], vec![a2, b2, c2]];
    let (rank, _) = gauss_jordan(&mut m, 2);
    // Baris 0x + 0y = c dengan c bukan nol berarti tidak konsisten.
    if m.iter().skip(rank).any(|b| b[2].abs() >= EPS) {
        Solusi::TidakAda
    } else if rank == 2 {
        Solusi::Unik { x: m[0][2], y: m[1][2] }
    } else {
        Solusi::TakHingga
    }
}

/// Invers [[a, b], [c, d]] melalui [A | I] -> [I | A^-1].
pub fn invers_2x2(a: f64, b: f64, c: f64, d: f64) -> HasilInvers {
    let mut m = vec![vec![a, b, 1.0, 0.0], vec![c, d, 0.0, 1.0]];
    let (rank, langkah) = gauss_jordan(&mut m, 2);
    let invers = (rank == 2).then(|| [[m[0][2], m[0][3]], [m[1][2], m[1][3]]]);
    HasilInvers { invers, langkah }
}

/// Dekripsi x = A^-1 y. None jika A singular.
pub fn dekripsi(a: f64, b: f64, c: f64, d: f64, y1: f64, y2: f64) -> Option<(f64, f64)> {
    let n = invers_2x2(a, b, c, d).invers?;
    Some((n[0][0] * y1 + n[0][1] * y2, n[1][0] * y1 + n[1][1] * y2))
}

// Pembungkus untuk JavaScript (keluaran berupa teks JSON).
#[wasm_bindgen]
pub fn s1_spl(a1: f64, b1: f64, c1: f64, a2: f64, b2: f64, c2: f64) -> String {
    serde_json::to_string(&selesaikan_spl(a1, b1, c1, a2, b2, c2)).unwrap()
}

#[wasm_bindgen]
pub fn s1_invers(a: f64, b: f64, c: f64, d: f64) -> String {
    serde_json::to_string(&invers_2x2(a, b, c, d)).unwrap()
}

#[wasm_bindgen]
pub fn s1_dekripsi(a: f64, b: f64, c: f64, d: f64, y1: f64, y2: f64) -> String {
    serde_json::to_string(&dekripsi(a, b, c, d, y1, y2)).unwrap()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dekat(a: f64, b: f64) -> bool {
        (a - b).abs() < EPS
    }

    #[test]
    fn spl_unik() {
        // x + y = 5, x - y = 1
        match selesaikan_spl(1.0, 1.0, 5.0, 1.0, -1.0, 1.0) {
            Solusi::Unik { x, y } => assert!(dekat(x, 3.0) && dekat(y, 2.0)),
            s => panic!("{s:?}"),
        }
    }

    #[test]
    fn spl_sejajar_dan_berimpit() {
        assert_eq!(selesaikan_spl(1.0, 1.0, 2.0, 2.0, 2.0, 5.0), Solusi::TidakAda);
        assert_eq!(selesaikan_spl(1.0, 1.0, 2.0, 2.0, 2.0, 4.0), Solusi::TakHingga);
    }

    #[test]
    fn spl_baris_nol() {
        assert_eq!(selesaikan_spl(0.0, 0.0, 3.0, 1.0, 1.0, 2.0), Solusi::TidakAda);
        assert_eq!(selesaikan_spl(0.0, 0.0, 0.0, 1.0, 1.0, 2.0), Solusi::TakHingga);
    }

    #[test]
    fn invers_normal() {
        let n = invers_2x2(2.0, 1.0, 5.0, 3.0).invers.unwrap();
        for (hasil, benar) in n.concat().iter().zip([3.0, -1.0, -5.0, 2.0]) {
            assert!(dekat(*hasil, benar));
        }
    }

    #[test]
    fn invers_tukar_baris_dan_singular() {
        let h = invers_2x2(0.0, 1.0, 1.0, 0.0);
        assert_eq!(h.invers, Some([[0.0, 1.0], [1.0, 0.0]]));
        assert_eq!(h.langkah[0].operasi, "B1 <-> B2");
        assert!(invers_2x2(1.0, 2.0, 2.0, 4.0).invers.is_none());
    }

    #[test]
    fn dekripsi_kode() {
        let (x, y) = dekripsi(2.0, 1.0, 5.0, 3.0, 11.0, 29.0).unwrap();
        assert!(dekat(x, 4.0) && dekat(y, 3.0));
    }
}