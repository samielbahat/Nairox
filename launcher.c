// Nairox 2.2 • AGPL-3.0 • 2026-12-31
// zig cc launcher.c brand.res -target x86_64-windows-gnu -O2 -Wl,--subsystem,windows -o Nairox.exe
#define UNICODE
#include <windows.h>
#include <wchar.h>
int WINAPI WinMain(HINSTANCE a, HINSTANCE b, LPSTR c, int d){
 static wchar_t dir[32768],path[32768],cmd[32768];
 DWORD len=GetModuleFileNameW(NULL,dir,32768);
 if(!len||len>16000||!wcsrchr(dir,L'\\')) return 1;
 *wcsrchr(dir,L'\\')=0;
 swprintf(path,32768,L"%ls\\runtime\\pythonw.exe",dir);
 swprintf(cmd,32768,L"\"%ls\" -B \"%ls\\run.py\" --desktop",path,dir);
 STARTUPINFOW si={0}; si.cb=sizeof(si);
 PROCESS_INFORMATION pi={0};
 if(!CreateProcessW(path,cmd,NULL,NULL,FALSE,0,NULL,dir,&si,&pi)){
   MessageBoxW(NULL,L"Cannot find the bundled Python runtime. Reinstall Nairox or extract the entire portable folder.",L"Nairox",MB_ICONERROR); return 1;
 }
 CloseHandle(pi.hThread);
 WaitForSingleObject(pi.hProcess,INFINITE);
 DWORD status=0;GetExitCodeProcess(pi.hProcess,&status);CloseHandle(pi.hProcess);
 if(status)MessageBoxW(NULL,L"Cannot start Nairox. Open Start.cmd for diagnostic details.",L"Nairox",MB_ICONWARNING);
 return (int)status;
}
