#define hnps_start(P__0,P__1,P__2)  pprintf(PostScript, _CPS_hnps_start, 419, P__0, P__1, P__2)
static char _CPS_hnps_start[] = {
150, 72, 78, 72, 79, 77, 69,166, 99,160, 22, 47,101,116, 99, 47, 72,121,112,101,
114, 78,101, 87, 83, 47,105,110,105,116, 46,112,115, 97,112,112,101,110,100, 32,
114,117,110, 32, 47, 83,101,110,100,166, 60,128,  1,166,179, 47, 83,104,111,119,
 83,116, 97, 99,107,166, 60,128,  2,166,179, 47, 72,105,100,101, 83,116, 97, 99,
107,166, 60,128,  3,166,179, 47, 70,105,110,100, 83,116, 97, 99,107,166, 60,128,
  4,166,179, 47, 70,105,110,100, 79, 98,106,101, 99,116,166, 60,128,  5,166,179,
 47, 80,114,105,110,116, 67,108,105,101,110,116,166, 60,128,  6,166,179, 47,110,
117,108,108, 97,114,114, 97,121,166, 60,128,  7,166,179, 47,101,114,114,111,114,
100,105, 99,116,128, 32,166, 62,166,  6, 69,114,114,111,114, 76,105,115,116, 32,
123, 32, 91,128,  1,166,112, 93, 32,123, 32, 83,116,111,112,112,101,100, 63, 32,
123,189,189,166,193,125, 32,123,128,  2,166, 25, 68, 69, 66, 85, 71, 32, 68, 69,
 66, 85, 71, 32, 99,108,105,101,110,116,101,114,114,111,114, 32,125,166,108,125,
 32, 97,112,112,101,110,100,166, 60,180,125,166, 88,166, 36,166, 68,180, 47, 79,
112,101,114, 97,110,100, 83,116, 97, 99,107, 32, 91,166, 37, 37, 78, 73, 76, 32,
 47,117,110,107,111,119,110,166, 37, 37,181, 78, 73, 76, 32, 93,180, 47, 83,101,
108,102,166, 37, 37,180, 47, 77,121, 83,116, 97, 99,107,166,144,180, 37,115, 37,
100, 67,111,110,110,101, 99,116, 67,108,105,101,110,116, 37,100,128,  0,166, 75,
123, 32, 91, 32, 47, 83,121,115,116,101,109, 67, 97,114,100, 32, 93, 32, 47, 71,
111,116,111, 67, 97,114,100, 32, 47,115,121,115,116,101,109, 32, 70,105,110,100,
 83,116, 97, 99,107, 32, 83,101,110,100, 32,125,166,107,166, 37, 37,128, 12,129,
  0,128,166,145,166,215,166, 37, 37,102,108,117,115,104,102,105,108,101, 32,
};
#define hnps_stop()  pprintf(PostScript, _CPS_hnps_stop, 17)
static char _CPS_hnps_stop[] = "DisconnectClient ";
#define hnps_put()  pprintf(PostScript, _CPS_hnps_put, 2)
static char _CPS_hnps_put[] = "\246\226";
#define hnps_get()  pprintf(PostScript, _CPS_hnps_get, 2)
static char _CPS_hnps_get[] = "\246]";
#define hnps_checknull()  pprintf(PostScript, _CPS_hnps_checknull, 4)
static char _CPS_hnps_checknull[] = "\246\220\246K";
#define hnps_null()  pprintf(PostScript, _CPS_hnps_null, 2)
static char _CPS_hnps_null[] = "\246\220";
#define hnps_true()  pprintf(PostScript, _CPS_hnps_true, 2)
static char _CPS_hnps_true[] = "\246\316";
#define hnps_false()  pprintf(PostScript, _CPS_hnps_false, 2)
static char _CPS_hnps_false[] = "\246S";
#define hnps_name(P__0)  pprintf(PostScript, _CPS_hnps_name, 4, P__0)
static char _CPS_hnps_name[] = "%s\2469";
#define hnps_string(P__0)  pprintf(PostScript, _CPS_hnps_string, 2, P__0)
static char _CPS_hnps_string[] = "%s";
#define hnps_float(P__0)  pprintf(PostScript, _CPS_hnps_float, 2, P__0)
static char _CPS_hnps_float[] = "%f";
#define hnps_integer(P__0)  pprintf(PostScript, _CPS_hnps_integer, 2, P__0)
static char _CPS_hnps_integer[] = "%d";
#define hnps_begin_array()  pprintf(PostScript, _CPS_hnps_begin_array, 2)
static char _CPS_hnps_begin_array[] = "\246\205";
#define hnps_end_array()  pprintf(PostScript, _CPS_hnps_end_array, 2)
static char _CPS_hnps_end_array[] = "] ";
#define hnps_set_canvas()  pprintf(PostScript, _CPS_hnps_set_canvas, 49)
static char _CPS_hnps_set_canvas[] = "\246\006MyCanvas\246\252\246rFontName\270FontSize\300\302Color SetColor\246D";
#define hnps_set_draw()  pprintf(PostScript, _CPS_hnps_set_draw, 81)
static char _CPS_hnps_set_draw[] = "\246\006ExtendFileName run /DrawingData\266\246\303/ButtonType /Drawing\246\303NIL /Update Self Send\246D";
#define hnps_rename()  pprintf(PostScript, _CPS_hnps_rename, 20)
static char _CPS_hnps_rename[] = "\265\200\003\200\001\246\244ReNameObject ";
#define hnps_stack_copy()  pprintf(PostScript, _CPS_hnps_stack_copy, 20)
static char _CPS_hnps_stack_copy[] = "NewStackCopy\246\217{\246\220}\246k";
#define hnps_show_error()  pprintf(PostScript, _CPS_hnps_show_error, 10)
static char _CPS_hnps_show_error[] = "ShowError ";
#ifndef PSMACROS_H
#include <NeWS/psmacros.h>		/* standard cdef macros */
#endif
