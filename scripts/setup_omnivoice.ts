import { execSync } from 'child_process';
import { existsSync, rmSync, readFileSync } from 'fs';
import { join } from 'path';

let OMNIVOICE_VERSION = process.env.npm_package_config_omnivoiceVersion;

if (!OMNIVOICE_VERSION) {
  try {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    OMNIVOICE_VERSION = pkg?.config?.omnivoiceVersion;
  } catch (e) {
    // Ignore
  }
}

if (!OMNIVOICE_VERSION) {
  console.error("Error: omnivoiceVersion is not set in package.json config.");
  process.exit(1);
}
const TARGET_DIR = 'src-tauri/OmniVoice/OmniVoice';
const KEEP_PATHS = [
  '/docs/',
  '/examples/',
  '/omnivoice/',
  '/uv.lock',
  '/README.md',
  '/LICENSE',
  '/pyproject.toml'
];

console.log(`Checking out OmniVoice at version ${OMNIVOICE_VERSION}...`);

// Clean up the directory if it's empty or in a bad state (not a git repo)
if (existsSync(TARGET_DIR) && !existsSync(join(TARGET_DIR, '.git'))) {
  rmSync(TARGET_DIR, { recursive: true, force: true });
}

try {
  // Clone the repository if it doesn't exist
  if (!existsSync(join(TARGET_DIR, '.git'))) {
    execSync(`git clone --filter=blob:none https://github.com/k2-fsa/OmniVoice "${TARGET_DIR}"`, { stdio: 'inherit' });
  }

  // Set up sparse checkout to only keep the necessary files
  try {
    execSync('git sparse-checkout init', { cwd: TARGET_DIR, stdio: 'ignore' });
    execSync(`git sparse-checkout set --no-cone ${KEEP_PATHS.join(' ')}`, { cwd: TARGET_DIR, stdio: 'inherit' });
  } catch (e) {
    console.warn('Failed to configure sparse-checkout', e);
  }

  // Fetch tags
  execSync('git fetch --tags origin', { cwd: TARGET_DIR, stdio: 'inherit' });

  // Checkout the specific version. Handling both with and without 'v' prefix.
  const hasVTag = () => {
    try {
      execSync(`git rev-parse "refs/tags/v${OMNIVOICE_VERSION}"`, { cwd: TARGET_DIR, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };

  const hasNoVTag = () => {
    try {
      execSync(`git rev-parse "refs/tags/${OMNIVOICE_VERSION}"`, { cwd: TARGET_DIR, stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  };

  if (hasVTag()) {
    execSync(`git checkout "tags/v${OMNIVOICE_VERSION}" -q`, { cwd: TARGET_DIR, stdio: 'inherit' });
  } else if (hasNoVTag()) {
    execSync(`git checkout "tags/${OMNIVOICE_VERSION}" -q`, { cwd: TARGET_DIR, stdio: 'inherit' });
  } else {
    // Fallback to checking out exactly what is provided
    execSync(`git checkout "${OMNIVOICE_VERSION}" -q`, { cwd: TARGET_DIR, stdio: 'inherit' });
  }

  console.log(`Successfully checked out OmniVoice at version ${OMNIVOICE_VERSION}.`);
} catch (error) {
  console.error('Failed to checkout OmniVoice:', error);
  process.exit(1);
}
