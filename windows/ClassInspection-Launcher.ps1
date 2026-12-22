# Class Inspection για Windows - εκκινητής
# (c) 2026 Nikos Koukounas. Με επιφύλαξη παντός δικαιώματος (ν.2121/1993).
#
# Τρέχει κρυφά από το ClassInspection.exe (Windows PowerShell 5.x, Windows 10 / 11, χωρίς διαχειριστή).
#  1. Πρώτη φορά: ζητά URL και κλειδί του Apps Script (ίδια με του tablet), φτιάχνει συντομεύσεις.
#  2. Κάθε εκκίνηση: ρωτά το cloud για νέα έκδοση και την κατεβάζει μόνη της (χωρίς ερώτηση).
#     Χωρίς internet ανοίγει την τελευταία έκδοση που υπάρχει στον υπολογιστή.
#  3. Ανοίγει την εφαρμογή σε δικό της παράθυρο Microsoft Edge (ή Google Chrome).
# Δεδομένα: %LOCALAPPDATA%\ClassInspection (app\, profile\, config.json, launcher.log).
# Μεταβλητές από το exe: CI_EXE, CI_HOME, CI_PS1, CI_BUILTIN, CI_ARGS.

$LauncherVersion = '__LVER__'
$ErrorActionPreference = 'Stop'

$H = $env:CI_HOME
if (-not $H) { $H = Join-Path $env:LOCALAPPDATA 'ClassInspection' }
$AppDir = Join-Path $H 'app'
$ProfileDir = Join-Path $H 'profile'
$CfgPath = Join-Path $H 'config.json'
$LogPath = Join-Path $H 'launcher.log'
$Builtin = $env:CI_BUILTIN
if (-not $Builtin) { $Builtin = Join-Path $H 'bin\builtin.html' }
$Index = Join-Path $AppDir 'index.html'
$StableExe = Join-Path $H 'ClassInspection.exe'
$ArgsText = [string]$env:CI_ARGS

foreach ($d in @($H, $AppDir, $ProfileDir)) { if (-not (Test-Path -LiteralPath $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null } }

function Write-Log([string]$m) {
    try {
        if ((Test-Path -LiteralPath $LogPath) -and (Get-Item -LiteralPath $LogPath).Length -gt 262144) {
            Move-Item -LiteralPath $LogPath -Destination ($LogPath + '.old') -Force
        }
        Add-Content -LiteralPath $LogPath -Value ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '  ' + $m) -Encoding UTF8
    } catch { }
}

$NoUi = ($env:CI_NOUI -eq '1')   # μόνο για αυτόματες δοκιμές
if (-not $NoUi) {
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -AssemblyName System.Drawing
    [System.Windows.Forms.Application]::EnableVisualStyles()
}

# TLS 1.2 (απαραίτητο για Google σε παλαιότερα Windows 10 με .NET 4.x)
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072 } catch { }

$Json = $null
try {
    Add-Type -AssemblyName System.Web.Extensions
    $Json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $Json.MaxJsonLength = [int]::MaxValue
} catch { }
function ConvertFrom-J([string]$t) {
    if ($Json) { return $Json.DeserializeObject($t) }
    return ($t | ConvertFrom-Json -AsHashtable)
}
function ConvertTo-J($o) {
    if ($Json) { return $Json.Serialize($o) }
    return ($o | ConvertTo-Json -Compress -Depth 5)
}
function Get-J($o, [string]$k) {
    if ($null -eq $o -or -not ($o -is [System.Collections.IDictionary])) { return $null }
    # Dictionary<string,object> (JavaScriptSerializer) δεν έχει δημόσιο Contains: ContainsKey και στα δύο
    if ($o.ContainsKey($k)) { return $o[$k] }
    return $null
}

function Show-Msg([string]$text, [string]$icon = 'Information') {
    if ($NoUi) { Write-Log ('MSG: ' + $text); return }
    [void][System.Windows.Forms.MessageBox]::Show($text, 'Class Inspection', 'OK', $icon)
}

