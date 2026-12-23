/****************************************************************************
 *	NeWS operator definitions.  To the best of my knowledge, these
 *	operators reside in the NeWS package, for OWNV3 and later.
 *
 * HISTORY
 * {2}	 9-May-92  Rafael Bracho (rxb) at home.
 * 	Added support for NeWS 3.0 and 3.0.1
 *
 * {1}	 May 1991  Arthur van Hoff at Turing Institute.
 *	Created.
 * 
 */

#ifdef _pdb_
#ifndef _news_operators_
#define _news_operators_

#include <graphics.h>

typedef struct error_dict 	error_dict;
typedef struct FILE		FILE;
typedef struct Pipe		Pipe;
typedef int			pixel;
#if (_OWNversion_ < 300)
typedef	float			TimeVal;
#else
typedef	dicttype		packagetype;	/* NeWS says 'dicttype' */
typedef	int			*TimeVal;
#endif

struct error_dict {
	boolean			newerror;
	name			errorname;
	any			command;
	char			*message;
	dicttype		*dstack;
	any			*estack;
	any			*ostack;
};

struct FILE {
	char			*name;
	filetype		File;
};

struct Pipe {
	filetype		ReadFile;
	filetype		WriteFile;
};

/* NeWS type extensions */

typedef struct canvastype               canvastype;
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
        cursortype              *Cursor;
        name                    EventsConsumed;
        eventtype               **Interests;
	boolean			VisibilityInterest;	/* X windows only */
        colormaptype            *Colormap;
        visualtype              *Visual;
        visualtype              **VisualList;	/* V3: only in framebuffers */
        char                    *SharedFile;
        int                     RowBytes;
        boolean                 Grabbed;
        int                     GrabToken;
        boolean                 OverrideRedirect;	/* X windows only */
        int                     BorderWidth;		/* X windows only */
        int                     XID;			/* X windows only */
#if (_OWNversion_ >= 300)
	matrixtype		Matrix;
	boolean			AntiAliased;
	int			AntiAliasScale;
	int			OffscreenCache;
	int			ExternalDB;
	float			PixelRatio;
	boolean			SubstructureRedirect	/* X windows only */
#endif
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
#if (_OWNversion_ >= 300)
	int			*KeySymMap;
	int			MinKeyCode;
	int			MaxKeyCode;
	int			*ModifierKeyMap;
	int			LedCount;
	int			*LedMap;
	int			*RepeatKeyMap;
#endif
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
        TimeVal                 TimeStamp;
#if (_OWNversion_ < 300)
        int                   	TimeStampMS;
#endif
        float                   XLocation;
        float                   YLocation;
        float                   *Coordinates;
	boolean			Synchronous;
	boolean			Synthetic;
};

struct fonttype {
	boolean			PrinterMatched;
	boolean			isFixedPitch;
	name			FontName;
	int			FontType;
	fonttype		*FontInfo;
	fonttype		*FID;
	dicttype		CharStrings;
	int			UniqueID;
	name			*Encoding;
	float			*FontMatrix;
	float			*FontBBox;
	float			UnderlinePosition;
	float			UnderlineThickness;
	float			ItalicAngle;
	int			PaintType;
#if (_OWNversion_ < 300)
        float                   *WidthArray;
	any			*BuildChar;
#else
	fonttype		*Private;
#endif
};

struct processtype {
        name                    ErrorCode;
        any                     Execee;
        any                     *OperandStack;
        any                     *ExecutionStack;
        dicttype                *DictionaryStack;
        eventtype               **Interests;
        int                     ErrorDetailLevel;
        filetype                Stdout;
        filetype                Stderr;
        any                     *SendContexts;
        int                     Priority;
        any                     *SendStack;
        char                    *ProcessName;
	dicttype		`$error`;
        dicttype                errordict;
	boolean			PackedArrays;
	boolean			BindOverride;
#if (_OWNversion < 300)
        name                    State;
#else
	boolean			AutoBind;
	int			DictionaryStackLock;
	eventtype		*EventQueue;
	packagetype		*PackageStack;
	processtype		*ProcessGroup;
        name                    *State;
	any			TerminalValue;
	dicttype		userdict;
#endif
};

