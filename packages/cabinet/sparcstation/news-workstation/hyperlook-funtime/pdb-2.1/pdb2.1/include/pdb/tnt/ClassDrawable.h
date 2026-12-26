/****************************************************************************
 *	Header file for TNT's ClassDrawable
 *
 * HISTORY
 * {3}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Added Locale and other stuff available in 3.0.1 and later.
 * 
 * {2}	29-Dec-91  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassDrawable_
#define _ClassDrawable_

#include "ClassObject.h"
#include "ClassEventMgr.h"
#include "locale.h"
#include <ambiguous.h>

struct FGColors {
    colortype fg, bg;
};

typedef struct FGColors FGColors;

#if (_OWNversion_ >= 300)
struct OLColors {
    colortype fg2d, bg2d, fg, bg0, bg, bg2, bg3;
};

typedef	struct OLColors OLColors;
#endif

typedef any DisplayItem;

struct MenuReturn {
	class ClassMenu		*invoker;
	name			posname;
	eventtype		*event;
	class ClassMenu		*menu;
	boolean			flag;
};

typedef struct MenuReturn MenuReturn;

#if (_OWNversion_ > 300)
extern class ClassDrawable : ClassObject, localepackage
#else
extern class ClassDrawable : ClassObject
#endif
{

	name		VisualState;
    
	/* OpenLook foreground/background colors */

	colortype	BG0;
	colortype	BG;
	colortype  	BG2;
	colortype	BG3;
	colortype	FG;
	colortype      `2DBG`;
	colortype      `2DFG`;
			

	/* Colors */

	void		setcolors(FGColors);
	FGColors	colors();
	boolean		Color();
	colortype	BackgroundColor();
	colortype	ForegroundColor();
#if (_OWNversion >= 300)
	void		setallcolors(OLColors);
	OLColors	allcolors();
#endif

	/* Fonts */

	fonttype	TextFont;
	void		settextfont(fonttype);
	fonttype	textfont();
	fonttype	ModifyFont(fonttype);
	fonttype	GraphicFont;

	/* Help Support */

	char	       *HelpKeyWord;
	char	       *helpkeyword(eventtype *);
	void		sethelpkeyword(char *);

	/* Validation */

	boolean	       `Valid?`;
	boolean	       `valid?`();
	void	       `?validate`();
	void	        validate();
	void		invalidate();


	/* DisplayItems stuff */

	void		DisplayItemPaint(DisplayItem);
	Dim		DisplayItemSize(DisplayItem);
	Dim		DisplayItemMaximumSize(DisplayItem *);
	Dim		DisplayItemRect(name, float, float);

	/* Rendering and Damage */

	void		paint();
	void		PaintAll();
	void		Paint();
	void		PaintChildren();
	void		Fix();
	void		FixChildren();
	void		FixAll();

	/* Utility Painting Methods */

	boolean		`3D?`();
	void		set3D(boolean);
	void		BotRightPath(Rect);
	void		Paint3DBox(Rect, boolean);
	void		Paint3DLine(Point,float);
	void		Paint2DBox(Rect, boolean);
	void		TopLeftPath(Rect);
	void		StippleRect(Rect);
#if (_OWNversion_ >= 300)
	void		CenterShow(char *);
	void		RightShow(char *);
#if (_OWNversion_ > 300)
	void		Chisel3DBox(Rect);
	void		Chisel2DBox(Rect);
#endif
#endif

	/* 	Menus */

	class ClassMenu *Menu;
	void		setmenu(ClassObject *);
	class ClassMenu *menu();
	ambiguous	MenuStart(ClassObject *invoker, name posname,
				     eventtype * event);
	void		MenuStop(ClassObject	*menu);


	/* The canvas tree */

	boolean		Mapped;

	class ClassFramebuffer *framebufferof();

	void		map();
	boolean	       `mapped?`();
	void		unmap();

	class ClassCanvas   *Parent;
	void		reparent(class ClassCanvas *);

	/* Geometry */

#if (_OWNversion_ > 300)
	void		adjustsize();
#endif
	Rect		bbox();
	Point		location();
	Dim		minsize();
	void		move(Point);
	Point		offset(name);
	void		path(Rect);
	Dim		preferredsize();
	void		reshape(Rect);
	boolean	       `reshaped?`();
	Dim		size();

	/* Internationalization */

#if (_OWNversion_ > 300)
	void		setlocale(any);	    /* name, package, string, dict */
	localepackage	*locale();
	void		settextdomain(name);
	name		textdomain();
	void		BeginLocale();
	void		EndLocale();
	void		LocaleChanged(boolean);
#endif

	/* Ability to accept user input */

	void		setvisualstate(name);
	name		visualstate();

};


#endif
