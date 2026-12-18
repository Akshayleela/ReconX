param([ValidateSet('verify','serve','import')] [string]$Action='verify',
      [string]$Folder='fixtures/day2')
$ErrorActionPreference='Stop'
$old = $env:RECONX_DB_PASSWORD
try {
    if (!$old) {
        $env:RECONX_DB_PASSWORD = (Import-Clixml "$env:LOCALAPPDATA\ReconX-db.xml").GetNetworkCredential().Password
    }
    switch ($Action) {
        verify { mvn.cmd -f "$PSScriptRoot/backend/pom.xml" verify }
        serve { mvn.cmd -f "$PSScriptRoot/backend/pom.xml" spring-boot:run "-Dspring-boot.run.arguments=--reconx.upload=true" }
        import {
            $path = (Resolve-Path $Folder).Path
            java -jar "$PSScriptRoot/backend/target/reconx-0.1.0.jar" --spring.main.web-application-type=none "--reconx.import=$path"
        }
    }
    if ($LASTEXITCODE) { throw "ReconX $Action failed" }
} finally {
    $env:RECONX_DB_PASSWORD = $old
}
