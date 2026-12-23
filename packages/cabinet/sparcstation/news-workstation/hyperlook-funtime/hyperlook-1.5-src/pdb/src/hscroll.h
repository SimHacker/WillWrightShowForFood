#ifndef _hscroll_

#ifndef _hscrollbar_
#define _hscrollbar_
extern "PostScript" {HScrollBar {def} forall};
#endif

extern float HScrollX;
extern float HScrollY;
extern float HScrollW;
extern float HScrollValue;
extern float HScrollMax;
extern float HScrollPageSize;
extern float HScrollLineSize;

extern colortype ScrollColor;
extern colortype ScrollStroke;
extern colortype ScrollFill;
extern int ScrollPreview;

extern void HScrollJump(int);
extern void HScrollLeft(int);
extern void HScrollRight(int);
extern void HScrollDraw();
extern void HScrollUpdate();
extern boolean HScrollOnMouse();

#endif
