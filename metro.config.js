const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');
const config = getDefaultConfig(__dirname);
// For the isolated checkout, Metro may resolve the vouched-for sibling node_modules junction.
const sibling = path.resolve(__dirname, '..', 'f-vellure-user-mobile-app', 'node_modules');
if (require('node:fs').existsSync(sibling)) config.watchFolders = [...(config.watchFolders || []), sibling];
config.maxWorkers = 2;
module.exports = config;
