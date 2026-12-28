$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Sortir($n, $o) { $s = [Convert]::ToBase64String($o); Write-Host "VUE $n DEBUT"; for ($k = 0; $k -lt $s.Length; $k += 4000) { Write-Host ("V|" + $s.Substring($k, [Math]::Min(4000, $s.Length - $k))) }; Write-Host "VUE $n FIN" }
function Vue($n) {
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $m = New-Object System.IO.MemoryStream
  $c = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | ? MimeType -eq 'image/jpeg'; $p = New-Object System.Drawing.Imaging.EncoderParameters 1; $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 60L
  $i.Save($m, $c, $p); Sortir $n $m.ToArray()
}
$nom = 'Gestion Transport Pro'
Write-Host (Get-CimInstance Win32_OperatingSystem).Caption (Get-CimInstance Win32_OperatingSystem).Version
# 1. Le paquet, avec une identité d'essai
$sortie = "$PWD\essai.msixbundle"
powershell -ExecutionPolicy Bypass -File outils\windows\store\paquet.ps1 -Programme "$PWD\essai-win\programme" -Images "$PWD\essai-win\Images" -Sortie $sortie -Identite 'SaloumUnivers.GestionTransportPro' -Editeur 'CN=Essai Saloum Univers' -NomEditeur 'Saloum Univers Services Groupe'
# 2. Signé avec un certificat d'essai, puis installé comme le fait le Store
$cert = New-SelfSignedCertificate -Type Custom -Subject 'CN=Essai Saloum Univers' -KeyUsage DigitalSignature -FriendlyName essai -CertStoreLocation 'Cert:\CurrentUser\My' -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
Export-Certificate -Cert $cert -FilePath "$PWD\essai.cer" | Out-Null; Import-Certificate -FilePath "$PWD\essai.cer" -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null; Import-Certificate -FilePath "$PWD\essai.cer" -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
$sdk = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64\signtool.exe' | Select -Last 1 -ExpandProperty FullName
& $sdk sign /fd SHA256 /sha1 $cert.Thumbprint $sortie
Add-AppxPackage $sortie; $a = Get-AppxPackage *GestionTransportPro*; $a | Format-List Name, Publisher, Version, Architecture, PackageFamilyName, InstallLocation, Status | Out-String | Write-Host
Get-StartApps | ? Name -like '*Transport*' | % { Write-Host "MENU" $_.Name $_.AppID }
# 3. Le vrai logiciel en ligne : la page de connexion
Start-Process "shell:AppsFolder\$($a.PackageFamilyName)!App"; Start-Sleep 16; Vue 'connexion'
Get-Process $nom -ErrorAction SilentlyContinue | % { Write-Host "OUVERT" $_.Path }
$q = Get-Process $nom -ErrorAction SilentlyContinue; if ($q) { $q.CloseMainWindow() | Out-Null; Start-Sleep 5 }; Write-Host "FERME" (@(Get-Process $nom -ErrorAction SilentlyContinue).Count -eq 0)
Write-Host "HORS DU PAQUET" (Test-Path "$env:LOCALAPPDATA\$nom") (Test-Path "HKCU:\Software\$nom")
# 4. La fausse entreprise, dans le paquet
Remove-Item "$env:TEMP\gtp-essai.log" -ErrorAction SilentlyContinue
$srv = Start-Process node -ArgumentList 'essai-win/serveur.js' -PassThru -NoNewWindow; Start-Sleep 6; Write-Host "SERVEUR" (Get-Date -Format HH:mm:ss) (Invoke-WebRequest http://localhost:8123/ -UseBasicParsing).StatusCode
Invoke-CommandInDesktopPackage -PackageFamilyName $a.PackageFamilyName -AppId App -Command "$($a.InstallLocation)\$nom.exe" -Args '--essai=http://localhost:8123/' -PreventBreakaway; Start-Sleep 14; Vue 'accueil'
node essai-win/pas2.js facture; Vue 'facture'
Get-ChildItem "$env:USERPROFILE\Downloads" | % { Write-Host "TELECHARGE" $_.Name $_.Length }
Get-ChildItem $env:TEMP, "$env:LOCALAPPDATA\Packages\$($a.PackageFamilyName)" -Recurse -Filter gtp-essai.log -ErrorAction SilentlyContinue | % { Write-Host "JOURNAL" $_.FullName; Get-Content $_.FullName -Encoding UTF8 | % { Write-Host "  $_" } }
$q = Get-Process $nom -ErrorAction SilentlyContinue; if ($q) { $q.CloseMainWindow() | Out-Null; Start-Sleep 4 }; Get-Process $nom -ErrorAction SilentlyContinue | Stop-Process -Force
# Les images de la page du Store
$srv2 = Start-Process node -ArgumentList 'essai-win/serveur.js', '8130', 'vitrine' -PassThru -NoNewWindow; Start-Sleep 5
Invoke-CommandInDesktopPackage -PackageFamilyName $a.PackageFamilyName -AppId App -Command "$($a.InstallLocation)\$nom.exe" -Args '--essai=http://localhost:8130/' -PreventBreakaway; Start-Sleep 16
node essai-win/vues.js; Vue 'fenetre'; Get-ChildItem vue-*.png | % { Sortir $_.Name ([IO.File]::ReadAllBytes($_.FullName)) }
Get-Content "$env:TEMP\gtp-essai.log" -Encoding UTF8 | % { Write-Host "  JOURNAL $_" }
$q = Get-Process $nom -ErrorAction SilentlyContinue; if ($q) { $q.CloseMainWindow() | Out-Null; Start-Sleep 4 }; Get-Process $nom -ErrorAction SilentlyContinue | Stop-Process -Force; Stop-Process -Id $srv2.Id -Force
Remove-AppxPackage $a.PackageFullName; Start-Sleep 2; Write-Host "RESTE" @(Get-AppxPackage *GestionTransportPro*).Count
Stop-Process -Id $srv.Id -Force
exit 0
