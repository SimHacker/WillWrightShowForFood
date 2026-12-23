/****************************************************************************
 * File:   new.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * NeWS operator definitions.
 */

#ifdef _pdb_
#ifndef _news_operators_
#define _news_operators_

#include <graphics.h>

typedef struct canvastype               canvastype;
typedef struct colormapentrytype        colormapentrytype;
typedef struct colormaptype             colormaptype;
typedef any                             colortype;
typedef struct cursortype               cursortype;
typedef struct environmenttype          environmenttype;
typedef struct eventtype                eventtype;
typedef any                             graphicsstatetype;
typedef any                             monitortype;
typedef any                             pathtype;
typedef struct processtype              processtype;
typedef struct visualtype               visualtype;
typedef struct error_dict 		error_dict;

struct canvastype {
        canvastype              *TopCanvas;
        canvastype              *BottomCanvas;
        canvastype              *CanvasAbove;
        canvastype              *CanvasBelow;
        canvastype              *TopChild;
        canvastype              *Parent;
        boolean                 Transparent;
        boolean                 Mapped;
        boolean                 Retained;
        boolean                 SaveBehind;
        boolean                 Color;
        name                    EventsConsumed;
        eventtype               **Interests;
        cursortype              *Cursor;
        colormaptype            *Colormap;
        visualtype              *Visual;
        visualtype              **VisualList;
        boolean                 OverrideRedirect;
        int                     BorderWidth;
        dicttype                UserProps;
        int                     XID;
        char                    *SharedFile;
        int                     RowBytes;
        boolean                 Grabbed;
        int                     GrabToken;
};

struct colormaptype {
        colormapentrytype       **Entries;
        int                     Free;
        boolean                 Installed;
        visualtype              *Visual;
};

struct colormapentrytype {
        colormaptype            *ColorMap;
        int                     Mask;
        int                     Slot;
};

struct cursortype {
        int                     CursorChar;
        colortype               CursorColor;
        fonttype                CursorFont;
        int                     MaskChar;
        colortype               MaskColor;
        fonttype                MaskFont;
};

struct environmenttype {
        float                   BellDuration;
        float                   BellPitch;
        float                   BellPercent;
        float                   KeyClickPercent;
        int                     Leds;
        boolean                 AutoRepeat;
        float                   KeyRepeatTime;
        float                   KeyRepeatThresh;
        boolean                 MotionCompression;
        int                     Threshold;
        float                   AccelNumerator;
        float                   AccelDominator;
};

struct eventtype {
        any                     Action;
        any                     Canvas;
        any                     ClientData;
        boolean                 Exclusivity;
        eventtype               *Interest;
        boolean                 IsInterest;
        boolean                 IsPreChild;
        boolean                 IsQueued;
        any                     *KeyState;
        any                     Name;
        int                     Priority;
        processtype             *Process;
        int                     Serial;
        float                   TimeStamp;
        int                   	TimeStampMS;
        float                   XLocation;
        float                   YLocation;
        float                   *Coordinates;
};

struct fonttype {
        float                   *WidthArray;
	float			FontAscent;
	float			FontDescent;
	float			FontHeight;
	boolean			PrinterMatched;
	name			FontName;
	float			*FontMatrix;
};

struct processtype {
        dicttype                *DictionaryStack;
        dicttype                errordict;
        name                    ErrorCode;
        int                     ErrorDetailLevel;
        any                     Execee;
        any                     *ExecutionStack;
        eventtype               **Interests;
        any                     *OperandStack;
        char                    *ProcessName;
        name                    *State;
        int                     Priority;
        filetype                Stdout;
        filetype                Stdin;
        filetype                Stderr;
        any                     *SendContexts;
        any                     *SendStack;
};

struct visualtype {
        float                   Size;
        int                     Class;
        int                     BitsPerPixel;
};


struct error_dict {
	boolean			newerror;
	name			errorname;
	any			command;
	char			*message;
	dicttype		*dstack;
	any			*estack;
	any			*ostack;
};

