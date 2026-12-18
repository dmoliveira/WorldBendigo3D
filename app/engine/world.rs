//! Grounded controller. All coordinates are local metres, +Z south.
//! The footprint of a vertical capsule is a circle for these extruded walls.
use std::cell::RefCell;

const FIELD: &[u8] = include_bytes!("../../public/atlas/data/ground.f32");
const DT: f32 = 1.0 / 60.0;
const RADIUS: f32 = 0.32;
const COLUMNS: usize = 24;
const ROWS: usize = 30;

#[no_mangle]
pub extern "C" fn elevation(x: f32, z: f32) -> f32 {
    let u = ((x + 1040.) / 10.).clamp(0., 299.999);
    let v = ((z + 2780.) / 10.).clamp(0., 375.999);
    let i = u as usize + 301 * v as usize;
    let sample = |j: usize| f32::from_le_bytes(FIELD[4*j..4*j+4].try_into().unwrap());
    let row = |j: usize| sample(j) + (sample(j+1) - sample(j)) * u.fract();
    let terrain = row(i) + (row(i+301) - row(i)) * v.fract();
    // Level the plinth at Charing Cross and grade the hall approach.
    let plaza = ((x.hypot(z) - 10.) / 7.).clamp(0., 1.);
    let (dx, dz) = (x - 374.38, z + 88.8);
    let hall = ((0.6756*dx + 0.7373*dz).abs() - 21.)
        .max((-0.7373*dx + 0.6756*dz).abs() - 12.);
    let ground = 1.15 + (terrain * plaza - 1.15) * (hall / 9.).clamp(0., 1.);
    // The 10 m terrain misses Ulumbarra's entrance terrace. Use a smooth
    // collision ramp beneath the treads along the mapped approach steps.
    let (dx, dz) = (x - 182., z + 616.9);
    let across = -0.9842 * dx + 0.1772 * dz;
    let front = -0.1772 * dx - 0.9842 * dz;
    // w1075234571 and w1075239017 are separated by a crossing footway.
    let flights = 1.83 * ((21.4 - front) / 8.3).clamp(0., 1.)
        + 2.24 * ((10.2 - front) / 10.2).clamp(0., 1.);
    let ground = ground + flights * ((38. - across.abs()) / 12.).clamp(0., 1.)
        * ((front + 32.) / 22.).clamp(0., 1.);
    // Level the narrow footbridge in Yi Yuan, inside the garden perimeter.
    let (dx, dz) = (x - 403.7, z + 497.85);
    let across = 0.862 * dx + 0.507 * dz;
    let along = -0.507 * dx + 0.862 * dz;
    let bridge = (2.3 - across.abs()).clamp(0., 1.)
        * ((7.3 - (along + 17.).abs()) / 2.).clamp(0., 1.);
    ground + (-5.38 - ground) * bridge
}

#[derive(Clone, Copy)]
struct Wall {
    x: f32, z: f32, dx: f32, dz: f32, inv_len2: f32, radius: f32, water: bool,
}

struct World {
    cells: Vec<Vec<Wall>>,
    x: f32, z: f32, vx: f32, vz: f32,
}

fn cell(x: f32, z: f32) -> (usize, usize) {
    ((((x+1040.) / 128.) as usize).min(COLUMNS-1),
     (((z+2780.) / 128.) as usize).min(ROWS-1))
}

impl World {
    fn new() -> Self {
        Self { cells: vec![vec![]; COLUMNS * ROWS], x: 0., z: 0., vx: 0., vz: 0. }
    }

    fn add(&mut self, x: f32, z: f32, u: f32, v: f32, radius: f32, water: bool) {
        let (dx, dz) = (u-x, v-z);
        let w = Wall { x, z, dx, dz, inv_len2: 1./(dx*dx+dz*dz).max(1e-8), radius: radius + RADIUS, water };
        let (lo, top) = cell(x.min(u) - w.radius, z.min(v) - w.radius);
        let (hi, bottom) = cell(x.max(u) + w.radius, z.max(v) + w.radius);
        for j in top..=bottom {
            for i in lo..=hi {
                self.cells[j*COLUMNS+i].push(w);
            }
        }
    }

