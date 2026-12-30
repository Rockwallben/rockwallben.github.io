// Writes the Android project for the Quest app. Usage: node make.mjs <host> <version> <outDir>
import core from '@meta-quest/bubblewrap-core'; import http from 'node:http'; import fs from 'node:fs';
const [host, version, out] = process.argv.slice(2), { TwaManifest, TwaGenerator, ConsoleLog } = core;
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'image/png'); r.end(fs.readFileSync(new URL('../site' + q.url, import.meta.url))); }).listen(8099);
const icon = 'http://localhost:8099/icon-512.png';
const m = new TwaManifest({ packageId: 'io.github.' + host.split('.')[0].replace(/[^a-z0-9]/gi, '').toLowerCase().replace(/^(\d)/, 'u$1') + '.hushhouse', host, name: 'Hush House', launcherName: 'Hush House', display: 'fullscreen', orientation: 'landscape', themeColor: '#020306', themeColorDark: '#020306', navigationColor: '#020306', navigationColorDark: '#020306', navigationDividerColor: '#020306', navigationDividerColorDark: '#020306', backgroundColor: '#020306', startUrl: '/', iconUrl: icon, maskableIconUrl: icon, splashScreenFadeOutDuration: 0, enableNotifications: false, enableMicrophone: true, appVersion: version, appVersionCode: Number(version), appVersionName: version, signingKey: { path: 'none', alias: 'android' }, shortcuts: [], fallbackType: 'customtabs', features: {}, isMetaQuest: true, horizonOSAppMode: 'immersive', minSdkVersion: 29, generatorApp: 'bubblewrap-cli', fullScopeUrl: 'https://' + host + '/' });
const bad = m.validate(); if (bad) throw new Error(bad);
fs.mkdirSync(out, { recursive: true }); await new TwaGenerator().createTwaProject(out, m, new ConsoleLog('app')); srv.close();
const g = out + '/app/build.gradle'; let t = fs.readFileSync(g, 'utf8'); fs.writeFileSync(g, t.replace(/targetSdk(Version)?\s*=?\s*\d+/, x => '//noinspection ExpiredTargetSdkVersion\n        ' + x.replace(/\d+$/, '34')).replace(/jcenter\(\)/g, 'mavenCentral()'));
// The microphone: make the headset show its own "Allow Hush House to record audio?" box when the app opens.
const src = out + '/app/src/main/java/' + m.packageId.replace(/\./g, '/') + '/', L = src + 'LauncherActivity.java'; let j = fs.readFileSync(L, 'utf8');
const put = (from, to) => { if (!j.includes(from)) throw new Error('LauncherActivity changed: ' + from); j = j.replace(from, to); };
put('import android.os.Bundle;', 'import android.os.Bundle;\nimport android.os.Handler;\nimport android.os.Looper;\nimport android.Manifest;\nimport android.content.SharedPreferences;\nimport android.content.pm.PackageManager;');
put('    @Override\n    protected void onCreate(Bundle savedInstanceState) {\n        super.onCreate(savedInstanceState);', `    private static final int MIC = 41;
    private boolean asking = false;
    private boolean started = false;

    private boolean micAllowed() {
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    // Wait for the microphone answer before opening the game. Asks at most three times, ever.
    @Override
    protected boolean shouldLaunchImmediately() {
        if (micAllowed()) return true;
        SharedPreferences p = getSharedPreferences("mic", MODE_PRIVATE);
        int n = p.getInt("asked", 0);
        if (n >= 3) return true;
        p.edit().putInt("asked", n + 1).apply();
        asking = true;
        return false;
    }

    private void openGame() {
        if (started || isFinishing()) return;
        started = true;
        launchTwa();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == MIC) openGame();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (asking) {
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC);
            // If the box never shows, open the game anyway.
            new Handler(Looper.getMainLooper()).postDelayed(this::openGame, 25000);
        }`);
put('        return uri;', '        // Tell the game what the player answered.\n        return uri.buildUpon().appendQueryParameter("mic", micAllowed() ? "1" : "0").build();'); fs.writeFileSync(L, j);
// The template lists a permission screen that is not in the library, so provide a working one.
fs.writeFileSync(src + 'MicActivity.java', `package ${m.packageId};

import android.Manifest;
import android.app.Activity;
import android.os.Bundle;

public class MicActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 42);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        setResult(results.length > 0 && results[0] == 0 ? RESULT_OK : RESULT_CANCELED);
        finish();
    }
}
`);
const X = out + '/app/src/main/AndroidManifest.xml'; let x = fs.readFileSync(X, 'utf8'); const gone = 'com.meta.androidbrowserhelper.horizonpermissions.PermissionRequestActivity', perm = '<uses-permission android:name="android.permission.RECORD_AUDIO"/>';
if (!x.includes(gone) || !x.includes(perm)) throw new Error('manifest changed'); x = x.replace('android:name="' + gone + '"', 'android:name="MicActivity"').replace(perm, perm + '\n    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS"/>\n    <uses-feature android:name="android.hardware.microphone" android:required="false"/>'); fs.writeFileSync(X, x);
console.log(m.packageId); fs.writeFileSync(out + '/package-id.txt', m.packageId);
const r = out + '/build.gradle'; fs.writeFileSync(r, fs.readFileSync(r, 'utf8').replace(/jcenter\(\)/g, 'mavenCentral()'));
process.exit(0);
