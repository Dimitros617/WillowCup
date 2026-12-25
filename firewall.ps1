# ChristmasCup - firewall pro sazky z mobilu (vola start.bat a uklid-firewall.bat).
#   -CheckOnly : jen zjisti, jestli se mobily pripoji (exit 0 = ano, 1 = ne)
#   -Start     : pozada o prava spravce a spusti pomocnika (-Hold), pocka na vysledek
#   -Hold      : povoli port 4180 pro mistni sit, vypne BLOKUJICI pravidla pro Node.js,
#                pocka na zavreni okna appky a vsechno vrati
#   -Revert    : vrati zmeny rucne (kdyz se pocitac vypnul driv nez appka)
# Zmeny jsou zapsane v data\firewall.json, vraci se jen to, co zmenil tento skript.
# Blokujici pravidla vytvori Windows, kdyz se v okne firewallu klikne "Zrusit".
# Blokovani ma vzdy prednost pred povolenim.
param([switch]$CheckOnly, [switch]$Start, [switch]$Hold, [switch]$Revert, [int]$Window, [string]$Node)

$rule = 'ChristmasCup-sazky'
$port = 4180
$stateFile = Join-Path $PSScriptRoot 'data\firewall.json'

# Dotaz primo na Node.js. Prochazet vsechna pravidla po jednom trva i pul minuty.
function Get-Blocks {
    if (-not $Node) { return }
    Get-NetFirewallApplicationFilter -Program $Node -ErrorAction SilentlyContinue | Get-NetFirewallRule |
        Where-Object { $_.Direction -eq 'Inbound' -and $_.Action -eq 'Block' -and $_.Enabled -eq 'True' }
}
function Test-Rule { [bool](Get-NetFirewallRule -DisplayName $rule -ErrorAction SilentlyContinue) }
function Test-Open { (Test-Rule) -and -not @(Get-Blocks).Count }
function Read-State {
    if (Test-Path $stateFile) {
        try { $s = Get-Content -Raw $stateFile | ConvertFrom-Json; return @{ helper = [int]$s.helper; window = [int]$s.window; ready = [bool]$s.ready; error = $s.error; disabled = @($s.disabled | Where-Object { $_ }) } } catch { }
    }
    return @{ helper = 0; window = 0; ready = $false; error = $null; disabled = @() }
}
function Test-Alive($id) { [bool]($id -and (Get-Process -Id $id -ErrorAction SilentlyContinue)) }
function Save-State($s) {
    New-Item -ItemType Directory -Force -Path (Split-Path $stateFile) | Out-Null
    $s | ConvertTo-Json | Set-Content -Path $stateFile -Encoding UTF8
}
function Undo-Changes {
    $s = Read-State
    if (Test-Rule) { Remove-NetFirewallRule -DisplayName $rule }
    # Soubor muze prepsat i program bez prav spravce, proto se zapne jen skutecne
    # blokujici pravidlo pro Node.js a nic jineho.
    foreach ($n in $s.disabled) {
        if ($n -match '[*?]') { continue }
        $r = Get-NetFirewallRule -Name $n -ErrorAction SilentlyContinue
        if (-not $r -or $r.Direction -ne 'Inbound' -or $r.Action -ne 'Block') { continue }
        if (($r | Get-NetFirewallApplicationFilter).Program -like '*\node.exe') { Enable-NetFirewallRule -Name $n }
    }
    if (Test-Path $stateFile) { Remove-Item $stateFile -Force }
}

if ($CheckOnly) { if (Test-Open) { exit 0 } else { exit 1 } }

if ($Start) {
    $old = Read-State
    # Appka uz bezi v jinem okne: port je povoleny, neni co menit.
    if ($old.ready -and (Test-Alive $old.helper) -and (Test-Alive $old.window)) { exit 0 }
    # Pomocnik prave zavreneho okna jeste vraci firewall, nech ho dokoncit.
    for ($i = 0; $i -lt 40 -and (Test-Alive $old.helper); $i++) { Start-Sleep -Milliseconds 500 }
    $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID").ParentProcessId
    $arg = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Hold -Window $cmd -Node `"$Node`""
    try { Start-Process powershell -Verb RunAs -WindowStyle Hidden -ArgumentList $arg -ErrorAction Stop }
    catch { Write-Output '  Povoleni jsi odmitl/a, nebo ho Windows nedovolily.'; exit 1 }
    Write-Output '  Nastavuji firewall, chvili to potrva ...'
    for ($i = 0; $i -lt 120; $i++) {
        $s = Read-State
        if ($s.window -eq $cmd -and $s.error) { Write-Output "  Chyba: $($s.error)"; exit 1 }
        if ($s.window -eq $cmd -and $s.ready) { exit 0 }
        Start-Sleep -Milliseconds 500
    }
    Write-Output '  Firewall neodpovedel do minuty.'
    exit 1
}

if ($Hold) {
    $ErrorActionPreference = 'Stop'
    $app = Get-Process -Id $Window -ErrorAction SilentlyContinue
    if (-not $app) { exit 1 }
    # Seznam vypnutych pravidel z minula se zachova, aby se vratila i po vypadku.
    $s = Read-State; $s.helper = $PID; $s.window = $Window; $s.ready = $false; $s.error = $null
    try {
        $blocks = @(Get-Blocks)
        $s.disabled = @(@($s.disabled) + @($blocks | ForEach-Object { $_.Name }) | Where-Object { $_ } | Select-Object -Unique)
        Save-State $s
        if (-not (Test-Rule)) {
            New-NetFirewallRule -DisplayName $rule -Direction Inbound -Protocol TCP -LocalPort $port -Program $Node -Action Allow -Profile Any -RemoteAddress LocalSubnet | Out-Null
        }
        foreach ($b in $blocks) { Disable-NetFirewallRule -Name $b.Name }
        if (-not (Test-Open)) { throw 'pravidlo se nepodarilo nastavit' }
        $s.ready = $true; Save-State $s
    } catch { $s.error = "$_"; Save-State $s }
    $app.WaitForExit()
    Undo-Changes
    exit 0
}

if ($Revert) { Undo-Changes; Write-Output 'Firewall je v puvodnim stavu.'; exit 0 }

Write-Output 'Pouziti: firewall.ps1 -CheckOnly | -Start | -Revert'
exit 2