# ---------- εκδόσεις ----------
function ConvertTo-Ver([string]$v) {
    $p = @(($v -replace '[^\d.]', '').Split('.') | Where-Object { $_ -ne '' } | ForEach-Object { [int]$_ })
    while ($p.Count -lt 4) { $p += 0 }
    return New-Object Version($p[0], $p[1], $p[2], $p[3])
}
function Compare-Ver([string]$a, [string]$b) { return (ConvertTo-Ver $a).CompareTo((ConvertTo-Ver $b)) }

function Get-HtmlVersion([string]$path) {
    if (-not $path -or -not (Test-Path -LiteralPath $path)) { return $null }
    try {
        $fs = [IO.File]::OpenRead($path)
        try { $buf = New-Object byte[] 16384; $n = $fs.Read($buf, 0, $buf.Length) } finally { $fs.Close() }
        $head = [Text.Encoding]::UTF8.GetString($buf, 0, $n)
        $m = [regex]::Match($head, '<title>Class Inspection v([\d.]+)</title>')
        if ($m.Success) { return $m.Groups[1].Value }
    } catch { }
    return $null
}

# ---------- ρυθμίσεις (το κλειδί κρυπτογραφημένο με DPAPI, μόνο για αυτόν τον χρήστη) ----------
function Read-Config {
    $c = @{ url = ''; key = ''; at = ''; asked = $false; lastVer = '' }
    if (Test-Path -LiteralPath $CfgPath) {
        try {
            $o = ConvertFrom-J ([IO.File]::ReadAllText($CfgPath, [Text.Encoding]::UTF8))
            foreach ($k in @('url', 'at', 'lastVer')) { if (Get-J $o $k) { $c[$k] = [string](Get-J $o $k) } }
            $c.asked = [bool](Get-J $o 'asked')
            if (Get-J $o 'keyEnc') {
                try {
                    $ss = ConvertTo-SecureString ([string](Get-J $o 'keyEnc'))
                    $c.key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($ss))
                } catch { Write-Log 'Το κλειδί δεν αποκρυπτογραφήθηκε (άλλος χρήστης/υπολογιστής).' }
            }
        } catch { Write-Log ('config.json: ' + $_.Exception.Message) }
    }
    return $c
}
function Save-Config($c) {
    $enc = ''
    if ($c.key) { $enc = ConvertTo-SecureString $c.key -AsPlainText -Force | ConvertFrom-SecureString }
    $o = @{ url = $c.url; keyEnc = $enc; at = $c.at; asked = [bool]$c.asked; lastVer = $c.lastVer }
    [IO.File]::WriteAllText($CfgPath, (ConvertTo-J $o), (New-Object Text.UTF8Encoding($false)))
}

# ---------- cloud (Apps Script ClassInspection-Cloud, ίδιο με του tablet) ----------
function Invoke-CiApi([string]$url, [string]$key, [string]$op, [hashtable]$body, [int]$timeoutMs = 10000) {
    $q = @{ op = $op; key = $key; app = 'ClassInspection'; ver = $script:CurVer; client = 'windows-exe' }
    if ($body) { foreach ($k in $body.Keys) { $q[$k] = $body[$k] } }
    $bytes = [Text.Encoding]::UTF8.GetBytes((ConvertTo-J $q))
    $req = [Net.HttpWebRequest]::Create($url)
    $req.Method = 'POST'
    $req.ContentType = 'text/plain;charset=utf-8'
    $req.AllowAutoRedirect = $true
    $req.Timeout = $timeoutMs
    $req.ReadWriteTimeout = $timeoutMs
    $req.UserAgent = 'ClassInspection-Windows/' + $LauncherVersion
    try { $req.Proxy = [Net.WebRequest]::GetSystemWebProxy(); $req.Proxy.Credentials = [Net.CredentialCache]::DefaultCredentials } catch { }
    $req.ContentLength = $bytes.Length
    $s = $req.GetRequestStream(); $s.Write($bytes, 0, $bytes.Length); $s.Close()
    $resp = $req.GetResponse()
    try {
        $rd = New-Object IO.StreamReader($resp.GetResponseStream(), [Text.Encoding]::UTF8)
        $t = $rd.ReadToEnd(); $rd.Close()
    } finally { $resp.Close() }
    try { $j = ConvertFrom-J $t } catch { $j = $null }
    if ($null -eq $j -or -not ($j -is [System.Collections.IDictionary])) { throw 'Μη έγκυρη απάντηση από το cloud (σωστό το URL …/exec;)' }
    if (-not (Get-J $j 'ok')) {
        $e = 'Σφάλμα cloud'; if (Get-J $j 'error') { $e = [string](Get-J $j 'error') }
        throw $e
    }
    return $j
}

