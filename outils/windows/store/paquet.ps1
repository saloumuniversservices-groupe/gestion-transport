# Fabrique le paquet du Microsoft Store, sous Windows avec le SDK (makepri, makeappx).
# Microsoft le signe lui-même, gratuitement : il part au Store sans signature.
# Usage : powershell -File paquet.ps1 -Programme <dossier> -Images <dossier> -Sortie <fichier.msixbundle> -Identite … -Editeur "CN=…" -NomEditeur … [-Version 1.0.0.0]
param([string]$Programme, [string]$Images, [string]$Sortie, [string]$Identite, [string]$Editeur, [string]$NomEditeur, [string]$Version = '1.0.0.0')
$ErrorActionPreference = 'Stop'
$sdk = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64\makeappx.exe' | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1 -ExpandProperty DirectoryName
if (-not $sdk) { throw 'Le SDK de Windows (makeappx) est introuvable' }
$ici = Split-Path -Parent $MyInvocation.MyCommand.Path; $t = Join-Path ([IO.Path]::GetTempPath()) ('gtp-' + [guid]::NewGuid().ToString('N')); $paquets = Join-Path $t 'paquets'; New-Item -ItemType Directory $paquets | Out-Null
function Txt($s) { [Security.SecurityElement]::Escape($s) }
function Faire($prog) { & $prog @args | Out-Host; if ($LASTEXITCODE -ne 0) { throw "$prog : code $LASTEXITCODE" } }
foreach ($archi in 'x64', 'x86') {
  # Un paquet par genre d'ordinateur, avec seulement ses propres fichiers
  $d = Join-Path $t $archi; Copy-Item $Programme $d -Recurse; Copy-Item $Images (Join-Path $d 'Images') -Recurse
  Get-ChildItem (Join-Path $d 'runtimes') -Directory | Where-Object Name -ne "win-$archi" | Remove-Item -Recurse -Force
  $m = [IO.File]::ReadAllText((Join-Path $ici 'AppxManifest.xml')).Replace('@IDENTITE@', (Txt $Identite)).Replace('@EDITEUR@', (Txt $Editeur)).Replace('@NOM_EDITEUR@', (Txt $NomEditeur)).Replace('@VERSION@', $Version).Replace('@ARCHI@', $archi)
  [IO.File]::WriteAllText((Join-Path $d 'AppxManifest.xml'), $m, (New-Object Text.UTF8Encoding $false))
  $cf = Join-Path $t "$archi.xml"
  Faire "$sdk\makepri.exe" createconfig /cf $cf /dq fr-FR /pv 10.0.0 /o
  # Toutes les tailles d'images dans un seul fichier (sinon il faudrait un paquet de plus par taille)
  $x = [xml](Get-Content $cf); $x.resources.SelectNodes('packaging') | ForEach-Object { $x.resources.RemoveChild($_) | Out-Null }; $x.Save($cf)
  Faire "$sdk\makepri.exe" new /pr $d /cf $cf /mn (Join-Path $d 'AppxManifest.xml') /of (Join-Path $d 'resources.pri') /o
  Faire "$sdk\makeappx.exe" pack /d $d /p (Join-Path $paquets "GestionTransportPro_$archi.msix") /o
}
Faire "$sdk\makeappx.exe" bundle /d $paquets /p $Sortie /bv $Version /o
Remove-Item $t -Recurse -Force
Get-Item $Sortie | ForEach-Object { Write-Host "PAQUET $($_.Name) $($_.Length)" }
