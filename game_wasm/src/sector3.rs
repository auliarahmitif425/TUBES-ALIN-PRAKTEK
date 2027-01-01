//! Sektor 3 - Inti AI & Ruang Cermin: T12 (Transformasi Linear) dan T13/T14 (Nilai & Vektor Eigen).

use serde::Serialize;
use wasm_bindgen::prelude::*;

/// Selisih di bawah nilai ini dianggap nol.
const EPS: f64 = 1e-6;

#[derive(Serialize, Debug, PartialEq)]
pub struct HasilTransformasi {
    pub vektor_hasil: [f64; 2],
    pub persegi_satuan: [[f64; 2]; 4],
}

/// T12: Menerapkan transformasi linear A * v pada vektor 2D.
pub fn transformasi_linear(a: [[f64; 2]; 2], v: [f64; 2]) -> [f64; 2] {
    [
        a[0][0] * v[0] + a[0][1] * v[1],
        a[1][0] * v[0] + a[1][1] * v[1],
    ]
}

/// T12: Mentransformasikan 4 titik sudut persegi satuan [0,1] x [0,1] untuk grid Canvas.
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