const fs = require('node:fs/promises');
const path = require('node:path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

module.exports = function withLocalHttpsVerification(config) {
  if (config.android?.package !== 'dev.linub.p2aiv' || !process.env.LINUB_P2AIV_CA) {
    throw new Error('The local CA requires the isolated P2-A-IV Android build.');
  }
  const withCmakePathLimit = withAppBuildGradle(config, result => {
    // The Windows toolchain used here needs shorter generated C++ object paths.
    const defaultConfig = /defaultConfig\s*\{/;
    if (!defaultConfig.test(result.modResults.contents)) throw new Error('Missing Android defaultConfig.');
    result.modResults.contents = result.modResults.contents.replace(
      defaultConfig,
      'defaultConfig {\n        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=245" } }',
    );
    return result;
  });
  return withDangerousMod(withCmakePathLimit, ['android', async result => {
    const debug = path.join(result.modRequest.platformProjectRoot, 'app', 'src', 'debug');
    const manifest = path.join(debug, 'AndroidManifest.xml');
    const xml = await fs.readFile(manifest, 'utf8');
    if (!xml.includes('<application ') || xml.includes('android:networkSecurityConfig=')) {
      throw new Error('Expected the generated Expo debug manifest without a network security config.');
    }
    await fs.mkdir(path.join(debug, 'res', 'raw'), { recursive: true });
    await fs.mkdir(path.join(debug, 'res', 'xml'), { recursive: true });
    await fs.copyFile(process.env.LINUB_P2AIV_CA, path.join(debug, 'res', 'raw', 'p2aiv_test_ca.pem'));
    await fs.writeFile(path.join(debug, 'res', 'xml', 'p2aiv_network.xml'), `<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">127.0.0.1</domain>
    <trust-anchors><certificates src="@raw/p2aiv_test_ca" /></trust-anchors>
  </domain-config>
</network-security-config>
`);
    await fs.writeFile(manifest, xml.replace('<application ', '<application android:networkSecurityConfig="@xml/p2aiv_network" '));
    return result;
  }]);
};
