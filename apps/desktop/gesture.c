// Optional Windows gesture. Sample only these two buttons. Never intercept input.
#include <windows.h>
int main(void) {
  HANDLE out=GetStdHandle(STD_OUTPUT_HANDLE);
  int previous=0;
  for(;;) {
    int down = !!(GetAsyncKeyState(VK_MBUTTON) & 0x8000);
    if (down && !previous && (GetAsyncKeyState(VK_CONTROL) & 0x8000)) {
      DWORD n;
      if (!WriteFile(out,"O",1,&n,NULL)) return 0;
    }
    previous=down;
    Sleep(20);
  }
}
