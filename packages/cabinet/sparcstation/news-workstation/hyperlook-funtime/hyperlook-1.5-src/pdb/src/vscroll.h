#ifndef _vscroll_

#ifndef _vscrollbar_
#define _vscrollbar_
extern "PostScript" {VScrollBar {def} forall};
#endif

extern float VScrollX;
extern float VScrollY;
extern float VScrollH;
extern float VScrollValue;
extern float VScrollMax;
extern float VScrollPageSize;
extern float VScrollLineSize;

extern colortype ScrollColor;
extern colortype ScrollStroke;
extern colortype ScrollFill;
extern int ScrollPreview;

extern void VScrollJump(int);
extern void VScrollDown(int);
extern void VScrollUp(int);
extern void VScrollDraw();
extern void VScrollUpdate();
extern boolean VScrollOnMouse();

#endif