#if (_OWNversion_ < 300)
typedef struct colormapentrytype        colormapentrytype;

struct colormapentrytype {
        colormaptype            *ColorMap;
        int                     Mask;
        int                     Slot;
};

struct colormaptype {
        colormapentrytype       **Entries;
        int                     Free;
        boolean                 Installed;
        visualtype              *Visual;
};

struct visualtype {
        float                   Size;
        int                     Class;
        int                     BitsPerPixel;
};
#else
typedef struct ColorCells	ColorCells;

struct ColorCells {
	pixel			*Pixels;
	int			*Masks;
};

typedef struct ColorPlanes	ColorPlanes;

struct ColorPlanes {
	pixel			*Pixels;
	int			RMask, GMask, BMask;
};

struct colormaptype {
	boolean			Installable;
        boolean                 Installed;
        visualtype              *Visual;
};

typedef struct Cube		Cube;

struct Cube {
	int			RedSamples, GreenSamples, BlueSamples;
	int			ExtraGrays, TotalGrays;
	int			BasePixel;
	int			CubeSize;
	int			BlackPixel, WhitePixel;
	int			RotationCount;	/* Only gray ramps */
};

struct visualtype {
        name			Class;
	int			RedMask, GreenMask, BlueMask;
        int			BitsPerRGB;
	int			MapEntries;
	int			Depth;
};
#endif


/* NeWS operator extensions */

operator filetype		acceptconnection(filetype);
operator float                  arccos(float);
operator float                  arcsin(float);
operator void			assert(boolean,name);
operator eventtype		*awaitevent();
operator void                   beep();
operator void			blockinputqueue(TimeVal);
operator void			blockinputqueue(any);	    /* == nulltype */
operator canvastype             *buildimage(float,float,int,matrixtype,any);
operator canvastype		*buildimage(float,float,int,
					    matrixtype,any,colormaptype *);
