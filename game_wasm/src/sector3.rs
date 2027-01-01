//! Sektor 3 - Inti AI & Ruang Cermin: T12 (Transformasi Linear) dan T13/T14 (Nilai & Vektor Eigen)

use serde::Serialize;
use wasm_bindgen::prelude::*;

/// Selisih di bawah nilai ini dianggap nol
const EPS: f64 = 1e-6;

#[derive(Serialize, Debug, PartialEq)]
pub struct HasilTransformasi {
    pub vektor_hasil: [f64; 2],
    pub persegi_satuan: [[f64; 2]; 4],
}

/// T12: Menerapkan transformasi linear A * v pada vektor 2D
pub fn transformasi_linear(a: [[f64; 2]; 2], v: [f64; 2]) -> [f64; 2] {
    [
        a[0][0] * v[0] + a[0][1] * v[1],
        a[1][0] * v[0] + a[1][1] * v[1],
    ]
}

/// T12: Mentransformasikan 4 titik sudut persegi satuan [0,1] x [0,1] untuk grid Canvas
pub fn transformasi_persegi_satuan(a: [[f64; 2]; 2]) -> [[f64; 2]; 4] {
    let sudut = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]];
    [
        transformasi_linear(a, sudut[0]),
        transformasi_linear(a, sudut[1]),
        transformasi_linear(a, sudut[2]),
        transformasi_linear(a, sudut[3]),
    ]
}

#[wasm_bindgen]
pub fn sector3_transformasi(a00: f64, a01: f64, a10: f64, a11: f64, vx: f64, vy: f64) -> String {
    let a = [[a00, a01], [a10, a11]];
    let hasil = HasilTransformasi {
        vektor_hasil: transformasi_linear(a, [vx, vy]),
        persegi_satuan: transformasi_persegi_satuan(a),
    };
    serde_json::to_string(&hasil).unwrap_or_default()
}

#[derive(Serialize, Debug, PartialEq)]
pub struct HasilEigen {
    /// None jika nilai eigen berupa bilangan kompleks (kasus batas)
    pub nilai_eigen: Option<[f64; 2]>,
    pub vektor_eigen_1: Option<[f64; 2]>,
    pub vektor_eigen_2: Option<[f64; 2]>,
}

#[derive(Serialize, Debug, PartialEq)]
pub struct HasilVerifikasi {
    pub valid: bool,
    pub residu: f64,
}

/// T13/T14: Menghitung nilai eigen riil matriks 2x2 dari det(A - lambda*I) = 0
/// Mengembalikan Some((l1, l2)) terurut menaik, atau None jika akar kompleks
pub fn nilai_eigen_2x2(a: [[f64; 2]; 2]) -> Option<(f64, f64)> {
    let trace = a[0][0] + a[1][1];
    let det = a[0][0] * a[1][1] - a[0][1] * a[1][0];
    let diskriminan = trace * trace - 4.0 * det;

    if diskriminan < -EPS {
        return None;
    }

    let akar = diskriminan.max(0.0).sqrt();
    let l1 = (trace - akar) / 2.0;
    let l2 = (trace + akar) / 2.0;

    if l1 <= l2 {
        Some((l1, l2))
    } else {
        Some((l2, l1))
    }
}

/// T13/T14: Mencari satu vektor eigen non-nol ternormalisasi dari (A - lambda*I)v = 0
/// Mengembalikan None jika lambda bukan nilai eigen matriks A
pub fn vektor_eigen_2x2(a: [[f64; 2]; 2], lambda: f64) -> Option<[f64; 2]> {
    let m00 = a[0][0] - lambda;
    let m01 = a[0][1];
    let m10 = a[1][0];
    let m11 = a[1][1] - lambda;

    let det_cek = m00 * m11 - m01 * m10;
    if det_cek.abs() > 1e-4 {
        return None;
    }

    let norm_b1 = m00.hypot(m01);
    let norm_b2 = m10.hypot(m11);

    // Matriks skalar (A = lambda * I): semua vektor non nol adalah vektor eigen
    if norm_b1 < EPS && norm_b2 < EPS {
        return Some([1.0, 0.0]);
    }

    let (vx, vy) = if norm_b1 >= norm_b2 {
        (-m01, m00)
    } else {
        (-m11, m10)
    };

    let panjang = vx.hypot(vy);
    if panjang < EPS {
        return None;
    }

    Some([vx / panjang, vy / panjang])
}