# ---------- παράθυρο ρυθμίσεων ----------
function Show-Setup($c, [string]$note) {
    if ($NoUi) { return $null }
    $f = New-Object System.Windows.Forms.Form
    $f.Text = 'Class Inspection - Ρυθμίσεις cloud'
    $f.StartPosition = 'CenterScreen'; $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false; $f.MinimizeBox = $false
    $f.Font = New-Object System.Drawing.Font('Segoe UI', 10)
    $f.ClientSize = New-Object System.Drawing.Size(560, 330)
    $f.TopMost = $true
    try { $f.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon($env:CI_EXE) } catch { }

    $l0 = New-Object System.Windows.Forms.Label
    $l0.SetBounds(16, 12, 528, 80)
    $l0.Text = "Βάλε τα ίδια στοιχεία που έχει το tablet (Περισσότερα → Cloud).`r`nΜε αυτά ο υπολογιστής παίρνει και ανεβάζει τα ίδια δεδομένα και ενημερώνεται μόνος του.`r`n" + $note
    $f.Controls.Add($l0)
    $l1 = New-Object System.Windows.Forms.Label; $l1.Text = 'URL του Apps Script (…/exec):'; $l1.SetBounds(16, 98, 528, 22); $f.Controls.Add($l1)
    $tu = New-Object System.Windows.Forms.TextBox; $tu.SetBounds(16, 122, 528, 26); $tu.Text = $c.url; $f.Controls.Add($tu)
    $l2 = New-Object System.Windows.Forms.Label; $l2.Text = 'Κλειδί πρόσβασης:'; $l2.SetBounds(16, 158, 528, 22); $f.Controls.Add($l2)
    $tk = New-Object System.Windows.Forms.TextBox; $tk.SetBounds(16, 182, 528, 26); $tk.Text = $c.key; $tk.UseSystemPasswordChar = $true; $f.Controls.Add($tk)
    $cb = New-Object System.Windows.Forms.CheckBox; $cb.Text = 'Εμφάνιση κλειδιού'; $cb.SetBounds(16, 212, 300, 24); $cb.Add_CheckedChanged({ $tk.UseSystemPasswordChar = -not $cb.Checked }); $f.Controls.Add($cb)
    $st = New-Object System.Windows.Forms.Label; $st.SetBounds(16, 240, 528, 36); $st.ForeColor = [System.Drawing.Color]::FromArgb(137, 31, 3); $f.Controls.Add($st)

    $bOk = New-Object System.Windows.Forms.Button; $bOk.Text = 'Δοκιμή και αποθήκευση'; $bOk.SetBounds(16, 284, 220, 34); $f.Controls.Add($bOk)
    $bNo = New-Object System.Windows.Forms.Button; $bNo.Text = 'Χωρίς cloud'; $bNo.SetBounds(248, 284, 140, 34); $f.Controls.Add($bNo)
    $bCa = New-Object System.Windows.Forms.Button; $bCa.Text = 'Άκυρο'; $bCa.SetBounds(400, 284, 144, 34); $f.Controls.Add($bCa)
    $f.AcceptButton = $bOk; $f.CancelButton = $bCa

    $script:SetupResult = $null
    $bOk.Add_Click({
        $u = $tu.Text.Trim(); $k = $tk.Text.Trim()
        if ($u -notmatch '^https://script\.google\.com/.+/exec$') { $st.Text = 'Το URL πρέπει να είναι της μορφής https://script.google.com/macros/s/…/exec'; return }
        $st.Text = 'Δοκιμή σύνδεσης…'; $f.Refresh()
        try {
            $r = Invoke-CiApi $u $k 'ping' $null 15000
            $script:SetupResult = @{ url = $u; key = $k }
            Write-Log ('Ρυθμίσεις cloud OK: ' + [string](Get-J $r 'name'))
            $f.DialogResult = 'OK'; $f.Close()
        } catch { $st.Text = 'Αποτυχία: ' + $_.Exception.Message }
    })
    $bNo.Add_Click({ $script:SetupResult = @{ url = ''; key = '' }; $f.DialogResult = 'OK'; $f.Close() })
    [void]$f.ShowDialog()
    $res = $script:SetupResult
    $f.Dispose()
    return $res
}

