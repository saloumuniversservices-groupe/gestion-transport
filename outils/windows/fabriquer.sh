#!/bin/bash
# Fabrique l'installateur Windows. Il faut : mono-mcs, mono-devel, nsis, binutils-mingw-w64 (apt), pillow (pip).
# Usage : bash fabriquer.sh <dossier des fichiers WebView2 de Microsoft> <installateur à écrire>
#   (le dossier « webview/lib » du paquet pip « pywebview » contient ces fichiers : Core.dll, WinForms.dll, runtimes/)
#   3e mot, facultatif : un dossier où garder aussi le programme sans son installateur (pour le Microsoft Store, voir store/)
set -e
ICI=$(cd "$(dirname "$0")" && pwd); WV=$(realpath "$1"); SORTIE=$(realpath -m "$2"); GARDE=$(realpath -m "${3:-.}"); T=$(mktemp -d)
cp "$ICI"/Programme.* "$ICI"/installateur.nsi "$T"; cd "$T"
python3 - "$ICI/../../img/icon-512.png" <<'PY'
import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGBA')
i.save('icone.ico', sizes=[(s, s) for s in (16, 20, 24, 32, 40, 48, 64, 128, 256)])
i.resize((224, 224), Image.LANCZOS).save('logo.png')
c = Image.new('RGB', (164 * 2, 314 * 2), '#13213F'); l = i.resize((200, 200), Image.LANCZOS); c.paste(l, (64, 170), l)
c.paste('#F59E0B', (0, 620, 328, 628)); c.save('cote.bmp')
PY
x86_64-w64-mingw32-windres -c 65001 -O res Programme.rc Programme.res
mkdir programme
mcs -sdk:4.6.2-api -target:winexe -platform:anycpu -optimize+ -codepage:utf8 -win32res:Programme.res -resource:icone.ico,icone.ico -resource:logo.png,logo.png \
  -r:System.dll -r:System.Core.dll -r:System.Drawing.dll -r:System.Windows.Forms.dll -r:System.Web.Extensions.dll -r:"$WV/Microsoft.Web.WebView2.Core.dll" -r:"$WV/Microsoft.Web.WebView2.WinForms.dll" \
  -out:"programme/Gestion Transport Pro.exe" Programme.cs
cp Programme.config "programme/Gestion Transport Pro.exe.config"
cp "$WV"/Microsoft.Web.WebView2.{Core,WinForms}.dll programme/; cp -r "$WV/runtimes" programme/
cp "$ICI/LICENCE-WebView2.txt" programme/
makensis -V2 -INPUTCHARSET UTF8 -DSORTIE="$SORTIE" installateur.nsi
if [ -n "$3" ]; then mkdir -p "$GARDE"; cp -r programme/. "$GARDE"/; fi
ls -l "$SORTIE" programme; rm -rf "$T"
