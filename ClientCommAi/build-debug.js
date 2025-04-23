const { execSync } = require('child_process');
const fs = require('fs');

console.log('Starting build debug process...');

// Create debug directory
if (!fs.existsSync('.debug')) {
  fs.mkdirSync('.debug');
}

try {
  console.log('Step 1: Cleaning previous build artifacts...');
  execSync('rm -rf .next', { stdio: 'inherit' });
  fs.writeFileSync('.debug/step1-complete', 'true');

  console.log('Step 2: Running Next.js build with verbose logging...');
  // Set environment variable for Windows
  process.env.NODE_OPTIONS = '--max-old-space-size=4096';
  execSync('npx next build --debug', { stdio: 'inherit' });
  fs.writeFileSync('.debug/step2-complete', 'true');

  console.log('Build completed successfully!');
} catch (error) {
  console.error('Build failed:', error.message);
  process.exit(1);
}