# ---------- μικρό παράθυρο προόδου ----------
$Splash = $null
function Show-Splash([string]$text) {
    if ($NoUi) { Write-Log ('SPLASH: ' + $text); return }
    if (-not $script:Splash) {
        $s = New-Object System.Windows.Forms.Form
        $s.FormBorderStyle = 'None'; $s.StartPosition = 'CenterScreen'; $s.ShowInTaskbar = $true; $s.TopMost = $true
        $s.Size = New-Object System.Drawing.Size(420, 110); $s.BackColor = [System.Drawing.Color]::FromArgb(137, 31, 3)
        $s.Text = 'Class Inspection'
        $lb = New-Object System.Windows.Forms.Label; $lb.Dock = 'Fill'; $lb.TextAlign = 'MiddleCenter'; $lb.ForeColor = [System.Drawing.Color]::White
        $lb.Font = New-Object System.Drawing.Font('Segoe UI', 11)
        $s.Controls.Add($lb); $s.Tag = $lb
        $script:Splash = $s; $s.Show()
    }
    $script:Splash.Tag.Text = "Class Inspection`r`n" + $text
    [System.Windows.Forms.Application]::DoEvents()
}
function Close-Splash { if ($script:Splash) { $script:Splash.Close(); $script:Splash.Dispose(); $script:Splash = $null } }

# ---------- βρες browser ----------
function Find-Browser {
    $cands = @()
    foreach ($exe in @('msedge.exe', 'chrome.exe')) {
        foreach ($root in @('HKCU:', 'HKLM:', 'HKLM:\SOFTWARE\WOW6432Node')) {
            $k = $root + '\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\' + $exe
            if ($root -like '*WOW6432Node') { $k = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\App Paths\' + $exe }
            try { $v = (Get-ItemProperty -LiteralPath $k -ErrorAction Stop).'(default)'; if ($v) { $cands += $v.Trim('"') } } catch { }
        }
        $sub = 'Microsoft\Edge\Application\msedge.exe'
        if ($exe -eq 'chrome.exe') { $sub = 'Google\Chrome\Application\chrome.exe' }
        foreach ($pf in @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:ProgramW6432, $env:LOCALAPPDATA)) {
            if ($pf) { $cands += (Join-Path $pf $sub) }
        }
    }
    foreach ($c in $cands) { if ($c -and (Test-Path -LiteralPath $c)) { return $c } }
    return $null
}

# ---------- συντομεύσεις και σταθερό αντίγραφο του exe ----------
function Install-Shortcuts {
    if ($NoUi) { return }
    try {
        $src = $env:CI_EXE
        if ($src -and (Test-Path -LiteralPath $src) -and ($src -ne $StableExe)) {
            $copy = $true
            if (Test-Path -LiteralPath $StableExe) {
                $a = (Get-Item -LiteralPath $src).VersionInfo.FileVersion; $b = (Get-Item -LiteralPath $StableExe).VersionInfo.FileVersion
                if ($a -and $b -and (Compare-Ver $a $b) -lt 0) { $copy = $false }
                elseif ((Get-Item -LiteralPath $src).Length -eq (Get-Item -LiteralPath $StableExe).Length -and $a -eq $b) { $copy = $false }
            }
            if ($copy) {
                for ($i = 0; $i -lt 10; $i++) { try { Copy-Item -LiteralPath $src -Destination $StableExe -Force; break } catch { Start-Sleep -Milliseconds 300 } }
                try { Unblock-File -LiteralPath $StableExe } catch { }
                Write-Log ('Αντίγραφο exe: ' + $StableExe)
            }
        }
        if (-not (Test-Path -LiteralPath $StableExe)) { return }
        $ws = New-Object -ComObject WScript.Shell
        $desk = [Environment]::GetFolderPath('Desktop')
        $menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'Class Inspection'
        if (-not (Test-Path -LiteralPath $menu)) { New-Item -ItemType Directory -Path $menu -Force | Out-Null }
        $list = @(
            @{ p = (Join-Path $desk 'Class Inspection.lnk'); a = ''; d = 'Class Inspection - ημερολόγιο επιθεώρησης αιθουσών' },
            @{ p = (Join-Path $menu 'Class Inspection.lnk'); a = ''; d = 'Class Inspection - ημερολόγιο επιθεώρησης αιθουσών' },
            @{ p = (Join-Path $menu 'Class Inspection - Ρυθμίσεις cloud.lnk'); a = '-setup'; d = 'URL και κλειδί του Apps Script' }
        )
        foreach ($x in $list) {
            if ($desk -and $x.p) {
                $l = $ws.CreateShortcut($x.p)
                $l.TargetPath = $StableExe; $l.Arguments = $x.a; $l.WorkingDirectory = $H
                $l.IconLocation = $StableExe + ',0'; $l.Description = $x.d
                $l.Save()
            }
        }
    } catch { Write-Log ('Συντομεύσεις: ' + $_.Exception.Message) }
}

