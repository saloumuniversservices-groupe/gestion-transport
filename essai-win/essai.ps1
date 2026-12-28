$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Vue($n) {
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $m = New-Object System.IO.MemoryStream
  $c = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | ? MimeType -eq 'image/jpeg'; $p = New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 60L
  $i.Save($m, $c, $p); $s = [Convert]::ToBase64String($m.ToArray()); Write-Host "VUE $n DEBUT"; for ($k = 0; $k -lt $s.Length; $k += 4000) { Write-Host ("V|" + $s.Substring($k, [Math]::Min(4000, $s.Length - $k))) }; Write-Host "VUE $n FIN"
}
$nom = 'Gestion Transport Pro'; $dir = "$env:LOCALAPPDATA\Programs\$nom"
Write-Host "WebView2 :" (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv
# 1. L'installateur, comme une personne : la fenêtre de fin
$p = Start-Process "$PWD\essai-win\gestion-transport-pro-windows.exe" -PassThru; Start-Sleep 7; Vue 'installateur'
Get-Process | ? { $_.MainWindowTitle } | % { Write-Host "FENETRE" $_.ProcessName "|" $_.MainWindowTitle }
Stop-Process -Id $p.Id -Force
Get-ChildItem $dir -Recurse -File | % { Write-Host "FICHIER" $_.FullName.Substring($dir.Length) $_.Length }
Write-Host "BUREAU" (Test-Path "$([Environment]::GetFolderPath('Desktop'))\$nom.lnk") "MENU" (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\$nom.lnk") "DESINST" (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\GestionTransportPro').DisplayName
# 2. Le vrai logiciel en ligne : la page de connexion
$p = Start-Process "$dir\$nom.exe" -PassThru; Start-Sleep 15; Vue 'vrai-logiciel'
# une 2e ouverture ne fait pas une 2e fenêtre
Start-Process "$dir\$nom.exe"; Start-Sleep 3; Write-Host "OUVERTS" @(Get-Process $nom -ErrorAction SilentlyContinue).Count
$q = Get-Process $nom -ErrorAction SilentlyContinue; if ($q) { $q.CloseMainWindow() | Out-Null; Start-Sleep 4 }; Write-Host "FERME" (@(Get-Process $nom -ErrorAction SilentlyContinue).Count -eq 0)
Write-Host "GARDE" (Get-ItemProperty "HKCU:\Software\$nom" | Out-String)
# 3. La fausse entreprise, sur cette machine
Remove-Item "$env:TEMP\gtp-essai.log" -ErrorAction SilentlyContinue
$srv = Start-Process node -ArgumentList 'essai-win/serveur.js' -PassThru -NoNewWindow; Start-Sleep 2
$p = Start-Process "$dir\$nom.exe" -ArgumentList '--essai=http://localhost:8123/' -PassThru; Start-Sleep 12; Vue 'accueil'
node essai-win/pas2.js plein; Start-Sleep 1; Vue 'plein-ecran'
node essai-win/pas2.js normal; Start-Sleep 1; Vue 'normal'
node essai-win/pas2.js facture; Vue 'telechargement'
node essai-win/pas2.js appel
$d = 'C:\Program Files\Windows Defender\MpCmdRun.exe'; if (Test-Path $d) { & $d -Scan -ScanType 3 -File "$PWD\essai-win\gestion-transport-pro-windows.exe" -DisableRemediation | % { Write-Host "DEFENDER" $_ }; & $d -Scan -ScanType 3 -File $dir -DisableRemediation | % { Write-Host "DEFENDER2" $_ } }
# 4. Sans Internet : le logiciel gardé s'ouvre quand même, puis la page « Pas de connexion » la toute première fois
$q = Get-Process $nom; $q.CloseMainWindow() | Out-Null; Start-Sleep 4; Stop-Process -Id $srv.Id -Force; Start-Sleep 1
$p = Start-Process "$dir\$nom.exe" -ArgumentList '--essai=http://localhost:8199/' -PassThru; Start-Sleep 9; Vue 'sans-internet'
$srv = Start-Process node -ArgumentList 'essai-win/serveur.js', '8199' -PassThru -NoNewWindow; Start-Sleep 16; Vue 'internet-revenu'
Write-Host "--- JOURNAL"; Get-Content "$env:TEMP\gtp-essai.log" -Encoding UTF8 | % { Write-Host $_ }
Get-ChildItem "$env:USERPROFILE\Downloads" | % { Write-Host "TELECHARGE" $_.Name $_.Length }
# 5. Désinstaller
$q = Get-Process $nom -ErrorAction SilentlyContinue; if ($q) { $q.CloseMainWindow() | Out-Null; Start-Sleep 4 }
Start-Process "$dir\Desinstaller.exe" -ArgumentList '/S' -Wait; Start-Sleep 4
Write-Host "RESTE" (Test-Path $dir) (Test-Path "$env:LOCALAPPDATA\$nom") (Test-Path "$([Environment]::GetFolderPath('Desktop'))\$nom.lnk")
Stop-Process -Id $srv.Id -Force
exit 0
