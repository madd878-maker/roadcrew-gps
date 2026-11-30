const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

if (process.env.EXPO_PUBLIC_NATIVE_CAR !== '1') {
  const stubPath = path.resolve(__dirname, 'nitroStub.js');
  const blocked = new Set([
    'react-native-nitro-modules',
    '@bradford-tech/expo-carplay',
    '@iternio/react-native-auto-play',
  ]);
  const origResolveRequest = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (blocked.has(moduleName)) {
      return { filePath: stubPath, type: 'sourceFile' };
    }
    return origResolveRequest
      ? origResolveRequest(context, moduleName, platform)
      : context.resolveRequest(context, moduleName, platform);
  };
}

module.exports = config;
