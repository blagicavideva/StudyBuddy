param(
    [string]$GradlePath = "",
    [switch]$PrepareOnly
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$signing = Join-Path $root ".local-signing"
$store = Join-Path $signing "studybuddy-release.p12"
$passwordFile = Join-Path $signing "password.dpapi"
New-Item -ItemType Directory -Force -Path $signing | Out-Null
if ((Test-Path $store) -and !(Test-Path $passwordFile)) {
    throw "Signing files are incomplete. Restore the matching keystore and password file."
}
if (!(Test-Path $passwordFile)) {
    $random = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    $secure = ConvertTo-SecureString $random -AsPlainText -Force
    $secure | ConvertFrom-SecureString | Set-Content -LiteralPath $passwordFile
    $random = $null
}
$secure = (Get-Content -LiteralPath $passwordFile -Raw).Trim() | ConvertTo-SecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $env:STUDYBUDDY_KEYSTORE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $env:STUDYBUDDY_KEYSTORE_PATH = $store
    if (!(Test-Path $store)) {
        & keytool -genkeypair -noprompt -storetype PKCS12 -keystore $store -alias studybuddy -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=StudyBuddy,O=StudyBuddy,C=SI" -storepass:env STUDYBUDDY_KEYSTORE_PASSWORD -keypass:env STUDYBUDDY_KEYSTORE_PASSWORD 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Keystore generation failed." }
    }
    $details = & keytool "-J-Duser.language=en" -list -v -keystore $store -alias studybuddy -storepass:env STUDYBUDDY_KEYSTORE_PASSWORD 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0 -or $details -notmatch 'SHA256:\s*([0-9A-F:]+)') { throw "Cannot read signing certificate." }
    $fingerprint = $Matches[1]
    $assetDirectory = Join-Path $root "apps/web/public/.well-known"
    New-Item -ItemType Directory -Force -Path $assetDirectory | Out-Null
    $statement = @(@{
        relation = @("delegate_permission/common.handle_all_urls")
        target = @{ namespace = "android_app"; package_name = "si.studybuddy.app"; sha256_cert_fingerprints = @($fingerprint) }
    })
    $statement | ConvertTo-Json -Depth 5 -AsArray | Set-Content -Encoding utf8NoBOM -LiteralPath (Join-Path $assetDirectory "assetlinks.json")
    Write-Output "Public Android certificate association prepared."
    if (!$PrepareOnly) {
        if (!$GradlePath) {
            $wrapper = Join-Path $root "apps/android-twa/gradlew.bat"
            if (Test-Path $wrapper) { $GradlePath = $wrapper }
            else { $GradlePath = (Get-Command gradle -ErrorAction Stop).Source }
        }
        if (!$env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA "Android/Sdk" }
        Push-Location (Join-Path $root "apps/android-twa")
        try {
            & $GradlePath :app:assembleRelease
            if ($LASTEXITCODE -ne 0) { throw "Android build failed." }
        } finally { Pop-Location }
        $output = Join-Path $root "output/apk"
        New-Item -ItemType Directory -Force -Path $output | Out-Null
        Copy-Item -LiteralPath (Join-Path $root "apps/android-twa/app/build/outputs/apk/release/app-release.apk") -Destination (Join-Path $output "StudyBuddy.apk") -Force
        Write-Output "APK: $output\StudyBuddy.apk"
    }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    Remove-Item Env:STUDYBUDDY_KEYSTORE_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:STUDYBUDDY_KEYSTORE_PATH -ErrorAction SilentlyContinue
}