operator canvastype		**canvasesunderpath();
operator canvastype		**canvasesunderpoint(float,float);
operator canvastype		**canvasesunderpoint(any);  /* == nulltype */
operator void                   canvastobottom(canvastype *);
operator void                   canvastotop(canvastype *);
operator void                   clearsendcontexts();
operator void                   clipcanvas();
operator void                   clipcanvaspath();
operator void			continueprocess(processtype *);
operator boolean                contrastswithcurrent(colortype);
operator void                   copyarea(float,float);
operator int			countinputqueue();
operator eventtype		*createevent();
operator monitortype		createmonitor();
operator canvastype             *createoverlay(canvastype *);
operator boolean                currentautobind();
operator colortype              currentbackcolor();
operator pixel                  currentbackpixel();
operator canvastype             *currentcanvas();
operator Point                  currentcursorlocation();
operator int                    currentfontmem();
operator boolean                currentpacking();
operator pathtype               currentpath();
operator pixel                  currentpixel();
operator int                    currentplanemask();
operator boolean                currentprintermatch();
operator processtype		*currentprocess();
operator int                    currentrasteropcode();
operator boolean                currentshared();
operator graphicsstatetype      currentstate();
operator TimeVal                currenttime();
operator void                   damagepath();
operator void			defaulterroraction(any,name);
operator void			deliverevent(eventtype *,eventtype *);
operator dicttype		devicedict();
operator boolean                emptypath();
operator fonttype		encodefont(fonttype,name *);
operator fonttype		encodefont(fonttype,name);
operator void                   eoclipcanvas();
operator void                   eocopyarea(float,float);
operator pathtype		eocurrentpath();
operator void                   eoextenddamage();
operator void                   eoextenddamageall();
operator void                   eoreshapecanvas(canvastype *);
operator void                   eowritecanvas(filetype);
operator void                   eowritecanvas(char *);
operator void                   eowritescreen(filetype);
operator void                   eowritescreen(char *);
operator void			expressinterest(eventtype *);
operator void			expressinterest(eventtype *,processtype *);
operator void                   extenddamage();
operator void                   extenddamageall();
operator fonttype               findfilefont(char *);
operator float                  fontascent(fonttype);
operator float                  fontdescent(fonttype);
operator float                  fontheight(fonttype);
operator processtype		*fork(any);
operator processtype		*fork(name) = "cvx fork";
operator char			*getaddrfromname(char *);
operator Rect			getbbox(char *,boolean);
operator Rect			getbbox(canvastype,boolean);
operator Point                  getcanvaslocation(canvastype *);
operator pathtype               getcanvasshape();
operator int			getcard32(char *,int);
operator char                   *getenv(char *);
operator processtype		*geteventlogger();
operator char			*getnamefromaddr(char *);
operator char			*getsocketlocaladdress(filetype);
operator char			*getsocketpeername(filetype);
operator canvastype		*globalroot();
operator any                    harden(any);
operator colortype              hsbcolor(float,float,float);
operator void                   imagecanvas(canvastype *);
operator void                   imagemaskcanvas(boolean,canvastype *);
operator void			imagepath(boolean,canvastype);
operator void			insertcanvasabove(canvastype,int,int);
operator void			insertcanvasbelow(canvastype,int,int);
operator boolean                `isarray?`(any);
operator boolean                isarray(any) = "isarray?";
operator int			keyboardtype();
operator void			killprocess(processtype *);
operator void			killprocessgroup(processtype *);
operator any			*lasteventkeystate();
operator TimeVal		lasteventtime();
operator int			lasteventx();
operator int			lasteventy();
operator char			**localhostnamearray();
operator float                  max(float,float);
operator int                  	max(int,int);
operator char                   *max(char *,char *);
operator float                  min(float,float);
operator int                  	min(int,int);
operator char                   *min(char *,char *);
operator void			monitor(monitortype,any);
operator void			monitor(monitortype,name) = "load monitor";
operator boolean		monitorlocked(monitortype);
operator void                   movecanvas(float,float);
operator void                   movecanvas(float,float,canvastype *);
operator canvastype             *newcanvas(canvastype *);
operator cursortype		*newcursor(char,char,fonttype *);
operator cursortype		*newcursor(char,char,fonttype *,fonttype *);
operator void			newprocessgroup();
operator void			pathforallvec(any *);
operator void                   pause();
operator Pipe			pipe(char *);
operator boolean                pointinpath(float,float);
operator fonttype               printermatchfont(fonttype,boolean);
operator void			putcard32(char *,int,int);
operator void                   putenv(char *,char *);
operator canvastype             *readcanvas(char *);
operator canvastype             *readcanvas(filetype);
operator void			recallevent(eventtype *);
operator void			redistributeevent(eventtype *);
operator void                   reshapecanvas(canvastype *);
operator void			revokeinterest(eventtype *);
operator void			revokeinterest(eventtype *,processtype *);
operator colortype              rgbcolor(float,float,float);
operator void			runprogram(char *);
operator void			sendevent(eventtype *);
operator void                   setautobind(boolean);
operator void                   setbackcolor(colortype);
operator void                   setbackpixel(pixel);
operator void                   setcanvas(canvastype *);
operator void                   setcursorlocation(float,float);
operator void			seteventlogger(processtype *);
operator void			setfontmem(int);
operator void			setkeyboardtranslation(boolean);
operator void			setpacking(boolean);
operator void                   setpath(pathtype);
operator void                   setpixel(pixel);
operator void                   setpixel(colortype);
operator void                   setplanemask(int);
operator void                   setprintermatch(boolean);
operator void                   setrasteropcode(int);
operator void                   setshared(boolean);
operator void                   setstate(graphicsstatetype);
operator void			shutdownserver();
operator void                   sleep(TimeVal);
operator boolean                soft(any);
operator any                    soften(any);
operator void			stoprepeating();
operator void			suspendprocess(processtype *);
operator name                   truetype(any);
operator void                   unblockinputqueue();
operator void                   undef(dicttype,any);
operator any			waitprocess(processtype *);
operator void                   writecanvas(char *);
operator void                   writecanvas(filetype);
operator void                   writeobject(filetype,any);
operator void                   writescreen(char *);
operator void                   writescreen(filetype);

