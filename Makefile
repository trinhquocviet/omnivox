.PHONY: dev build lint typecheck format

dev:
	pnpm run tauri dev

build:
	pnpm run tauri build

lint:
	pnpm run lint
	cd src-tauri && cargo clippy -- -D warnings

typecheck:
	pnpm run typecheck
	cd src-tauri && cargo check

format:
	pnpm exec prettier --write "src/**/*.{ts,tsx,css}"
	cd src-tauri && cargo fmt
