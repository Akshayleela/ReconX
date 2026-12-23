$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/.."
$previous=$env:RECONX_DB_PASSWORD
$oldDir=$env:RECONX_RELEASE_DIR
try {
    $zip='releases/ReconX-0.1.0.zip'
    if ((Get-FileHash $zip).Hash -ne (Get-Content "$zip.sha256")) { throw 'Checksum mismatch' }
    $env:RECONX_RELEASE_DIR=Join-Path $PWD ('.tools/extract-'+[guid]::NewGuid())
    Expand-Archive -LiteralPath $zip -DestinationPath $env:RECONX_RELEASE_DIR
    if (!$previous) {
        $env:RECONX_DB_PASSWORD=(Import-Clixml "$env:LOCALAPPDATA\ReconX-db.xml").GetNetworkCredential().Password
    }
    npm.cmd --prefix frontend run test:e2e -- --config release.config.js
    if ($LASTEXITCODE) { throw 'Release smoke tests failed' }
} finally {
    $env:RECONX_RELEASE_DIR=$oldDir
    $env:RECONX_DB_PASSWORD=$previous
    Pop-Location
}
