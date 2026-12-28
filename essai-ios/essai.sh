#!/bin/bash
cd "$(dirname "$0")"; mkdir -p /tmp/gtp-ios /tmp/cle
sw_vers | tr '\n' ' '; xcodebuild -version | tr '\n' ' '; echo
# Un certificat pour cet essai seulement (la position demande https)
cat > /tmp/cle/ca.cnf <<'FIN'
[req]
prompt=no
distinguished_name=dn
x509_extensions=ext
[dn]
CN=Essai GTP
[ext]
basicConstraints=critical,CA:TRUE
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
FIN
printf "subjectAltName=DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\nauthorityKeyIdentifier=keyid\n" > /tmp/cle/s.ext
( cd /tmp/cle; openssl req -x509 -newkey rsa:2048 -nodes -sha256 -keyout ca.key -out ca.pem -days 60 -config ca.cnf
  openssl req -newkey rsa:2048 -nodes -keyout s.key -out s.csr -subj "/CN=localhost"; openssl x509 -req -sha256 -in s.csr -CA ca.pem -CAkey ca.key -CAcreateserial -out s1.pem -days 30 -extfile s.ext; cat s1.pem ca.pem > s.pem ) >/tmp/cle/journal.txt 2>&1; tail -3 /tmp/cle/journal.txt; openssl verify -CAfile /tmp/cle/ca.pem /tmp/cle/s1.pem
node serveur.js /tmp/cle > /tmp/journal.txt 2>&1 & sleep 1
brew install xcodegen >/dev/null 2>&1; xcodegen generate --quiet
U=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']; r=sorted((k for k in d if 'iOS' in k and any('iPhone' in x['name'] for x in d[k])), key=lambda k:[int(n) for n in k.split('iOS-')[1].split('-')])
k=r[-1]; l=[x for x in d[k] if 'iPhone' in x['name']]; p=[x for x in l if x['name'] in ('iPhone 17','iPhone 18','iPhone 16')] or l; print(p[0]['udid'],k.split('.')[-1],p[0]['name'])")
echo "APPAREIL $U"; U=${U%% *}
xcrun simctl boot $U; xcrun simctl bootstatus $U >/dev/null
xcrun simctl spawn $U defaults write "Apple Global Domain" AppleLanguages -array fr-FR; xcrun simctl spawn $U defaults write "Apple Global Domain" AppleLocale -string fr_SN
xcrun simctl shutdown $U; xcrun simctl boot $U; xcrun simctl bootstatus $U >/dev/null
for k in 1 2 3 4 5; do xcrun simctl keychain $U add-root-cert /tmp/cle/ca.pem && echo "CERTIFICAT mis ($k)" && break; echo "CERTIFICAT refusé ($k)"; sleep 10; done
openssl version
xcrun simctl status_bar $U override --time "09:41" --batteryState charged --batteryLevel 100
# Le camion roule de Dakar vers Mbour, à 20 mètres par seconde
xcrun simctl location $U start --speed=20 --interval=2 14.6928,-17.4467 14.7391,-17.2600 14.7167,-17.0900 14.4200,-16.9600
xcodebuild build-for-testing -project Essai.xcodeproj -scheme Test -destination "id=$U" -derivedDataPath /tmp/dd -quiet 2>&1 | grep -v warning | tail -20
for k in 1 2 3; do xcrun simctl openurl $U "https://localhost:8443/" && break; sleep 15; done; sleep 20
echo "$U" > /tmp/appareil
passe() { xcodebuild test-without-building -project Essai.xcodeproj -scheme Test -destination "id=$U" -derivedDataPath /tmp/dd -only-testing:Test/Essai/$1 2>&1 | grep -E "^(ETAPE|TOUCHE|PAS TROUVE|APP|ECRAN|DIT)|error:|Test Case|failed" | cut -c1-300; }
route() { xcrun simctl location $U start --speed=20 --interval=2 14.6928,-17.4467 14.7391,-17.2600 14.7167,-17.0900 14.4200,-16.9600; }
# la position disparaît 20 secondes après le départ, puis revient 25 secondes plus tard
( for i in $(seq 1 400); do grep -q '"seul":true.*"suivi":"v1"' /tmp/journal.txt && break; sleep 2; done; sleep 30; date -u "+POSITION coupée %H:%M:%S"; xcrun simctl location $U clear; sleep 25; route; date -u "+POSITION revenue %H:%M:%S" ) > /tmp/coupure.txt 2>&1 &
passe testChauffeur
cat /tmp/coupure.txt
xcrun simctl terminate $U com.apple.webapp 2>/dev/null; xcrun simctl openurl $U "https://localhost:8444/"; sleep 14
passe testPdg
echo "=== JOURNAL"; cut -c1-1000 /tmp/journal.txt | tail -150
for f in /tmp/gtp-ios/*.png; do n=$(basename $f .png); sips -Z 1100 -s format jpeg -s formatOptions 60 $f --out /tmp/gtp-ios/$n.jpg >/dev/null; echo "VUE $n DEBUT"; base64 -i /tmp/gtp-ios/$n.jpg | fold -w 4000 | sed 's/^/V|/'; echo; echo "VUE $n FIN"; done
for f in /tmp/gtp-ios/*.txt; do echo "ARBRE $(basename $f)"; grep -oE "(Button|Cell|StaticText|Icon|TextField|MenuItem|NavigationBar|Application|WebView|Alert|RadioButton|Switch|Image)[^{]*\{\{[^}]*\}, \{[^}]*\}\}.*(label|identifier): '[^']*'.*" $f | cut -c1-190 | head -70 | sed 's/^/A|/'; done
exit 0
