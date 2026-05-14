# Android + Play Store Release Guide

This project already uses Capacitor and includes an Android app in `android/`.

## 1) Prerequisites

- Node.js installed
- Android Studio installed (latest stable)
- JDK 17 installed
- Android SDK + build tools installed from Android Studio

If `java` is not in PATH on Windows, run this in PowerShell before release commands:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

## 2) Build and sync web app to Android

```bash
npm run android:sync
```

This runs a production web build and copies it to:

`android/app/src/main/assets/public`

## 3) Create your Play Store upload keystore (one-time)

From project root:

```bash
keytool -genkeypair -v -keystore android/app/upload-keystore.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties` from `android/keystore.properties.example` and fill values:

```properties
storeFile=upload-keystore.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=upload
keyPassword=YOUR_KEY_PASSWORD
```

## 4) Set app version before each upload

Edit `android/app/build.gradle`:

- `versionCode` must increase every release (1, 2, 3, ...)
- `versionName` is the user-facing version ("1.0", "1.1", ...)

## 5) Generate Play Store bundle (`.aab`)

```bash
npm run android:bundle:release
```

Output file:

`android/app/build/outputs/bundle/release/app-release.aab`

## 6) Upload to Play Console

- Go to Google Play Console
- App -> Production (or Internal testing)
- Create new release
- Upload `app-release.aab`
- Complete Store listing + Data safety + Content rating + Privacy policy
- Review and roll out

## 7) Play Store safety checklist (required)

These are mandatory to reduce rejection risk:

- Ensure Privacy Policy URL is live and clearly explains camera/mic/notifications/location handling.
- In Play Console Data safety, declare every data type you collect or transmit.
- Request runtime permissions only when feature is tapped (never on app launch).
- Keep location permission disabled unless you ship a real location feature.
- Test app in airplane mode: app should show offline UI and open cached screens.
- Verify no crashes on launch, login, dashboard, and one lesson route.
- Keep ads/claims/screenshots accurate to in-app behavior.
- Increase `versionCode` for each upload.

## 8) Local testing build (optional)

```bash
npm run android:apk:release
```

APK output:

`android/app/build/outputs/apk/release/app-release.apk`
