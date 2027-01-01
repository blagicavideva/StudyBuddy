# StudyBuddy Android

The Android app opens the same HTTPS application at
`https://studybuddy-6tz3.onrender.com` using a Trusted Web Activity.
It requires an internet connection and a compatible browser on the device.

## Build on Windows

Install JDK 17 and Android SDK Platform 37 with Build Tools 36.0.0, then run
from the repository root in PowerShell:

```powershell
./scripts/build-android-twa.ps1
```

The signed APK is copied to `output/apk/StudyBuddy.apk`. The first build downloads
Gradle and Android dependencies. The signing key and its Windows-user-protected
password are stored in the ignored `.local-signing` directory. Keep a secure,
recoverable backup of the signing key and password. Updates must use the same key.
The DPAPI password file is tied to the Windows user and machine.

## Website association

Deploy `apps/web/public/.well-known/assetlinks.json` with the web application.
It contains the public signing-certificate fingerprint. The URL
`https://studybuddy-6tz3.onrender.com/.well-known/assetlinks.json` must return
HTTP 200 and JSON without a redirect. Until the association is deployed and
verified by the browser, the app can open as a Custom Tab with browser UI.
The private keystore and password must never be committed or uploaded.