    fn step(&mut self, dx: f32, dz: f32, pace: usize, swim: bool, wet: bool, scale: f32) {
        let scale = if wet { 1. } else { scale.clamp(1.,3.) };
        let (speed, ramp) = if wet { (1.3, 0.6) } else {
            [(1.55, 0.16), (3.7, 0.35), (6.4, 0.6)][pace.min(2)]
        };
        let speed = speed * scale;
        let k = speed / dx.hypot(dz).max(1.);
        let (ax, az) = (dx*k - self.vx, dz*k - self.vz);
        let accel = if dx == 0. && dz == 0. { 36. * scale } else { speed / ramp };
        let rate = (accel * DT / ax.hypot(az).max(1e-6)).min(1.);
        self.vx += ax * rate;
        self.vz += az * rate;
        // Keep the original collision resolution even at 3x city speed.
        let steps = (self.vx.hypot(self.vz)*DT/0.11).ceil().clamp(1.,3.) as usize;
        for _ in 0..steps { self.advance(DT / steps as f32,swim); }
    }

    fn advance(&mut self, dt: f32, swim: bool) {
        let mut x = (self.x + self.vx * dt).clamp(-1026., 1946.);
        let mut z = (self.z + self.vz * dt).clamp(-2766., 966.);
        for _ in 0..3 {
            let (i, j) = cell(x, z);
            for wall in &self.cells[j*COLUMNS+i] {
                if swim && wall.water { continue; }
                let t = (((x-wall.x)*wall.dx + (z-wall.z)*wall.dz)*wall.inv_len2).clamp(0., 1.);
                let (nx, nz) = (x-wall.x-t*wall.dx, z-wall.z-t*wall.dz);
                let sq = nx*nx + nz*nz;
                if sq < wall.radius*wall.radius && sq > 0. {
                    let amount = wall.radius / sq.sqrt() - 1.;
                    x += nx * amount;
                    z += nz * amount;
                }
            }
        }
        let rise = elevation(x,z) - elevation(self.x,self.z);
        if rise.abs() <= 0.20 && rise <= (x-self.x).hypot(z-self.z)*0.7813 + 0.0001 {
            self.x = x;
            self.z = z;
        }
    }
}

thread_local! {
    static WORLD: RefCell<World> = RefCell::new(World::new());
}

#[no_mangle]
pub extern "C" fn wall(x: f32, z: f32, u: f32, v: f32, r: f32, water: bool) {
    WORLD.with_borrow_mut(|w| w.add(x, z, u, v, r, water));
}

#[no_mangle]
pub extern "C" fn warp(x: f32, z: f32) {
    WORLD.with_borrow_mut(|w| { w.x = x; w.z = z; w.vx = 0.; w.vz = 0.; });
}

#[no_mangle]
pub extern "C" fn tick(dx: f32, dz: f32, pace: usize, swim: bool, wet: bool, scale: f32) {
    WORLD.with_borrow_mut(|w| w.step(dx, dz, pace, swim, wet, scale));
}

#[no_mangle]
pub extern "C" fn east() -> f32 { WORLD.with_borrow(|w| w.x) }
#[no_mangle]
pub extern "C" fn south() -> f32 { WORLD.with_borrow(|w| w.z) }

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slide_along_wall_without_crossing_cell_edge() {
        let mut w = World::new();
        w.x = -19.;
        w.add(-16., -16., -16., 36., 0., false);
        for _ in 0..120 { w.step(1., 1., 2, false, false, 3.); }
        assert!((w.x + 16.32).abs() < 0.001 && w.z > 22.);
        for _ in 0..60 { w.step(-1., 0., 1, false, false, 3.); }
        assert!(w.x < -17.);
    }

    #[test]
    fn normalised_diagonal_and_braking() {
        assert!(elevation(0.,0.).abs() < 1e-4);
        for (i, target) in [3.1, 7.4, 12.8].into_iter().enumerate() {
            let mut w = World::new();
            for _ in 0..60 { w.step(1., 1., i, false, false, 2.); }
            let start = w.x.hypot(w.z);
            for _ in 0..60 { w.step(1., 1., i, false, false, 2.); }
            assert!((w.x.hypot(w.z)-start-target).abs() < 1e-4);
            for _ in 0..12 { w.step(0., 0., i, false, false, 2.); }
            assert_eq!(w.vx, 0.);
        }
    }
}