/// T13/T14: Memverifikasi ||A*v - lambda*v|| <= tol * ||v|| dengan ||v|| > EPS
pub fn verifikasi_vektor_eigen(
    a: [[f64; 2]; 2],
    lambda: f64,
    v: [f64; 2],
    tol: f64,
) -> HasilVerifikasi {
    let norm_v = v[0].hypot(v[1]);
    if norm_v <= EPS || tol < 0.0 {
        return HasilVerifikasi {
            valid: false,
            residu: f64::INFINITY,
        };
    }

    let av = transformasi_linear(a, v);
    let residu = (av[0] - lambda * v[0]).hypot(av[1] - lambda * v[1]);

    HasilVerifikasi {
        valid: residu <= tol * norm_v,
        residu,
    }
}

#[wasm_bindgen]
pub fn sector3_eigen(a00: f64, a01: f64, a10: f64, a11: f64) -> String {
    let a = [[a00, a01], [a10, a11]];
    let hasil = match nilai_eigen_2x2(a) {
        Some((l1, l2)) => HasilEigen {
            nilai_eigen: Some([l1, l2]),
            vektor_eigen_1: vektor_eigen_2x2(a, l1),
            vektor_eigen_2: vektor_eigen_2x2(a, l2),
        },
        None => HasilEigen {
            nilai_eigen: None,
            vektor_eigen_1: None,
            vektor_eigen_2: None,
        },
    };
    serde_json::to_string(&hasil).unwrap_or_default()
}

#[wasm_bindgen]
pub fn sector3_verifikasi_perisai(
    a00: f64,
    a01: f64,
    a10: f64,
    a11: f64,
    lambda: f64,
    vx: f64,
    vy: f64,
) -> String {
    let a = [[a00, a01], [a10, a11]];
    let hasil = verifikasi_vektor_eigen(a, lambda, [vx, vy], 1e-2);
    serde_json::to_string(&hasil).unwrap_or_default()
}


#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uji_transformasi_linear_shear() {
        let a = [[1.0, 1.0], [0.0, 1.0]];
        assert_eq!(transformasi_linear(a, [2.0, 3.0]), [5.0, 3.0]);
        assert_eq!(
            transformasi_persegi_satuan(a),
            [[0.0, 0.0], [1.0, 0.0], [2.0, 1.0], [1.0, 1.0]]
        );
    }

    #[test]
    fn uji_eigen_kasus_normal() {
        let a = [[4.0, 1.0], [2.0, 3.0]];
        let (l1, l2) = nilai_eigen_2x2(a).expect("harus punya nilai eigen riil");
        assert!((l1 - 2.0).abs() < EPS);
        assert!((l2 - 5.0).abs() < EPS);

        let v1 = vektor_eigen_2x2(a, l1).unwrap();
        let v2 = vektor_eigen_2x2(a, l2).unwrap();
        assert!(verifikasi_vektor_eigen(a, l1, v1, EPS).valid);
        assert!(verifikasi_vektor_eigen(a, l2, v2, EPS).valid);
        assert!(!verifikasi_vektor_eigen(a, l1, [0.0, 0.0], EPS).valid);
    }

    #[test]
    fn uji_eigen_akar_kembar() {
        let a = [[2.0, 1.0], [0.0, 2.0]];
        let (l1, l2) = nilai_eigen_2x2(a).expect("akar kembar tetap riil");
        assert!((l1 - 2.0).abs() < EPS);
        assert!((l2 - 2.0).abs() < EPS);

        let v = vektor_eigen_2x2(a, l1).unwrap();
        assert!(verifikasi_vektor_eigen(a, l1, v, EPS).valid);
    }

    #[test]
    fn uji_eigen_kasus_batas_kompleks() {
        let rotasi_90 = [[0.0, -1.0], [1.0, 0.0]];
        assert_eq!(nilai_eigen_2x2(rotasi_90), None);
    }
}