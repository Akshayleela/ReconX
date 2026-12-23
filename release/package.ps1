$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/.."
$previous=$env:RECONX_DB_PASSWORD
try {
    if (!$previous) {
        $env:RECONX_DB_PASSWORD=(Import-Clixml "$env:LOCALAPPDATA\ReconX-db.xml").GetNetworkCredential().Password
    }
    npm.cmd --prefix frontend run build
    if ($LASTEXITCODE) {throw 'React build failed'}
    mvn.cmd -f backend/pom.xml -Prelease clean verify
    if ($LASTEXITCODE) {throw 'Release verification failed'}
    mvn.cmd -f backend/pom.xml "-Dtest=DemoExport" test
    if ($LASTEXITCODE) {throw 'Synthetic export failed'}
    npm.cmd --prefix frontend run build -- --mode demo --outDir dist-demo
    if ($LASTEXITCODE) {throw 'Demo build failed'}
    node release/build-demo.mjs
    if ($LASTEXITCODE) {throw 'Demo packaging failed'}
    $out='backend/target/release'
    Copy-Item release/start-demo.mjs,release/README.md -Destination $out
    Copy-Item backend/target/reconx-0.1.0.jar "$out/reconx.jar"
    New-Item -ItemType Directory "$out/fixtures/day7" -Force | Out-Null
    foreach ($name in 'ledger.csv','switch.csv','network.csv','coverage.properties') {
        Copy-Item "fixtures/day7/$name" "$out/fixtures/day7/"
    }
    New-Item -ItemType Directory releases -Force | Out-Null
    $zip='releases/ReconX-0.1.0.zip'
    Compress-Archive -Path "$out/*" -DestinationPath $zip -Force
    (Get-FileHash $zip).Hash | Set-Content "$zip.sha256" -Encoding ascii
    Write-Output $zip
} finally {
    $env:RECONX_DB_PASSWORD=$previous
    Pop-Location
}
