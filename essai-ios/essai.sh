#!/bin/bash
cd "$(dirname "$0")"; mkdir -p /tmp/gtp-ios
sw_vers | tr '\n' ' '; xcodebuild -version | tr '\n' ' '; echo; xcrun simctl list runtimes | tail -5; xcrun simctl list devices available | grep iPhone | tail -14
node serveur.js 8123 & sleep 1
brew install xcodegen >/dev/null 2>&1; xcodegen generate --quiet
U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']; r=sorted((k for k in d if 'iOS' in k and any('iPhone' in x['name'] for x in d[k])), key=lambda k:[int(n) for n in k.split('iOS-')[1].split('-')])
k=r[-1]; l=[x for x in d[k] if 'iPhone' in x['name']]; p=[x for x in l if x['name'] in ('iPhone 17','iPhone 18','iPhone 16')] or l; print(p[0]['udid'],k.split('.')[-1],p[0]['name'])")
echo "APPAREIL $U"; U=${U%% *}
xcrun simctl boot $U; xcrun simctl bootstatus $U >/dev/null
xcrun simctl spawn $U defaults write "Apple Global Domain" AppleLanguages -array fr-FR; xcrun simctl spawn $U defaults write "Apple Global Domain" AppleLocale -string fr_SN
xcrun simctl shutdown $U; xcrun simctl boot $U; xcrun simctl bootstatus $U >/dev/null
xcrun simctl status_bar $U override --time "09:41" --batteryState charged --batteryLevel 100
xcodebuild build-for-testing -project Essai.xcodeproj -scheme Test -destination "id=$U" -derivedDataPath /tmp/dd -quiet 2>&1 | grep -v warning | tail -20
xcrun simctl openurl $U "http://localhost:8123/"; sleep 12
xcodebuild test-without-building -project Essai.xcodeproj -scheme Test -destination "id=$U" -derivedDataPath /tmp/dd 2>&1 | grep -E "^(ETAPE|TOUCHE|PAS TROUVE|APP|ECRAN)|error:|Test Case|failed" | cut -c1-300
for f in /tmp/gtp-ios/*.png; do n=$(basename $f .png); sips -Z 1100 -s format jpeg -s formatOptions 62 $f --out /tmp/gtp-ios/$n.jpg >/dev/null; echo "VUE $n DEBUT"; base64 -i /tmp/gtp-ios/$n.jpg | fold -w 4000 | sed 's/^/V|/'; echo; echo "VUE $n FIN"; done
for f in /tmp/gtp-ios/*.txt; do echo "ARBRE $(basename $f)"; grep -oE "(Button|Cell|StaticText|Icon|TextField|MenuItem|NavigationBar|Application|WebView)[^{]*\{\{[^}]*\}, \{[^}]*\}\}.*(label|identifier): '[^']*'.*" $f | cut -c1-200 | head -60 | sed 's/^/A|/'; done
exit 0
