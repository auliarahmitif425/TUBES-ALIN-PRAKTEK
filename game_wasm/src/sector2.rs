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

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Asteroid {
    pub x: f64,
    pub y: f64,
    pub r: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BasisSolution {
    pub determinant: f64,
    /// "independent" | "nearly_parallel" | "parallel"
    pub status: String,
    pub c1: Option<f64>,
    pub c2: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Sector2Result {
    pub v: Vec2,
    pub dot_va: f64,
    pub dot_v_target: f64,
    pub orientation: String,
    pub proj: Vec2,
    pub basis: BasisSolution,
    pub distance_to_target: f64,
    pub alignment_pct: f64,
    pub hit_asteroid: bool,
    /// "TARGET_TERCAPAI" | "TABRAK_ASTEROID" | "MELESET"
    pub mission_status: String,
}

/// T08: Kombinasi linear dua vektor basis pendorong: c1*b1 + c2*b2
pub fn linear_combination(c1: f64, b1: Vec2, c2: f64, b2: Vec2) -> Vec2 {
    Vec2::new(c1 * b1.x + c2 * b2.x, c1 * b1.y + c2 * b2.y)
}

/// T08: Determinan matriks basis [b1 b2] untuk memeriksa kebebasan linear
pub fn basis_determinant(b1: Vec2, b2: Vec2) -> f64 {
    b1.x * b2.y - b1.y * b2.x
}

/// T08: Mencari skalar ideal (c1, c2) agar c1*b1 + c2*b2 = target
/// Sekaligus mendeteksi kasus batas: sejajar atau hampir sejajar (Bab 4.7)
pub fn solve_target_scalars(b1: Vec2, b2: Vec2, target: Vec2) -> BasisSolution {
    let det = basis_determinant(b1, b2);
    if det.abs() < 1e-6 {
        return BasisSolution {
            determinant: det,
            status: "parallel".to_string(),
            c1: None,
            c2: None,
        };
    }

    let c1 = (target.x * b2.y - b2.x * target.y) / det;
    let c2 = (b1.x * target.y - target.x * b1.y) / det;
    let status = if det.abs() < 0.25 {
        "nearly_parallel"
    } else {
        "independent"
    };

    BasisSolution {
        determinant: det,
        status: status.to_string(),
        c1: Some(c1),
        c2: Some(c2),
    }
}

/// Cek apakah segmen lintasan drone (0,0) -> end menabrak lingkaran asteroid
pub fn segment_hits_circle(start: Vec2, end: Vec2, center: Vec2, radius: f64) -> bool {
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    let len_sq = dx * dx + dy * dy;
    if len_sq < 1e-9 {
        let dist = ((center.x - start.x).powi(2) + (center.y - start.y).powi(2)).sqrt();
        return dist <= radius;
    }
    let t = (((center.x - start.x) * dx + (center.y - start.y) * dy) / len_sq).clamp(0.0, 1.0);
    let closest_x = start.x + t * dx;
    let closest_y = start.y + t * dy;
    let dist_sq = (center.x - closest_x).powi(2) + (center.y - closest_y).powi(2);
    dist_sq <= radius * radius
}

/// Fungsi inti evaluasi Sektor 2
pub fn evaluate_sector2(
    c1: f64,
    c2: f64,
    b1: Vec2,
    b2: Vec2,
    wind_a: Vec2,
    target: Vec2,
    asteroids: &[Asteroid],
) -> Sector2Result {
    let v = linear_combination(c1, b1, c2, b2);
    let dot_va = dot_product(v, wind_a);
    let dot_v_target = dot_product(v, target);
    let orientation = orientation_label(dot_va).to_string();
    let proj = vector_projection(v, wind_a);
    let basis = solve_target_scalars(b1, b2, target);

    let distance_to_target = ((v.x - target.x).powi(2) + (v.y - target.y).powi(2)).sqrt();

    let denom = norm(v) * norm(target);
    let alignment_pct = if denom > 1e-9 {
        ((dot_v_target / denom).clamp(-1.0, 1.0) * 100.0).max(0.0)
    } else {
        0.0
    };

    let origin = Vec2::new(0.0, 0.0);
    let hit_asteroid = asteroids
        .iter()
        .any(|ast| segment_hits_circle(origin, v, Vec2::new(ast.x, ast.y), ast.r));

    let mission_status = if hit_asteroid {
        "TABRAK_ASTEROID"
    } else if distance_to_target <= 0.45 {
        "TARGET_TERCAPAI"
    } else {
        "MELESET"
    }
    .to_string();

    Sector2Result {
        v,
        dot_va,
        dot_v_target,
        orientation,
        proj,
        basis,
        distance_to_target,
        alignment_pct,
        hit_asteroid,
        mission_status,
    }
}

/// Pintu masuk yang dipanggil dari JavaScript (WebAssembly)
#[wasm_bindgen]
pub fn evaluate_sector2_json(
    c1: f64,
    c2: f64,
    b1x: f64,
    b1y: f64,
    b2x: f64,
    b2y: f64,
    ax: f64,
    ay: f64,
    tx: f64,
    ty: f64,
    asteroids_json: &str,
) -> String {
    let asteroids: Vec<Asteroid> = serde_json::from_str(asteroids_json).unwrap_or_default();
    let result = evaluate_sector2(
        c1,
        c2,
        Vec2::new(b1x, b1y),
        Vec2::new(b2x, b2y),
        Vec2::new(ax, ay),
        Vec2::new(tx, ty),
        &asteroids,
    );
    serde_json::to_string(&result).unwrap_or_else(|_| "{}".to_string())
}
