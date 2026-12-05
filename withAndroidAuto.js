const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod, withGradleProperties } = require('@expo/config-plugins');

module.exports = function withAndroidAuto(config) {
  config = withGradleProperties(config, (cfg) => {
    const props = [
      { type: 'property', key: 'isAutomotiveApp', value: 'false' },
      { type: 'property', key: 'ReactNativeAutoPlay_androidAutoAppCategory', value: 'navigation' },
    ];
    for (const p of props) {
      const idx = cfg.modResults.findIndex((item) => item.type === 'property' && item.key === p.key);
      if (idx >= 0) cfg.modResults[idx] = p;
      else cfg.modResults.push(p);
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const xmlDir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
      fs.mkdirSync(xmlDir, { recursive: true });
      const descXml = `<?xml version="1.0" encoding="utf-8"?>
<automotiveApp>
    <uses name="template" />
</automotiveApp>
`;
      fs.writeFileSync(path.join(xmlDir, 'automotive_app_desc.xml'), descXml, 'utf8');
      return cfg;
    },
  ]);

  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;

    if (!manifest['uses-permission']) manifest['uses-permission'] = [];
    const requiredPerms = [
      'androidx.car.app.NAVIGATION_TEMPLATES',
      'androidx.car.app.MAP_TEMPLATES',
      'androidx.car.app.ACCESS_SURFACE',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      'android.permission.ACCESS_BACKGROUND_LOCATION',
    ];
    for (const perm of requiredPerms) {
      if (!manifest['uses-permission'].some((p) => p.$?.['android:name'] === perm)) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    if (!manifest['uses-feature']) manifest['uses-feature'] = [];
    if (!manifest['uses-feature'].some((f) => f.$?.['android:name'] === 'android.hardware.type.automotive')) {
      manifest['uses-feature'].push({
        $: { 'android:name': 'android.hardware.type.automotive', 'android:required': 'false' },
      });
    }

    const app = manifest.application?.[0];
    if (app) {
      if (!app['meta-data']) app['meta-data'] = [];
      if (!app['meta-data'].some((m) => m.$?.['android:name'] === 'androidx.car.app.minCarApiLevel')) {
        app['meta-data'].push({ $: { 'android:name': 'androidx.car.app.minCarApiLevel', 'android:value': '1' } });
      }
      if (!app['meta-data'].some((m) => m.$?.['android:name'] === 'com.google.android.gms.car.application')) {
        app['meta-data'].push({
          $: {
            'android:name': 'com.google.android.gms.car.application',
            'android:resource': '@xml/automotive_app_desc',
          },
        });
      }

      if (!app.service) app.service = [];
      const serviceName = 'com.margelo.nitro.swe.iternio.reactnativeautoplay.AndroidAutoService';
      if (!app.service.some((s) => s.$?.['android:name'] === serviceName)) {
        app.service.push({
          $: {
            'android:name': serviceName,
            'android:exported': 'true',
            'android:foregroundServiceType': 'location',
            'android:process': ':carapp',
            'android:stopWithTask': 'false',
          },
          'intent-filter': [
            {
              action: [
                { $: { 'android:name': 'androidx.car.app.CarAppService' } },
                { $: { 'android:name': 'android.intent.action.VIEW' } },
              ],
              category: [
                { $: { 'android:name': 'androidx.car.app.category.NAVIGATION' } },
                { $: { 'android:name': 'android.intent.category.DEFAULT' } },
              ],
              data: [
                { $: { 'android:scheme': 'roadcrew' } },
              ],
            },
          ],
        });
      }
    }

    return cfg;
  });

  return config;
};
