Unicode true
!include "MUI2.nsh"
Name "Siya"
OutFile "../release/Siya-Windows-x64-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Siya"
Icon "../apps/native/icons/icon.ico"
UninstallIcon "../apps/native/icons/icon.ico"
SetCompressor /SOLID lzma
SetCompressorDictSize 16
!define MUI_ICON "../apps/native/icons/icon.ico"
!define MUI_UNICON "../apps/native/icons/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Siya.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\Siya"
Section
 SetOutPath "$INSTDIR"
 File /r "../release/Siya-win32-x64/*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Siya.lnk" "$INSTDIR\Siya.exe"
 CreateShortcut "$DESKTOP\Siya.lnk" "$INSTDIR\Siya.exe"
 WriteRegStr HKCU "${REG}" "DisplayName" "Siya"
 WriteRegStr HKCU "${REG}" "DisplayVersion" "0.2.0"
 WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\Siya.exe"
 WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\Siya.lnk"
 Delete "$DESKTOP\Siya.lnk"
 !include "../build/uninstall.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "${REG}"
SectionEnd
