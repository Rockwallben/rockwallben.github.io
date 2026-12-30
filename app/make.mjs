// Writes the Android project for the Quest app. Usage: node make.mjs <host> <version> <outDir>
import core from '@meta-quest/bubblewrap-core'; import http from 'node:http'; import fs from 'node:fs';
const [host, version, out] = process.argv.slice(2), { TwaManifest, TwaGenerator, ConsoleLog } = core;
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'image/png'); r.end(fs.readFileSync(new URL('../site' + q.url, import.meta.url))); }).listen(8099);
const icon = 'http://localhost:8099/icon-512.png';
const m = new TwaManifest({ packageId: 'io.github.' + host.split('.')[0].replace(/[^a-z0-9]/gi, '').toLowerCase().replace(/^(\d)/, 'u$1') + '.hushhouse', host, name: 'Hush House', launcherName: 'Hush House', display: 'fullscreen', orientation: 'landscape', themeColor: '#020306', themeColorDark: '#020306', navigationColor: '#020306', navigationColorDark: '#020306', navigationDividerColor: '#020306', navigationDividerColorDark: '#020306', backgroundColor: '#020306', startUrl: '/', iconUrl: icon, maskableIconUrl: icon, splashScreenFadeOutDuration: 0, enableNotifications: false, enableMicrophone: true, appVersion: version, appVersionCode: Number(version), appVersionName: version, signingKey: { path: 'none', alias: 'android' }, shortcuts: [], fallbackType: 'customtabs', features: {}, isMetaQuest: true, horizonOSAppMode: 'immersive', minSdkVersion: 29, generatorApp: 'bubblewrap-cli', fullScopeUrl: 'https://' + host + '/' });
const bad = m.validate(); if (bad) throw new Error(bad);
fs.mkdirSync(out, { recursive: true }); await new TwaGenerator().createTwaProject(out, m, new ConsoleLog('app')); srv.close();
const g = out + '/app/build.gradle'; let t = fs.readFileSync(g, 'utf8'); fs.writeFileSync(g, t.replace(/targetSdk(Version)?\s*=?\s*\d+/, x => '//noinspection ExpiredTargetSdkVersion\n        ' + x.replace(/\d+$/, '34')).replace(/jcenter\(\)/g, 'mavenCentral()'));
console.log(m.packageId); fs.writeFileSync(out + '/package-id.txt', m.packageId);
const r = out + '/build.gradle'; fs.writeFileSync(r, fs.readFileSync(r, 'utf8').replace(/jcenter\(\)/g, 'mavenCentral()'));
process.exit(0);
