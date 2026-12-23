param([ValidateRange(1,100000)][int]$Count=10, [string]$Folder='synthetic-batch')
$ErrorActionPreference='Stop'
New-Item -ItemType Directory -Path $Folder | Out-Null
Copy-Item "$PSScriptRoot/fixtures/day2/coverage.properties" $Folder
$headers = @{
    ledger='entry_type,original_event_id'
    switch='kind,status'
    network='outcome,failure_reason'
    expected='payment_id,label'
}
foreach ($source in $headers.Keys) {
    $writer = [IO.StreamWriter]::new((Join-Path (Resolve-Path $Folder).Path "$source.csv"))
    try {
        $common = 'event_id,payment_id,rrn,occurred_at,amount_paise,currency,'
        if ($source -eq 'expected') { $common = '' }
        $writer.WriteLine($common+$headers[$source])
        for ($i=1; $i -le $Count; $i++) {
            $ref = $i.ToString('D12')
            $base = "GEN$i,$ref,2026-03-10T12:00:00+05:30,$($i*100),INR"
            $pending = $i % 5 -eq 0
            $line = switch ($source) {
                ledger { "GL$i,$base,DEBIT," }
                switch { if ($pending) { "GS$i,$base,TRANSFER,TIMEOUT" } else { "GS$i,$base,TRANSFER,SUCCESS" } }
                network { if ($pending) { "GN$i,$base,PENDING," } else { "GN$i,$base,CREDIT_CONFIRMED," } }
                expected { if ($pending) { "GEN$i,PENDING" } else { "GEN$i,SUCCESS" } }
            }
            $writer.WriteLine($line)
        }
    } finally { $writer.Dispose() }
}
