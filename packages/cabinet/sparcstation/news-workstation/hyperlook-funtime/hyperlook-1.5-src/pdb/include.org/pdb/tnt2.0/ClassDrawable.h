/****************************************************************************
 * File:   tnt2.0/ClassDrawable.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassDrawable_
#define _ClassDrawable_

#include <news.h>
#include "ClassObject.h"
#include "ClassEventMgr.h"

struct FGColors {
    colortype fg, bg;
};

typedef struct FGColors FGColors;

typedef any	DisplayItem;

struct MenuReturn {
  class ClassMenu     * invoker;
	name 		posname;
	eventtype     * event;
  class ClassMenu     * menu;
	boolean  	flag;
};

typedef struct MenuReturn MenuReturn;

extern class ClassDrawable : ClassObject {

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
	colortype	BackgroundColor;
	colortype	ForegroundColor;

	/* Fonts */

	fonttype	TextFont;
	void		settextfont(fonttype);
	fonttype	textfont();
	fonttype	ModifyFont(fonttype);
	fonttype	GraphicFont;
	void 		HandleDefaults(name, any);	

	/* Help Support */

	char	      * HelpKeyWord;
	char	      * helpkeyword(eventtype *);
	void		sethelpkeyword(char *);

	/* Validation */

	boolean	       `Valid?`;
	boolean	       `valid?`();
	void	       `?validate`();
	void	        validate();
	void		invalidate();


	Point		offset(name);

	/* DisplayItems stuff */

	void		DisplayItemPaint(DisplayItem);
	Dim		DisplayItemSize(DisplayItem);
	Dim		DisplayItemMaxSize(DisplayItem *);
	Dim		DisplayItemRect(name, float, float);

	/* Subclasser Methods */

	void		FixChildren();
	void		Fix();
	void		FixAll();

	/* Painting */

	void		paint();
	void		PaintAll();
	void		Paint();
	void		PaintChildren();

	/* Utility Painting Methods */

	boolean	       `3D?`;
	void		set3D(boolean);
	void		BotRightPath(Rect);
	void		Paint3DBox(Rect, boolean);
	void		Paint3DLine(Point,float);
	void		Paint2DBox(Rect, boolean);
	void		TopLeftPath(Rect);

	/* 	Menus */

  class ClassMenu     * Menu;
	void		setmenu(ClassObject *);
  class ClassMenu     * menu();
	ambiguous	MenuStart(ClassObject *invoker, name posname,
				     eventtype * event);
	void		MenuStop(ClassObject	*menu);


	/* The canvas tree */

	boolean		Mapped;

 class ClassFramebuffer * framebufferof();

	void		map();
	boolean	       `mapped?`();
	void		unmap();

 class	ClassCanvas   * Parent;
	void		reparent(class ClassCanvas *);

	/* Geometry */

	Rect		bbox();
	Point		location();
	Dim		minsize();
	Dim		preferredsize();
	void		move(Point);
	void		path(Rect);
	void		reshape(Rect);
	boolean	       `rehaped?`();
	Dim		size();

	/* Ability to accept user input */

	void		setvisualstate(name);
	name		visualstate();

};


#endif
