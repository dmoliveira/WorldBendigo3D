// Standalone local metres sampler. Compile with rustc --edition 2021.
const FIELD: &[u8] = include_bytes!("../data/ground.f32");
fn elevation(x:f32,z:f32)->Option<f32>{
    let u=(x+1040.0)/10.0;
    let v=(z+2780.0)/10.0;
    if !(0.0..300.0).contains(&u) || !(0.0..376.0).contains(&v){return None}
    let i=u as usize+301*(v as usize);
    let sample=|j:usize|f32::from_le_bytes(FIELD[4*j..4*j+4].try_into().unwrap());
    let row=|j:usize|sample(j)+(sample(j+1)-sample(j))*u.fract();
    Some(row(i)+(row(i+301)-row(i))*v.fract())
}
fn main(){
    let mut a=std::env::args().skip(1).map(|s|s.parse::<f32>().expect("metres"));
    let y=elevation(a.next().unwrap_or(0.0),a.next().unwrap_or(0.0)).expect("outside terrain");
    println!("{y:.3}");
}
#[test] fn centre(){assert_eq!(elevation(0.0,0.0),Some(0.0));assert!(elevation(4000.0,0.0).is_none());}
