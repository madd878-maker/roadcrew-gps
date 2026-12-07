const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withDangerousMod,
  withGradleProperties,
  withMainApplication,
} = require("@expo/config-plugins");

module.exports = function withAndroidAuto(config) {
  config = withGradleProperties(config, (cfg) => {
    const props = [
      { type: "property", key: "isAutomotiveApp", value: "false" },
      { type: "property", key: "ReactNativeAutoPlay_androidAutoAppCategory", value: "navigation" },
    ];
    for (const p of props) {
      const idx = cfg.modResults.findIndex((item) => item.type === "property" && item.key === p.key);
      if (idx >= 0) cfg.modResults[idx] = p;
      else cfg.modResults.push(p);
    }
    return cfg;
  });

  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    const pkgClass = "com.margelo.nitro.swe.iternio.reactnativeautoplay.ReactNativeAutoPlayPackage";
    if (!contents.includes(pkgClass)) {
      contents = contents.replace(
        "PackageList(this).packages.apply {",
        `PackageList(this).packages.apply {\n          if (none { it is ${pkgClass} }) { add(${pkgClass}()) }`
      );
      cfg.modResults.contents = contents;
    }
    return cfg;
  });

  config = withDangerousMod(config, [
    "android",
    async (cfg) => {
      const xmlDir = path.join(cfg.modRequest.platformProjectRoot, "app", "src", "main", "res", "xml");
      fs.mkdirSync(xmlDir, { recursive: true });
      const descXml = `<?xml version="1.0" encoding="utf-8"?>
<automotiveApp>
    <uses name="template" />
</automotiveApp>
`;
      fs.writeFileSync(path.join(xmlDir, "automotive_app_desc.xml"), descXml, "utf8");
      return cfg;
    },
  ]);

  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    if (!manifest["uses-feature"]) manifest["uses-feature"] = [];
    if (!manifest["uses-feature"].some((f) => f.$?.["android:name"] === "android.hardware.type.automotive")) {
      manifest["uses-feature"].push({
        $: { "android:name": "android.hardware.type.automotive", "android:required": "false" },
      });
    }
    return cfg;
  });

  return config;
};