#if (_OWNversion_ < 300)
operator colormaptype		*createcolormap(visualtype *);
operator colortype              currentcolor();
operator float                 	currenttimems();
operator float			lasteventtimems();
operator canvastype		*newcanvas(canvastype *,visualtype *,
					    colormaptype *);
operator void                   setcolor(colortype);
#else
operator TimeVal		addtimeval(TimeVal,TimeVal,TimeVal);
operator TimeVal		addtimeval(TimeVal,TimeVal) = "dup addtimeval";
operator pixel			alloccolor(colormaptype *,colortype);
operator ColorCells		alloccolorcells(colormaptype *,
							int,int,boolean);
operator ColorPlanes		alloccolorplanes(colormaptype *,int,
							int,int,int,boolean);
operator void			beginpackage(packagetype);
operator void			changecube(colormaptype *,int,int,int,int);
operator void			changecube(colormaptype *,int,int,int,int,int);
operator void			cleardictstack();
operator void			clearpackagestack();
operator int			cmptimeval(TimeVal,TimeVal);
operator void			conicto(float,float,float,float,float);
operator int			countpackagestack();
operator colormaptype		*createcolormap(visualtype *,name);
operator pixel			currentbackpixel();
operator colortype		currentcolorobject();
operator char			**currentfontpath();
operator packagetype		currentpackage();
operator pixel			currentpixel();
operator int			currentplanemask();
operator packagetype		definepackage(name,dicttype);
operator void			endpackage();
operator packagetype		findpackage(name,int,int);
operator float			*fontwidths(fonttype *,arraytype);
operator void			freecolormap(colormaptype *);
operator void			freecolors(colormaptype *,pixel *,int);
operator void			freecube(colormaptype *);
operator Cube			*getcubedescription(colormaptype *);
operator colortype		indexcolor(pixel);
operator void			installcolormap(colormaptype *);
operator boolean		`ispackage?`(dicttype);
operator boolean		ispackage(dicttype) = "ispackage?";
operator int			keyboardlayout();
operator boolean		knownpackage(name,int,int);
operator colormaptype		**listinstalledcolormaps();
operator visualtype		*matchvisual(visualtype **,int,name);
operator canvastype		*newcanvas(canvastype *,int);
operator canvastype		*newcanvas(canvastype *,visualtype *);
operator void			newcube(colormaptype *,int,int,int,int);
operator void			newcube(colormaptype *,int,int,int,int,int);
operator cursortype		*newcursor(int,int,canvastype *,canvastype *);
operator dicttype		PackageDirectory();
operator packagetype		*packagestack(any *);
operator colortype		*querycolors(colormaptype *,pixel *);
operator void			rconicto(float,float,float,float,float);
operator void			reshapecanvas(canvastype *,pathtype);
operator void			reshapecanvas(canvastype *,int);
operator void			reshapecanvas(canvastype *,pathtype,int);
operator void			setbackpixel(pixel);
operator void			setcolorobject(colortype);
operator void			setdefaultblackwhite(int,int);
operator void			setfontpath(char **);
operator void			setpixel(pixel);
operator void			setplanemask(int);
operator void			shiftcube(colormaptype *,int);
operator void			shiftcube(colormaptype *,int,int,int);
operator void			storecolors(colormaptype *,dicttype);
operator TimeVal		storetimeval(int,int,TimeVal);
operator TimeVal		storetimeval(int,int) = "timeval storetimeval";
operator TimeVal		storetimeval(float,TimeVal);
operator TimeVal		storetimeval(float) = "timeval storetimeval";
operator TimeVal		subtimeval(TimeVal,TimeVal,TimeVal);
operator TimeVal		subtimeval(TimeVal,TimeVal) = "dup subtimeval";
operator TimeVal		timeval();
operator void			undefinepackage(name,int,int);
operator void			uninstallcolormap(colormaptype *);
operator canvastype		*xlookupid(int) = "xlookupid not {null} if";
#endif

/* NeWS PostScript extensions */

operator char                   *append(char *,char *);
operator any                    *append(any *,any *);
operator boolean                `arraycontains?`(any *,any);
operator boolean                arraycontains(any *,any) = "arraycontains?";
operator any			*arraydelete(any *,int);
operator int			arrayindex(any *,any) =
					"arrayindex not {-1} if";
