use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Vec2 {
    pub x: f64,
    pub y: f64,
}

impl Vec2 {
    pub fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }
}

/// T07: Hasil kali titik (Dot Product) dua vektor 2D: v . a = vx*ax + vy*ay
pub fn dot_product(v: Vec2, a: Vec2) -> f64 {
    v.x * a.x + v.y * a.y
}

/// Kuadrat norma vektor: ||v||^2
pub fn norm_sq(v: Vec2) -> f64 {
    dot_product(v, v)
}

/// Norma (panjang) vektor: ||v||
pub fn norm(v: Vec2) -> f64 {
    norm_sq(v).sqrt()
}

/// T07: Cek orientasi berdasarkan tanda hasil kali titik
pub fn orientation_label(dot: f64) -> &'static str {
    if dot > 1e-6 {
        "SEARAH (v . a > 0)"
    } else if dot < -1e-6 {
        "BERLAWANAN (v . a < 0)"
    } else {
        "TEGAK LURUS (v . a = 0)"
    }
}

/// T07: Proyeksi vektor v pada vektor angin a: proj_a(v) = ((v . a) / ||a||^2) * a
pub fn vector_projection(v: Vec2, a: Vec2) -> Vec2 {
    let denom = norm_sq(a);
    if denom < 1e-9 {
        return Vec2::new(0.0, 0.0);
    }
    let scale = dot_product(v, a) / denom;
    Vec2::new(scale * a.x, scale * a.y)
}