; Installateur de Gestion Transport Pro pour Windows : pour la personne seulement, sans mot de passe d'administrateur.
Unicode true
!include "MUI2.nsh"
!define NOM "Gestion Transport Pro"
!define DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\GestionTransportPro"
Name "${NOM}"
OutFile "${SORTIE}"
InstallDir "$LOCALAPPDATA\Programs\${NOM}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ManifestDPIAware true
ManifestSupportedOS all
BrandingText "Saloum Univers Services Groupe"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "${NOM}"
VIAddVersionKey "CompanyName" "Saloum Univers Services Groupe"
VIAddVersionKey "FileDescription" "Installation de ${NOM}"
VIAddVersionKey "FileVersion" "1.0"
VIAddVersionKey "ProductVersion" "1.0"
VIAddVersionKey "LegalCopyright" "Saloum Univers Services Groupe"
!define MUI_ICON "icone.ico"
!define MUI_UNICON "icone.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "cote.bmp"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${NOM}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "$(OUVRIR)"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Portuguese"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Arabic"
LangString OUVRIR ${LANG_FRENCH} "Ouvrir ${NOM}"
LangString OUVRIR ${LANG_ENGLISH} "Open ${NOM}"
LangString OUVRIR ${LANG_SPANISH} "Abrir ${NOM}"
LangString OUVRIR ${LANG_PORTUGUESE} "Abrir ${NOM}"
LangString OUVRIR ${LANG_PORTUGUESEBR} "Abrir ${NOM}"
LangString OUVRIR ${LANG_ARABIC} "افتح ${NOM}"

!macro FERMER
  ; Le programme ouvert est fermé d'abord (sinon ses fichiers ne se remplacent pas)
  FindWindow $0 "" "${NOM}"
  StrCmp $0 0 +3
    SendMessage $0 16 0 0 /TIMEOUT=3000
    Sleep 2000
!macroend

Section
  !insertmacro FERMER
  SetOutPath "$INSTDIR"
  File /r "programme\*.*"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  CreateShortcut "$DESKTOP\${NOM}.lnk" "$INSTDIR\${NOM}.exe"
  CreateShortcut "$SMPROGRAMS\${NOM}.lnk" "$INSTDIR\${NOM}.exe"
  WriteRegStr HKCU "${DESINST}" "DisplayName" "${NOM}"
  WriteRegStr HKCU "${DESINST}" "DisplayVersion" "1.0"
  WriteRegStr HKCU "${DESINST}" "Publisher" "Saloum Univers Services Groupe"
  WriteRegStr HKCU "${DESINST}" "DisplayIcon" "$INSTDIR\${NOM}.exe"
  WriteRegStr HKCU "${DESINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${DESINST}" "URLInfoAbout" "https://saloumuniversservices-groupe.com/transport"
  WriteRegStr HKCU "${DESINST}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegStr HKCU "${DESINST}" "QuietUninstallString" '"$INSTDIR\Desinstaller.exe" /S'
  WriteRegDWORD HKCU "${DESINST}" "EstimatedSize" 2000
  WriteRegDWORD HKCU "${DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${DESINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  !insertmacro FERMER
  Delete "$DESKTOP\${NOM}.lnk"
  Delete "$SMPROGRAMS\${NOM}.lnk"
  RMDir /r "$INSTDIR\runtimes"
  Delete "$INSTDIR\${NOM}.exe"
  Delete "$INSTDIR\${NOM}.exe.config"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\LICENCE-WebView2.txt"
  Delete "$INSTDIR\Desinstaller.exe"
  RMDir "$INSTDIR"
  ; La connexion gardée sur cet ordinateur part aussi ; les données de l'entreprise sont en ligne
  RMDir /r "$LOCALAPPDATA\${NOM}"
  DeleteRegKey HKCU "${DESINST}"
  DeleteRegKey HKCU "Software\${NOM}"
SectionEnd
