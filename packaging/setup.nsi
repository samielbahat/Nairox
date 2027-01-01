Unicode true
!include "MUI2.nsh"
!include "x64.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Nairox"
Name "Nairox ${VERSION}"
OutFile "../dist/Nairox-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Nairox"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "Nairox"
VIAddVersionKey /LANG=1033 "FileDescription" "Nairox news reader - Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Nairox contributors. See NOTICE and LICENSE."
!define MUI_ICON "..\icon.ico"
!define MUI_UNICON "..\icon.ico"
!define MUI_WELCOMEPAGE_TITLE "Install Nairox"
!define MUI_WELCOMEPAGE_TEXT "Read cybersecurity news, follow updates and explore the news atlas.$\r$\n$\r$\nClose any running copy of Nairox before updating. Setup installs for your Windows account and adds a Start menu shortcut."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Nairox.exe"
!define MUI_FINISHPAGE_SHOWREADME "$INSTDIR\README.md"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Create a desktop shortcut"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION DesktopShortcut
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Nairox requires 64-bit Windows."
    Abort
  ${EndIf}
FunctionEnd

Function DesktopShortcut
  SetOutPath "$INSTDIR"
  CreateShortcut "$DESKTOP\Nairox.lnk" "$INSTDIR\Nairox.exe"
FunctionEnd

Section "Nairox"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "..\out\Nairox\*"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Nairox.lnk" "$INSTDIR\Nairox.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Nairox"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\Nairox.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Nairox.lnk"
  Delete "$DESKTOP\Nairox.lnk"
  DeleteRegKey HKCU "${KEY}"
  !include "..\out\uninstall.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
