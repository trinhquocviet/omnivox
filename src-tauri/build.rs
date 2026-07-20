use std::{env, path::PathBuf, process::Command};

fn main() {
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let omnivoice_dir = manifest_dir.join("OmniVoice");

    setup_build_triggers(&manifest_dir);
    
    if should_build_server(&omnivoice_dir) {
        sync_python_environment(&omnivoice_dir);
        build_python_server(&omnivoice_dir);
        package_python_server(&omnivoice_dir);
    } else {
        println!("cargo:warning=OmniVoice server already built and up-to-date. Skipping Python build steps.");
    }

    tauri_build::build();
}

fn should_build_server(omnivoice_dir: &PathBuf) -> bool {
    let tar_path = omnivoice_dir.join("dist").join("omnivoice-server.tar.gz");
    if !tar_path.exists() {
        return true;
    }

    let tar_metadata = std::fs::metadata(&tar_path).ok();
    let tar_time = match tar_metadata.and_then(|m| m.modified().ok()) {
        Some(t) => t,
        None => return true,
    };

    let files_to_check = ["server.py", "pyproject.toml", "uv.lock"];
    
    for file in files_to_check {
        let file_path = omnivoice_dir.join(file);
        if let Ok(metadata) = std::fs::metadata(&file_path) {
            if let Ok(file_time) = metadata.modified() {
                if file_time > tar_time {
                    return true;
                }
            }
        }
    }

    false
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

fn sync_python_environment(omnivoice_dir: &PathBuf) {
    println!("cargo:warning=Running uv sync for OmniVoice server...");
    let sync_status = Command::new("uv")
        .arg("sync")
        .current_dir(omnivoice_dir)
        .status()
        .expect("Failed to spawn uv sync for OmniVoice");

    assert!(sync_status.success(), "uv sync failed");
}

fn build_python_server(omnivoice_dir: &PathBuf) {
    let status = Command::new("uv")
        .args([
            "run",
            "pyinstaller",
            "-y",
            "--onedir",
            "--name",
            "omnivoice-server",
            "--add-data",
            "omnivoice/omnivoice/models:omnivoice/models",
            "server.py",
        ])
        .current_dir(omnivoice_dir)
        .status()
        .expect("Failed to spawn pyinstaller for OmniVoice");

    assert!(status.success(), "omnivoice-server build failed");
}

fn package_python_server(omnivoice_dir: &PathBuf) {
    println!("cargo:warning=Packaging omnivoice-server into tar.gz...");
    let tar_status = Command::new("tar")
        .args(["-czf", "omnivoice-server.tar.gz", "omnivoice-server"])
        .current_dir(&omnivoice_dir.join("dist"))
        .status()
        .expect("Failed to spawn tar");
        
    assert!(tar_status.success(), "tar packaging failed");
}