/* news operator extensions */
operator float                  arccos(float);
operator float                  arcsin(float);
operator void                   beep();
operator void                   canvastobottom(canvastype *);
operator void                   canvastotop(canvastype *);
operator void                   clearsendcontexts();
operator void                   clipcanvas();
operator void                   clipcanvaspath();
operator boolean                contrastswithcurrent(colortype);
operator void                   copyarea(float,float);
operator canvastype             *createoverlay(canvastype *);
operator boolean                currentautobind();
operator colortype              currentbackcolor();
operator int                    currentbackpixel();
operator canvastype             *currentcanvas();
operator colortype              currentcolor();
operator RGB			colorrgb(colortype);
operator HSB			colorhsb(colortype);
operator Point                  currentcursorlocation();
operator int                    currentfontmem();
operator boolean                currentpacking();
operator pathtype               currentpath();
operator int                    currentpixel();
operator int                    currentplanemask();
operator boolean                currentprintermatch();
operator processtype            *currentprocess();
operator void	            	continueprocess(processtype *);
operator void	            	suspendprocess(processtype *);
operator void	            	runprogram(char *);
operator int                    currentrasteropcode();
operator boolean                currentshared();
operator graphicsstatetype      currentstate();
operator float                  currenttime();
operator int                  	currenttimems();
operator void                   damagepath();
operator boolean                emptypath();
operator void                   eoclipcanvas();
operator void                   eocopyarea(float,float);
operator void                   eoreshapecanvas(canvastype *);
operator void                   eoextenddamage();
operator void                   eoextenddamageall();
operator void                   eowritecanvas(filetype);
operator void                   eowritecanvas(char *);
operator void                   eowritescreen(filetype);
operator void                   eowritescreen(char *);
operator void                   extenddamage();
operator void                   extenddamageall();
operator fonttype               findfilefont(char *);
operator fonttype               printermatchfont(fonttype, boolean);
operator float                  fontascent(fonttype);
operator float                  fontdescent(fonttype);
operator float                  fontheight(fonttype);
operator Point                  getcanvaslocation(canvastype *);
operator pathtype               getcanvasshape();
operator char                   *getenv(char *);
operator any                    harden(any);
operator colortype              hsbcolor(float,float,float);
operator canvastype             *buildimage(float,float,int,any,any);
operator void                   imagecanvas(canvastype *);
operator void                   imagemaskcanvas(boolean,canvastype *);
operator float                  max(float,float);
operator int                  	max(int,int);
operator char                   *max(char *,char *);
operator float                  min(float,float);
operator int                  	min(int,int);
operator char                   *min(char *,char *);
operator void                   movecanvas(float,float);
operator void                   movecanvas(float,float,canvastype *);
operator canvastype             *newcanvas(canvastype *);
operator void                   pause();
operator boolean                pointinpath(float,float);
operator canvastype 		**canvasesunderpoint(float,float);
operator void                   putenv(char *,char *);
operator canvastype             *readcanvas(char *);
operator canvastype             *readcanvas(filetype);
operator void                   reshapecanvas(canvastype *);
operator colortype              rgbcolor(float,float,float);
operator void                   setautobind(boolean);
operator void                   setbackcolor(colortype);
operator void                   setbackpixel(int);
operator void                   setcanvas(canvastype *);
operator void                   setcolor(colortype);
operator void                   setcursorlocation(float,float);
operator void                   setlinequality(float);
operator void                   setpath(pathtype);
operator void                   setpixel(int);
operator void                   setpixel(colortype);
operator void                   setplanemask(int);
operator void                   setprintermatch(boolean);
operator void                   setrasteropcode(int);
operator void                   setshared(boolean);
operator void                   setstate(graphicsstatetype);
operator boolean                soft(any);
operator any                    soften(any);
operator name                   truetype(any);
operator void                   unblockinputqueue();
operator void                   undef(dicttype,any);
operator void                   writecanvas(char *);
operator void                   writecanvas(filetype);
operator void                   writeobject(filetype,any);
operator void                   writescreen(char *);
operator void                   writescreen(filetype);

