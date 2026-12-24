// Matched case resampling. Keep raw artifacts, file I/O and policy outside this kernel.
// SAFETY: this standalone module exports one function under the unique symbol draw.
#[cfg_attr(target_arch = "wasm32", unsafe(no_mangle))]
pub extern "C" fn draw(wins: u32, losses: u32, total: u32, mut seed: u32) -> i32 {
    let mut delta = 0;
    for _ in 0..total {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        let index = ((seed as u64 * total as u64) >> 32) as u32;
        if index < wins {
            delta += 1;
        } else if index < wins + losses {
            delta -= 1;
        }
    }
    delta
}