operator any			*arrayinsert(any *,int,any);
operator any			*arrayop(any *,any *,any *);
operator any			*arrayop(any *,any *,name) = "load arrayop";
operator any                    *arrayreverse(any *);
operator boolean		`arraysequal?`(any *,any *);
operator boolean		arraysequal(any *,any *) = "arraysequal?";
operator any			*buildsend(name);
operator any			*buildsend(any *,dicttype);
protected (case);
operator void                   cleanoutdict(dicttype);
operator RGB			colorrgb(colortype);
operator HSB			colorhsb(colortype);
operator filetype               console();
operator void                   cshow(char *);
operator char                   *cvas(any *);
operator char                   *cvis(int);
operator void                   dictbegin();
operator dicttype               dictend();
operator FILE			filepathopen(char *,char **,char *) =
					"filepathopen not {null} if";
operator char			**filepathparse(char *);
operator boolean		filepathrun(char *,char **) =
					"filepathrun exch pop";
operator char			*fontpath();
operator void                   fprintf(filetype,char *,any *);
operator void                   fprintf(filetype,any *,char *);
operator void                   fprintf(filetype,char *);
operator canvastype             *framebuffer();
operator char			*`?getenv`(char *,char *);
operator char			*getenv(char *,char *) = "?getenv";
operator dicttype               growabledict();
operator char                   *HOME();
operator Rect                   insetrect(float,float,float,float,float);
operator boolean		`isclass?`(dicttype);
operator boolean		`isinstance?`(dicttype);
operator boolean		`isobject?`(dicttype);
operator char                   *litstring(char *);
opeartor boolean		LoadFile(char *);
operator float			maxim();
operator float                  minim();
operator any                    *nullarray();
operator dicttype               nulldict();
operator any                    *nullproc();
operator char                   *nullstring();
operator char                   *OPENWINHOME();
operator char			*openwinversion();
operator void                   ovalframe(float,float,float,float,float);
operator void                   ovalpath(float,float,float,float);
operator Rect                   points2rect(float,float,float,float);
operator void			polyline(float *);
operator void			polypath(float,float,float *);
operator void			polyrectline(float *);
operator void			polyrectpath(float,float,float *);
operator void                   printf(char *,any *);
operator void                   printf(any *,char *);
operator void                   printf(char *);
operator any			*quicksort(any *,any *);
operator any			*quicksort(any *,name) = "load quicksort";
operator float			random();
operator void                   rect(float,float);
operator void                   rectframe(float,float,float,float,float);
operator boolean                rectsoverlap(float,float,float,float,
						float,float,float,float);
operator BBox                   rect2points(float,float,float,float);
operator void                   rectpath(float,float,float,float);
operator void                   rrectframe(float,float,float,
						float,float,float);
operator void                   rrectpath(float,float,float,float,float);
operator void                   rshow(char *);
operator void			setstandardcursor(name,name,canvastype);
operator char                   *sprintf(char *,any *);
operator char                   *sprintf(any *,char *);
operator char                   *sprintf(char *);
operator BBox                   stringbbox(char *);
operator Point			xyadd(Point,Point);
operator Point			xysub(Point,Point);
operator Point			xymax(Point,Point);
operator Point			xymin(Point,Point);

#if (_OWNversion_ < 300)
operator any                    *arrayreverseFast(any *);
operator void                   createcanvas(canvastype *,float,float);
operator dicttype               cvad(any *);
operator any			dictkey(dicttype,any) = 
					"dictkey not {null} if";
operator canvastype             *fboverlay();
operator void                   fillcanvas(int);
operator void                   fillcanvas(colortype);
operator void                   setshade(int);
operator void                   setshade(colortype);
operator void                   strokecanvas(int);
operator void                   strokecanvas(colortype);
#else
operator colortype		actualbackcolor();
operator colortype		actualcolor();
#endif

/* Useful extentions added for PdB */

operator void			fill(colortype) = "setcolor fill";
operator void			eofill(colortype) = "setcolor eofill";
operator void			stroke(colortype) = "setcolor stroke";
operator void			Print(any) = "=";
operator void			PRINT(any) = "==";

#endif
#endif