/* NeWS PostScript extensions */

operator char                   *append(char *,char *);
operator any                    *append(any *,any *);
operator void                   cleanoutdict(dicttype);
operator void                   createcanvas(canvastype *,float,float);
operator dicttype               cvad(any *);
operator char                   *cvas(any *);
operator char                   *cvis(int);
operator void                   dictbegin();
operator dicttype               dictend();
operator void                   fprintf(filetype,char *,any *);
operator void			fprintf(filetype,any *,char *);
operator void			fprintf(filetype,char *);
operator char                   *litstring(char *);
operator void                   printf(char *,any *);
operator void			printf(any *,char *);
operator void			printf(char *);
operator void                   sleep(float);
operator char                   *sprintf(char *,any *);
operator char			*sprintf(any *,char *);
operator char			*sprintf(char *);
operator BBox                   stringbbox(char *);
operator float			random();

operator boolean                `arraycontains?`(any *,any);
operator boolean                arraycontains(any *,any) =
					"arraycontains?";
operator any                    *arrayreverse(any *);
operator any                    *arrayreverseFast(any *);
operator boolean                `isarray?`(any);
operator boolean                isarray(any) =
					"isarray?";

operator Rect                   insetrect(float,float,float,float,float);
operator Rect                   points2rect(float,float,float,float);
operator void                   rect(float,float);
operator void                   rectpath(float,float,float,float);
operator boolean                rectsoverlap(float,float,float,float,
						float,float,float,float);
operator BBox                   rect2points(float,float,float,float);

operator void                   cshow(char *);
operator void                   fillcanvas(int);
operator void                   fillcanvas(colortype);
operator void                   ovalframe(float,float,float,float,float);
operator void                   ovalpath(float,float,float,float);
operator void                   rectframe(float,float,float,float,float);
operator void                   rectpath(float,float,float,float);
operator void                   rrectframe(float,float,float,float,float,float);
operator void                   rrectpath(float,float,float,float,float);
operator void                   rshow(char *);
operator void                   setshade(int);
operator void                   setshade(colortype);
operator void                   strokecanvas(int);
operator void                   strokecanvas(colortype);

operator processtype		*fork(any);
operator processtype		*fork(nametype) = "cvx fork";
operator eventtype		*createevent();
operator void			expressinterest(eventtype *);
operator void			revokeinterest(eventtype *);
operator eventtype		*awaitevent();
operator void			sendevent(eventtype *);

operator filetype               console();
operator canvastype             *framebuffer();
operator canvastype             *fboverlay();
operator float                  minim();
operator dicttype               nulldict();
operator dicttype		growabledict();
operator any                    *nullproc();
operator char                   *nullstring();
operator any                    *nullarray();
operator char                   *HOME();
operator char                   *OPENWINHOME();
operator Rect			getbbox(char *, boolean);

operator void			quit();

typedef struct Pipe {
    filetype    ReadFile;
    filetype    WriteFile;
} Pipe;
operator Pipe 			pipe (char *);


/* from util.ps */
operator Point			xyadd(Point,Point);
operator Point			xysub(Point,Point);
operator Point			xymax(Point,Point);
operator Point			xymin(Point,Point);

/* from class.ps */
operator boolean		`isclass?`(dicttype);
operator boolean		`isobject?`(dicttype);
operator boolean		`isinstance?`(dicttype);

/* some useful extentions */
operator void			fill(colortype) = 
					"setcolor fill";
operator void			eofill(colortype) = 
					"setcolor eofill";
operator void			stroke(colortype) = 
					"setcolor stroke";
operator void			Print(any) = 
					"=";
operator void			PRINT(any) = 
					"==";
#endif
#endif