# ---------- index.html = η έκδοση + ρυθμίσεις από τον εκκινητή ----------
function Write-Index([string]$src) {
    # index.html = η έκδοση + ρυθμίσεις από τον εκκινητή (σταθερό όνομα, ώστε τα δεδομένα να μένουν ίδια)
    $html = [IO.File]::ReadAllText($src, [Text.Encoding]::UTF8)
    $wx = @{ url = $script:Cfg.url; key = $script:Cfg.key; at = $script:Cfg.at; exe = $LauncherVersion }
    $inj = '<script>window.__CICFG=' + ((ConvertTo-J $wx) -replace '</', '<\/') + '</script>'
    $i = $html.IndexOf('<body>')
    if ($i -ge 0) { $html = $html.Substring(0, $i + 6) + $inj + $html.Substring($i + 6) } else { $html = $inj + $html }
    $old = $null; if (Test-Path -LiteralPath $Index) { try { $old = [IO.File]::ReadAllText($Index, [Text.Encoding]::UTF8) } catch { } }
    if ($old -ne $html) { [IO.File]::WriteAllText($Index, $html, (New-Object Text.UTF8Encoding($false))) }
    if ($script:Cfg.lastVer -ne $script:CurVer) { $script:Cfg.lastVer = $script:CurVer; try { Save-Config $script:Cfg } catch { } }
}

# ---------- «classinspection:update» (HKCU, χωρίς διαχειριστή): ενημέρωση από το κουμπί μέσα στην εφαρμογή ----------
function Register-Protocol {
    if ($NoUi) { return }
    try {
        $exe = $StableExe; if (-not (Test-Path -LiteralPath $exe)) { $exe = $env:CI_EXE }
        if (-not $exe -or -not (Test-Path -LiteralPath $exe)) { return }
        $k = 'HKCU:\Software\Classes\classinspection'
        $cmd = '"' + $exe + '" "%1"'
        $cur = $null; try { $cur = (Get-ItemProperty -LiteralPath ($k + '\shell\open\command') -ErrorAction Stop).'(default)' } catch { }
        if ($cur -eq $cmd) { return }
        New-Item -Path ($k + '\shell\open\command') -Force | Out-Null
        Set-ItemProperty -LiteralPath $k -Name '(default)' -Value 'URL:Class Inspection'
        Set-ItemProperty -LiteralPath $k -Name 'URL Protocol' -Value ''
        Set-ItemProperty -LiteralPath ($k + '\shell\open\command') -Name '(default)' -Value $cmd
        Write-Log ('Καταχώριση classinspection: → ' + $exe)
    } catch { Write-Log ('Πρωτόκολλο: ' + $_.Exception.Message) }
}

