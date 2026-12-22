// Optional Windows gestures: Ctrl + middle click, or Ctrl + drag in Explorer. Never intercept input.
#include <windows.h>
#include <stdlib.h>
static int in_explorer(void) {
  char c[64]={0};
  GetClassNameA(GetForegroundWindow(),c,sizeof c);
  return !lstrcmpA(c,"CabinetWClass")||!lstrcmpA(c,"Progman")||!lstrcmpA(c,"WorkerW");
}
int main(void) {
  POINT start={0,0}, now;
  int held=0, sent=0;
  HANDLE out=GetStdHandle(STD_OUTPUT_HANDLE);
  int previous=0;
  for(;;) {
    int down = !!(GetAsyncKeyState(VK_MBUTTON) & 0x8000);
    if (down && !previous && (GetAsyncKeyState(VK_CONTROL) & 0x8000)) {
      DWORD n;
      if (!WriteFile(out,"O",1,&n,NULL)) return 0;
    }
    previous=down;
    int button=GetSystemMetrics(SM_SWAPBUTTON)?VK_RBUTTON:VK_LBUTTON;
    if (!(GetAsyncKeyState(button) & 0x8000)) held=sent=0;
    else if (!held) { held=1; GetCursorPos(&start); }
    else if (!sent && (GetAsyncKeyState(VK_CONTROL) & 0x8000) && GetCursorPos(&now) &&
             (abs(now.x-start.x)>24 || abs(now.y-start.y)>24) && in_explorer()) {
      DWORD n;
      if (!WriteFile(out,"O",1,&n,NULL)) return 0;
      sent=1;
    }
    Sleep(20);
  }
}
