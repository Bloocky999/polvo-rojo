; Instalador de Avanzada: un clic, sin permisos de administrador, en la carpeta del usuario.
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
!include LogicLib.nsh
!include FileFunc.nsh
Name "Avanzada"
OutFile "Avanzada-instalador.exe"
Icon icono.ico
UninstallIcon icono.ico
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Avanzada"
AutoCloseWindow true
ShowInstDetails nevershow
LoadLanguageFile "${NSISDIR}\Contrib\Language files\Spanish.nlf"
BrandingText " "
Caption "Instalando Avanzada"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
VIProductVersion "1.0.0.${PROGRAMA}"
VIAddVersionKey "ProductName" "Avanzada"
VIAddVersionKey "FileDescription" "Instalador de Avanzada"
VIAddVersionKey "FileVersion" "${PROGRAMA}"
VIAddVersionKey "LegalCopyright" "Avanzada"
!define QUITAR "Software\Microsoft\Windows\CurrentVersion\Uninstall\Avanzada"
!define WV "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"

Section
  SetOutPath "$INSTDIR"
  ; con el juego abierto no se puede pisar el programa, pero sí apartarlo
  Delete "$INSTDIR\Avanzada.viejo"
  Rename "$INSTDIR\Avanzada.exe" "$INSTDIR\Avanzada.viejo"
  File "sale\Avanzada.exe"
  RMDir /r "$INSTDIR\juego"
  File /r "sale\juego"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$SMPROGRAMS\Avanzada.lnk" "$INSTDIR\Avanzada.exe"
  CreateShortCut "$DESKTOP\Avanzada.lnk" "$INSTDIR\Avanzada.exe"
  WriteRegStr HKCU "${QUITAR}" "DisplayName" "Avanzada"
  WriteRegStr HKCU "${QUITAR}" "DisplayIcon" "$INSTDIR\Avanzada.exe"
  WriteRegStr HKCU "${QUITAR}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${QUITAR}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${QUITAR}" "NoModify" 1
  WriteRegDWORD HKCU "${QUITAR}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${QUITAR}" "EstimatedSize" $0
  ; WebView2 viene con Windows 11 y con casi todos los Windows 10: solo si falta se pone, con el instalador de Microsoft
  SetRegView 64
  ReadRegStr $0 HKLM "SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\${WV}" "pv"
  ${If} $0 == ""
    ReadRegStr $0 HKCU "Software\Microsoft\EdgeUpdate\Clients\${WV}" "pv"
  ${EndIf}
  ${If} $0 == ""
  ${OrIf} $0 == "0.0.0.0"
    DetailPrint "Instalando WebView2, de Microsoft"
    SetOutPath "$PLUGINSDIR"
    File "sale\MicrosoftEdgeWebview2Setup.exe"
    ExecWait '"$PLUGINSDIR\MicrosoftEdgeWebview2Setup.exe" /silent /install'
    SetOutPath "$INSTDIR"
  ${EndIf}
SectionEnd

Function .onInit
  InitPluginsDir
FunctionEnd
Function .onInstSuccess
  ${IfNot} ${Silent}
    SetOutPath "$INSTDIR"
    Exec '"$INSTDIR\Avanzada.exe"'
  ${EndIf}
FunctionEnd

Section Uninstall
  Delete "$SMPROGRAMS\Avanzada.lnk"
  Delete "$DESKTOP\Avanzada.lnk"
  Delete "$INSTDIR\Avanzada.exe"
  Delete "$INSTDIR\Avanzada.viejo"
  Delete "$INSTDIR\Avanzada.nuevo"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir /r "$INSTDIR\juego"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${QUITAR}"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "¿Borrar también tus partidas guardadas y los ajustes?" /SD IDNO IDNO conserva
    RMDir /r "$LOCALAPPDATA\Avanzada"
  conserva:
SectionEnd
