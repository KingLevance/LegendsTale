// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 3D models (assets/models, see scripts/models) are bundled as assets.
if (!config.resolver.assetExts.includes('glb')) config.resolver.assetExts.push('glb');

module.exports = config;
