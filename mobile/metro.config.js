const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('glb');

// three's CJS entry (three.cjs, picked for `require('three')` from R3F's CJS build) calls
// process.emitWarning, which React Native lacks; it only re-exports the ESM build anyway.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolved = context.resolveRequest(context, moduleName, platform);
  if (moduleName === 'three' && resolved.type === 'sourceFile' && resolved.filePath.endsWith('three.cjs')) {
    return { ...resolved, filePath: path.join(path.dirname(resolved.filePath), 'three.module.js') };
  }
  return resolved;
};

module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