# ---------- κύρια ροή ----------
Write-Log ('Εκκίνηση εκκινητή ' + $LauncherVersion + ' · PS ' + $PSVersionTable.PSVersion + ' · ' + [Environment]::OSVersion.VersionString + ' · args: ' + $ArgsText)
try {
    $cfg = Read-Config; $script:Cfg = $cfg
    Register-Protocol
    $first = -not $cfg.asked
    if ($first) { Install-Shortcuts } elseif ($env:CI_EXE -and ($env:CI_EXE -ne $StableExe)) { Install-Shortcuts }

    $shift = $false
    if (-not $NoUi) { $shift = (([int][System.Windows.Forms.Control]::ModifierKeys) -band 0x10000) -ne 0 }
    $wantSetup = $first -or ($ArgsText -match '(^|\s)[-/]setup(\s|$)') -or $shift
    if ($wantSetup) {
        $r = Show-Setup $cfg ''
        if ($r) {
            $cfg.url = $r.url; $cfg.key = $r.key; $cfg.asked = $true; $cfg.at = (Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss')
            Save-Config $cfg
        } elseif ($first) { $cfg.asked = $true; Save-Config $cfg }
    }

    # τρέχουσα τοπική έκδοση: η μεγαλύτερη από ενσωματωμένη και κατεβασμένες
    $src = $null; $script:CurVer = '0'
    $cands = @()
    if (Test-Path -LiteralPath $Builtin) { $cands += $Builtin }
    $cands += @(Get-ChildItem -LiteralPath $AppDir -Filter 'ClassInspection_v*.html' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    foreach ($c in $cands) {
        $v = Get-HtmlVersion $c
        if ($v -and ((-not $src) -or (Compare-Ver $v $script:CurVer) -gt 0)) { $src = $c; $script:CurVer = $v }
    }
    Write-Log ('Τοπική έκδοση: ' + $script:CurVer)

    # αυτόματη ενημέρωση από το cloud (χωρίς ερώτηση)
    # v1.13.3: μεγαλύτερο όριο χρόνου (το Apps Script ρωτά το GitHub και συχνά θέλει >8″), δεύτερη προσπάθεια
    # στο παρασκήνιο αφού ανοίξει η εφαρμογή, και «classinspection:update» για ενημέρωση από μέσα από την εφαρμογή.
    $script:UpdErr = ''; $script:UpdNewer = $false
    function Invoke-Update([int]$ms) {
        $script:UpdErr = ''
        if (-not $cfg.url) { $script:UpdErr = 'Δεν έχει ρυθμιστεί cloud'; return $false }
        try {
            $u = Invoke-CiApi $cfg.url $cfg.key 'update' @{ platform = 'web' } $ms
            $rv = [string](Get-J $u 'version')
            Write-Log ('Cloud: τελευταία έκδοση ' + $rv + ' · τοπική ' + $script:CurVer)
            if (-not ($rv -and (Compare-Ver $rv $script:CurVer) -gt 0)) { return $false }
            $script:UpdNewer = $true
            if (-not (Get-J $u 'hasAsset')) { $script:UpdErr = 'Η έκδοση ' + $rv + ' δεν έχει αρχείο HTML στο Release'; Write-Log $script:UpdErr; return $false }
            Write-Log ('Νέα έκδοση ' + $rv + ': λήψη')
            Show-Splash ('Λήψη νέας έκδοσης ' + $rv + '…')
            $d = Invoke-CiApi $cfg.url $cfg.key 'download' @{ platform = 'web'; version = $rv } ([Math]::Max(120000, $ms))
            $bytes = [Convert]::FromBase64String([string](Get-J $d 'b64'))
            $name = [string](Get-J $d 'name')
            if ($name -notmatch '^ClassInspection_v[\d.]+\.html$') { throw ('Απρόσμενο αρχείο: ' + $name) }
            $dest = Join-Path $AppDir $name
            $tmp = $dest + '.part'
            [IO.File]::WriteAllBytes($tmp, $bytes)
            $nv = Get-HtmlVersion $tmp
            if (-not $nv) { Remove-Item -LiteralPath $tmp -Force; throw 'Το αρχείο που κατέβηκε δεν είναι έκδοση Class Inspection' }
            Move-Item -LiteralPath $tmp -Destination $dest -Force
            $script:Src = $dest; $script:CurVer = $nv
            Write-Log ('Ενημερώθηκε σε ' + $nv)
            Show-Splash ('Ενημερώθηκε σε v' + $nv)
            # κράτα μόνο τις 3 πιο πρόσφατες κατεβασμένες
            Get-ChildItem -LiteralPath $AppDir -Filter 'ClassInspection_v*.html' | Sort-Object { ConvertTo-Ver (Get-HtmlVersion $_.FullName) } -Descending | Select-Object -Skip 3 | Remove-Item -Force -ErrorAction SilentlyContinue
            return $true
        } catch {
            $script:UpdErr = $_.Exception.Message
            Write-Log ('Έλεγχος ενημέρωσης (' + $ms + ' ms): ' + $script:UpdErr)
            if ($script:UpdErr -match 'κλειδί') {
                Close-Splash
                $r = Show-Setup $cfg ('⚠ Το cloud απάντησε: ' + $script:UpdErr)
                if ($r) { $cfg.url = $r.url; $cfg.key = $r.key; $cfg.asked = $true; $cfg.at = (Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss'); Save-Config $cfg }
            }
            return $false
        }
    }
    $script:Src = $src
    $updOnly = ($ArgsText -match 'classinspection:(//)?update')
    if ($updOnly) {
        Show-Splash 'Έλεγχος για νέα έκδοση…'
        $ok = Invoke-Update 120000
        if (-not $ok -and $script:UpdErr -and $script:UpdErr -notmatch 'κλειδί') { Start-Sleep -Seconds 2; $ok = Invoke-Update 120000 }
        $src = $script:Src
        Write-Index $src   # πάντα: διορθώνει και index.html που έμεινε πίσω
        Close-Splash
        if ($ok) { Show-Msg ("Ενημερώθηκε σε v" + $script:CurVer + ".`r`nΣτο παράθυρο του Class Inspection πάτα «Επαναφόρτωση» (ή F5).") }
        elseif ($script:UpdErr) { Show-Msg ("Η ενημέρωση δεν έγινε:`r`n" + $script:UpdErr + "`r`n`r`nΛεπτομέρειες: " + $LogPath) 'Warning' }
        else { Show-Msg ("Έχεις ήδη την τελευταία έκδοση (v" + $script:CurVer + ").`r`nΑν το παράθυρο δείχνει παλιότερη, πάτα «Επαναφόρτωση» (ή F5).") }
        exit 0
    }
    $retry = $false
    if ($cfg.url) {
        Show-Splash 'Έλεγχος για νέα έκδοση…'
        $ok = Invoke-Update 25000
        if (-not $ok -and $script:UpdErr -and $script:UpdErr -notmatch 'κλειδί|Δεν έχει ρυθμιστεί') { $retry = $true }
    }
    $src = $script:Src

    if (-not $src) { Close-Splash; Show-Msg "Δεν βρέθηκε η εφαρμογή στον υπολογιστή.`r`nΣύνδεσε τον υπολογιστή στο internet και άνοιξε ξανά το Class Inspection." 'Error'; exit 1 }

    Write-Index $src

    $uri = (New-Object Uri($Index)).AbsoluteUri
    $br = Find-Browser
    Close-Splash
    if ($NoUi) { Write-Log ('OPEN: ' + $uri) }
    elseif ($br) {
        $a = '--app="' + $uri + '" --user-data-dir="' + $ProfileDir + '" --no-first-run --no-default-browser-check --disable-sync --window-size=1280,860'
        Write-Log ('Άνοιγμα με ' + $br)
        Start-Process -FilePath $br -ArgumentList $a
    } else {
        Write-Log 'Δεν βρέθηκε Edge/Chrome: άνοιγμα με τον προεπιλεγμένο browser'
        Start-Process -FilePath $Index
    }
    # δεύτερη προσπάθεια στο παρασκήνιο, με την εφαρμογή ήδη ανοιχτή
    if ($retry) {
        Write-Log 'Ενημέρωση: δεύτερη προσπάθεια στο παρασκήνιο'
        Start-Sleep -Seconds 3
        if (Invoke-Update 120000) {
            Write-Index $script:Src; Close-Splash
            Show-Msg ("Κατέβηκε η νέα έκδοση v" + $script:CurVer + ".`r`nΣτο παράθυρο του Class Inspection πάτα «Επαναφόρτωση» (ή F5).")
        } else { Close-Splash }
    }
} catch {
    Close-Splash
    Write-Log ('ΣΦΑΛΜΑ: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber)
    Show-Msg ("Σφάλμα κατά την εκκίνηση:`r`n" + $_.Exception.Message + "`r`n`r`nΛεπτομέρειες: " + $LogPath) 'Error'
}
