// Tailwind for critical-catalog.scss: the theme's setup, scanning only what a category
// (game page) and quick buy draw on their first screen.
const fs = require('fs');
const path = require('path');
const base = require('../../tailwind.config.cjs');

// Engine sources: live in the monorepo, else the copy its package ships.
const engineSrc = path.join(__dirname, '../../../theme-engine/src');
const engine = fs.existsSync(engineSrc)
  ? engineSrc
  : path.join(__dirname, '../../node_modules/@salla.sa/twilight-theme-engine/tailwind');

module.exports = {
  ...base,
  content: [
    './app/routes/__root.tsx',
    './app/routes/quick-buy.tsx',
    './app/components/{layout,games}/**/*.{ts,tsx}',
    './app/components/product/{ProductCard,ProductList*}.tsx',
    './app/components/common/**/*.{ts,tsx}',
    `${engine}/components/{layout,common}/**/*`,
    `${engine}/components/product/{ProductCard,ProductList*}.*`,
    `${engine}/routes/{category,product-list}/**/*`,
    // The SDK's server skeletons, which stand in for its components until they load.
    './node_modules/@salla.sa/twilight-components-react/dist/skeletons/**/*.js',
  ],
};
