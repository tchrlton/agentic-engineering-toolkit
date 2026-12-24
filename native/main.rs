mod resample;

fn main() {
    let values: Vec<u32> = std::env::args()
        .skip(1)
        .map(|arg| arg.parse().expect("expected unsigned counts"))
        .collect();
    let [wins, losses, total] = values[..] else {
        panic!("expected wins losses total")
    };
    assert!((1..=100_000).contains(&total) && wins <= total && losses <= total - wins);
    let draws: Vec<_> = (1u32..=2000)
        .map(|i| resample::draw(wins, losses, total, i.wrapping_mul(2654435761)))
        .collect();
    println!("{draws:?}");
}
