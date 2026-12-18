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
    let ground = ground + (-5.38 - ground) * bridge;
    // Railway Place. The height field cannot resolve the two nearly level
    // platforms and the ballast below their edges. Local X runs along track.
    if (x - 417.15).abs() > 165. || (z - 664.41).abs() > 160. { return ground; }
    let (dx, dz) = (x - 417.151, z - 664.41);
    let along = 0.74317 * dx - 0.669102 * dz;
    let across = 0.669102 * dx + 0.74317 * dz;
    let yard = ((150. - (along - 5.).abs()) / 19.).clamp(0., 1.)
        * ((54. - (across + 2.).abs()) / 18.).clamp(0., 1.);
    // Both platform edges curve west at the Melbourne end.
    let bend = (-along - 62.).max(0.);
    let centre = 1.06 - 0.00105 * bend * bend;
    let track = ((8.65 - (across - centre).abs()) / 1.8).clamp(0., 1.)
        * ((125. - along.abs()) / 15.).clamp(0., 1.);
    ground + yard * (12.9 - 0.9 * track - ground)
}

#[derive(Clone, Copy)]
struct Wall {
    x: f32, z: f32, dx: f32, dz: f32, inv_len2: f32, radius: f32, water: bool,
    bottom: f32, top: f32,
}

// An elevated path is a strip, with a linear grade along its centre line.
// The same x/z may have ground and a separate walkable surface overhead.
struct Walkway {
    x: f32, z: f32, dx: f32, dz: f32, len: f32, half_width: f32, y: f32, rise: f32,
}

impl Walkway {
    fn surface(&self, x: f32, z: f32) -> Option<f32> {
        let (u, v) = (x - self.x, z - self.z);
        let along = u * self.dx + v * self.dz;
        if along < 0. || along > self.len || (u*self.dz - v*self.dx).abs() > self.half_width {
            return None;
        }
        Some(self.y + self.rise * along / self.len)
    }
}

struct World {
    cells: Vec<Vec<Wall>>, paths: Vec<Walkway>,
    x: f32, y: f32, z: f32, vx: f32, vz: f32,
}

fn cell(x: f32, z: f32) -> (usize, usize) {
    ((((x+1040.) / 128.) as usize).min(COLUMNS-1),
     (((z+2780.) / 128.) as usize).min(ROWS-1))
}

impl World {
    fn new() -> Self {
        Self { cells: vec![vec![]; COLUMNS * ROWS], paths: vec![], x: 0., y: 0., z: 0., vx: 0., vz: 0. }
    }

    fn add(&mut self, x: f32, z: f32, u: f32, v: f32, radius: f32, water: bool) {
        self.add_wall(x,z,u,v,radius,water,f32::NEG_INFINITY,f32::INFINITY);
    }

    fn add_wall(&mut self, x: f32, z: f32, u: f32, v: f32, radius: f32, water: bool, bottom: f32, top: f32) {
        let (dx, dz) = (u-x, v-z);
        let w = Wall { x, z, dx, dz, inv_len2: 1./(dx*dx+dz*dz).max(1e-8), radius: radius + RADIUS, water, bottom, top };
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
                if (swim && wall.water) || self.y < wall.bottom || self.y > wall.top { continue; }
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
        let mut y = elevation(x,z);
        let mut on_path = false;
        for path in &self.paths {
            if let Some(h) = path.surface(x,z) {
                // A walkway join may have a small lip irrespective of speed.
                // Keep the normal slope test on the surrounding terrain.
                if h >= y && (h-self.y).abs() <= 0.12 {
                    y = h;
                    on_path = true;
                }
            }
        }
        let rise = y - self.y;
        if on_path || (rise.abs() <= 0.20 && rise <= (x-self.x).hypot(z-self.z)*0.7813 + 0.0001) {
            self.x = x;
            self.y = y;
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
pub extern "C" fn level_wall(x: f32, z: f32, u: f32, v: f32, r: f32, bottom: f32, top: f32) {
    WORLD.with_borrow_mut(|w| w.add_wall(x,z,u,v,r,false,bottom,top));
}

#[no_mangle]
pub extern "C" fn walkway(x: f32, z: f32, u: f32, v: f32, y: f32, end: f32, width: f32) {
    let len = (u-x).hypot(v-z);
    if len <= 0. || (end-y).abs() > len * 0.7813 { return; }
    WORLD.with_borrow_mut(|w| w.paths.push(Walkway {
        x, z, dx: (u-x)/len, dz: (v-z)/len, len, half_width: width/2., y, rise: end-y,
    }));
}

#[no_mangle]
pub extern "C" fn warp(x: f32, z: f32) {
    WORLD.with_borrow_mut(|w| { w.x = x; w.y = elevation(x,z); w.z = z; w.vx = 0.; w.vz = 0.; });
}

// A lift may discharge onto a deck above the normal ground-level arrival.
// Resolve the floor from the registered geometry, never an arbitrary height.
#[no_mangle]
pub extern "C" fn upper_landing() {
    WORLD.with_borrow_mut(|w| {
        for path in &w.paths {
            if let Some(h) = path.surface(w.x,w.z) { w.y = w.y.max(h); }
        }
    });
}

#[no_mangle]
pub extern "C" fn floor_height() -> f32 { WORLD.with_borrow(|w| w.y) }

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
        w.y = elevation(w.x,w.z);
        w.add(-16., -16., -16., 36., 0., false);
        for _ in 0..120 { w.step(1., 1., 2, false, false, 3.); }
        assert!((w.x + 16.32).abs() < 0.001 && w.z > 22.);
        for _ in 0..60 { w.step(-1., 0., 1, false, false, 3.); }
        assert!(w.x < -17.);
    }

    #[test]
    fn sprint_up_and_under_a_guarded_deck() {
        // A ramp, an elevated handrail and a platform barrier occupy the
        // same strip of level ground. Each rail must block only its own floor.
        let y = elevation(401.,642.);
        walkway(402.,642.,412.,642.,y,y+5.,2.);
        walkway(412.,642.,422.,642.,y+5.,y+5.,2.);
        level_wall(416.,641.,416.,643.,0.,y-1.,y+1.);
        level_wall(421.,641.,421.,643.,0.,y+4.,y+6.);
        let run = |dir| for _ in 0..100 { tick(dir,0.,2,false,false,3.); };
        warp(401.,642.);
        run(1.);
        assert!((east()-420.68).abs() < 0.001 && floor_height() == y+5.);
        warp(419.,642.);
        run(-1.);
        assert!((east()-416.32).abs() < 0.001 && floor_height() == y);
        upper_landing();
        run(-1.);
        assert!(east() < 402. && (floor_height()-elevation(east(),south())).abs() < 0.001);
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
