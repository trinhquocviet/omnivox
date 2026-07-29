.PHONY: dev build lint typecheck format

dev:
	bun run tauri dev

build:
	bun run tauri build

lint:
	bun run lint
	cd src-tauri && cargo clippy -- -D warnings

typecheck:
	bun run typecheck
	cd src-tauri && cargo check

format:
	bun x prettier --write "src/**/*.{ts,tsx,css}"
	cd src-tauri && cargo fmt
