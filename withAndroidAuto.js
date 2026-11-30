const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withAndroidAuto(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    if (!manifest['uses-feature']) {
      manifest['uses-feature'] = [];
    }

    const hasAutoFeature = manifest['uses-feature'].some(
      (f) => f.$?.['android:name'] === 'android.hardware.type.automotive'
    );
    if (!hasAutoFeature) {
      manifest['uses-feature'].push({
        $: {
          'android:name': 'android.hardware.type.automotive',
          'android:required': 'false',
        },
      });
    }

    const app = manifest.application?.[0];
    if (app) {
      if (!app['meta-data']) app['meta-data'] = [];
      const hasAutoMeta = app['meta-data'].some(
        (m) => m.$?.['android:name'] === 'com.google.android.gms.car.application'
      );
      if (!hasAutoMeta) {
        app['meta-data'].push({
          $: {
            'android:name': 'com.google.android.gms.car.application',
            'android:resource': '@xml/automotive_app_desc',
          },
        });
      }
    }

    return config;
  });
};
