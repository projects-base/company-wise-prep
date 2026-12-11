# Builds the signed Android APK (Trusted Web Activity) and writes the Digital Asset Links file.
# Safe to re-run. Bubblewrap and keytool prompt for the passwords; this script never sees or prints them.
#   .\android\build-apk.ps1
# Run it only AFTER the web manifest and icons are live: push to GitHub and wait for Netlify to deploy first.
$ErrorActionPreference = 'Stop'

$PackageId = 'io.companywiseprep.app'
$Alias     = 'cwp'
$Keystore  = Join-Path $env:USERPROFILE '.android-keys\cwp.jks'
$AndroidDir = $PSScriptRoot
$RepoRoot   = Split-Path $AndroidDir -Parent
$WellKnown  = Join-Path $RepoRoot 'frontend\public\.well-known'
$Apk        = Join-Path $AndroidDir 'app-release-signed.apk'
$TwaManifest = Join-Path $AndroidDir 'twa-manifest.json'
$ManifestUrl = 'https://company-wise-prep.netlify.app/manifest.webmanifest'

function Fail($message) { Write-Host "ERROR: $message" -ForegroundColor Red; exit 1 }

# 1. Preconditions
if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME 'bin\keytool.exe'))) {
    Fail 'JAVA_HOME is not set to a JDK (bin\keytool.exe not found).'
}
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path (Join-Path $sdk 'build-tools'))) { Fail "Android SDK not found at $sdk (set ANDROID_HOME)." }
$keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe'

if (-not (Test-Path $Keystore)) {
    New-Item -ItemType Directory -Force (Split-Path $Keystore) | Out-Null
    Write-Host "Keystore not found: $Keystore" -ForegroundColor Yellow
    Write-Host 'Create it once (keytool asks for a password and your details), keep a backup, then re-run:'
    Write-Host "  & `"$keytool`" -genkeypair -keystore `"$Keystore`" -alias $Alias -keyalg RSA -keysize 2048 -validity 10000"
    exit 1
}

# 2. Bubblewrap needs the web manifest to be live, and its own config so it never asks to download a JDK/SDK
try {
    $response = Invoke-WebRequest -Uri $ManifestUrl -UseBasicParsing -TimeoutSec 20
    $status = [int]$response.StatusCode
} catch {
    $status = 0
}
if ($status -ne 200) { Fail "$ManifestUrl is not live (status $status). Push and wait for Netlify to deploy first." }

$bubblewrapConfig = Join-Path $env:USERPROFILE '.bubblewrap\config.json'
if (-not (Test-Path $bubblewrapConfig)) {
    New-Item -ItemType Directory -Force (Split-Path $bubblewrapConfig) | Out-Null
    $config = [ordered]@{ jdkPath = ($env:JAVA_HOME -replace '\\', '/'); androidSdkPath = ($sdk -replace '\\', '/') }
    [IO.File]::WriteAllText($bubblewrapConfig, (ConvertTo-Json -InputObject $config), (New-Object Text.UTF8Encoding $false))
    Write-Host "Wrote Bubblewrap config $bubblewrapConfig (JDK $env:JAVA_HOME, SDK $sdk)."
}

# 3. Build and sign (Bubblewrap prompts for the keystore and key passwords).
# The committed twa-manifest.json holds a __KEYSTORE__ placeholder; the real path is injected only for the build.
$originalManifest = [IO.File]::ReadAllText($TwaManifest)
Push-Location $AndroidDir
try {
    $keystoreJson = $Keystore.Replace('\', '\\')
    [IO.File]::WriteAllText($TwaManifest, $originalManifest.Replace('__KEYSTORE__', $keystoreJson), (New-Object Text.UTF8Encoding $false))
    $env:ANDROID_HOME = $sdk
    npx --yes @bubblewrap/cli build --skipPwaValidation
    if ($LASTEXITCODE -ne 0) { Fail 'Bubblewrap build failed.' }
} finally {
    [IO.File]::WriteAllText($TwaManifest, $originalManifest, (New-Object Text.UTF8Encoding $false))
    Pop-Location
}
if (-not (Test-Path $Apk)) { Fail "Expected APK not found: $Apk" }

# 4. SHA-256 fingerprint of the signing key (keytool prompts for the store password)
Write-Host "`nReading the signing fingerprint (enter the keystore password when asked)..."
$listing = & $keytool -list -v -keystore $Keystore -alias $Alias
if ($LASTEXITCODE -ne 0) { Fail 'keytool could not read the keystore (wrong password?).' }
$line = $listing | Select-String -Pattern '(?:[0-9A-F]{2}:){31}[0-9A-F]{2}' | Select-Object -First 1
if (-not $line) { Fail 'No SHA-256 fingerprint found in keytool output.' }
$fingerprint = $line.Matches[0].Value

# 5. assetlinks.json: lets Android drop the URL bar for this app on the live site
$links = @(
    [ordered]@{
        relation = @('delegate_permission/common.handle_all_urls')
        target   = [ordered]@{
            namespace                = 'android_app'
            package_name             = $PackageId
            sha256_cert_fingerprints = @($fingerprint)
        }
    }
)
New-Item -ItemType Directory -Force $WellKnown | Out-Null
$json = ConvertTo-Json -InputObject $links -Depth 6
[IO.File]::WriteAllText((Join-Path $WellKnown 'assetlinks.json'), $json + "`n", (New-Object Text.UTF8Encoding $false))

Write-Host "`nAPK:         $Apk" -ForegroundColor Green
Write-Host "Fingerprint: $fingerprint"
Write-Host "Wrote:       $WellKnown\assetlinks.json"
Write-Host "`nNext steps:"
Write-Host '  1. git add frontend/public/.well-known/assetlinks.json; git commit -m "Android asset links"; git push'
Write-Host '  2. Wait for the Netlify deploy, then check https://company-wise-prep.netlify.app/.well-known/assetlinks.json'
Write-Host '  3. Copy the APK to your phone and install it (the URL bar disappears once the asset links are live).'
