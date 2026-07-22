use std::{env, path::PathBuf};

fn main() {
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());

    setup_build_triggers(&manifest_dir);
    
    tauri_build::build();
}

fn setup_build_triggers(manifest_dir: &PathBuf) {
    println!("cargo:rerun-if-changed=OmniVoice/server.py");
    println!("cargo:rerun-if-changed=migrations");
    
    if let Ok(entries) = std::fs::read_dir(manifest_dir.join("migrations")) {
        for entry in entries.flatten() {
            println!("cargo:rerun-if-changed={}", entry.path().display());
        }
    }
}
