/****************************************************************************
 *
 * HISTORY
 * {2}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for OpenWindows V3 and V3.0.1
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassCanvas_
#define _ClassCanvas_

#include <ambiguous.h>
#include "ClassDrawable.h"
#include "ClassEventMgr.h"
#include "ClassSelection.h"

struct SelContext {
	name		context;
	any		flag;	/* null | true | false */
};

typedef struct SelContext SelContext;

struct SelType {
	name		selectabletype;
	ClassObject	*target;
	boolean		flag;		/* Must be true */
};
typedef struct SelType SelType;

extern class ClassCanvas : ClassDrawable , canvastype {
	
	/*
	 * We're crossing our fingers that folks won't use the
	 * the new optional newcanvas arguments (see news.h).
	 * I don't know how to tell PdB that NewObject may take
	 * one or two arguments.
	 */
	ClassCanvas	*NewObject(canvastype *);

	/* Canvas Appearance */

	/* Painting */

	void		FillCanvas(colortype color);
	void		StrokeCanvas(colortype color, float inset);

	/* Cursors */

	void		setcursor(any);
	cursortype	*Cursor;
	dicttype       	Cursors;
#if (_OWNversion_ >= 300)
	cursortype	*findcursor(name);
#endif

	/* The Canvas Tree */
	ClassCanvas	**children();
	ClassCanvas	**descendants();
	ClassCanvas	*PdBparentdescendant(ClassCanvas *);
	canvastype	**parents();
	canvastype	**siblings();
	void		tobottom();
	void		totop();

	/* Activation and deactivation */

	void		activate(ClassEventMgr *);
	boolean		`active?`();
	void		deactivate();
	ClassEventMgr	*eventmgr();
	ClassEventMgr	*EventMgr;

	/* Canvas damage handling */

	void		setdamageable(boolean);
	boolean	       `damageable?`;
	void		damage();
	void		damageall();
	void		HandleDamage(eventtype *);

	/* Canvas Menus */

	boolean	       `Menuable?`;
	void	        setmenuable(boolean);
	boolean	       `menuable?`();
#if (_OWNversion_ > 300)
	class ClassMenu	*LFBFindMenu(packagetype, canvastype);
#endif

	/* Mouse Tracking */
	
	boolean	       `Trackable?`;
	void		settrackable(boolean);
	boolean	       `trackable?`();
	void		starttracktimer(float , float );
	void		stoptracktimer();

	/* Subclass responsibility tracking methods */

	ambiguous	TrackStart(eventtype *);
	void		TrackStop(eventtype *event);
	void		TrackCrossing(eventtype *);
	void		TrackMotion(eventtype *);
	void		TrackTimer(eventtype *);
	void		TrackCancel(eventtype *);
#if (_OWNversion >= 300)
	void		TrackScreen(eventtype *);
	void		TrackShift(eventtype *);

	/* Mouse-independent Timers */

	void		startcanvastimer(TimeVal, TimeVal);
	void		stopcanvastimer();
	void		HandleTimer(eventtype *);

	/* Mouse Motion Events */

	name		WatchMotion;
	void		setwatchmotion(name);
	name		watchmotion();
	void		HandleMotion(eventtype *);
#endif
	
	/* Getting focus and keystrokes */

	boolean	       `Keyable?`;
	void		setkeyable(boolean);
	boolean	       `keyable?`();
	ambiguous	KeyStart(eventtype *);
	void		KeyStop(eventtype *);
	
	/* Methods that can be specified in KeyStart */
	
	void		ArrowKey(eventtype *);
	void		ArrowKeyUp(eventtype *);
	void		ArrowString(eventtype *);
	void		ArrowStringUp(eventtype *);
	void		FunctionKey(eventtype *);
	void		FunctionKeyUp(eventtype *);
	void		FunctionString(eventtype *);
	void		FunctionStringUp(eventtype *);
	void		MetaKey(eventtype *);
	void		MetaKeyUp(eventtype *);
	void		NumPadKey(eventtype *);
	void		NumPadKeyUp(eventtype *);
	void		StandardKey(eventtype *);
	void		StandardKeyUp(eventtype *);
		
	void		HandleFind(eventtype *);
	void		HandleUndo(eventtype *);
	void		HandleAgain(eventtype *);

#if (_OWNversion_ >= 300)
	void		ComposedChar(eventtype *);
	void		ComposedCharUp(eventtype *);
	void		ComposedString(eventtype *);
	void		ComposedStringUp(eventtype *);
#if (_OWNversion_ > 300)
	void		ShiftKey(eventtype *);
	void		ShiftKeyUp(eventtype *);
#endif
#endif

	/* Opening and closing canvases */

	boolean	       `Openable?`;
	void		setopenable(boolean);
	boolean	       `openable?`(); 
	void		HandleOpen(eventtype *);
	
	/* Implementing help facilities */
	boolean	       `Helpable?`;
	void		sethelpable(boolean);
	boolean	       `helpable?`();
	void		HandleHelp(eventtype *);

	/* Moving canvases along the z-axis (Front key) */

	boolean	       `Frontable?`;
	void		setfrontable(boolean);
	boolean	       `frontable?`();
	void		HandleFront(boolean);
	boolean	       `Obscured?`();

	/* Selectables */

	boolean	       `Selectable?`;
	boolean	       `selectable?`();
	void		setselectable(boolean);
	name		SelectableType;
	ClassCanvas	*Holder;
	void		setselectionholder(any);
	any		selectionholder();
	
	/* Subclass responsibility selectable methods */

	ClassSelection	*NewSelection(eventtype *, any);
	ambiguous	SelectionContext(eventtype *, ClassSelection *);
	boolean		SelectionStart(eventtype *, ClassSelection *);
	void		SelectionAdjust(eventtype *, ClassSelection *);
	void		SelectionStop(eventtype *, ClassSelection *);
	void		SelectionCancel(ClassSelection *);

	/* The following must return either a SelType or false */
	ambiguous	IdentifySelectable(eventtype *);

	/* Dragging the Selection */

	void		DragStart(eventtype *, ClassSelection *);
	void		DragAdjust(eventtype *, ClassSelection *);
	void		DragStop(eventtype *, ClassSelection *);
#if (_OWNversion_ >= 300)
	void		DragScreen(eventtype *, ClassSelection *);
#endif

	/* Drop and Paste -- Receptible Canvases */

	boolean	       `Receptible?`;
	boolean	       `receptible?`();
	void		setreceptible(boolean);

	boolean		HandleReception(eventtype *, ClassSelection *);
	void		AsciiReception(eventtype *, char *);

#if (_OWNversion >= 300)
	/* Previewing Drag and Drop */

	name		DropPreviewLevel;
	void		setdroppreviewlevel(name);
	name		droppreviewlevel();
	void		DropPreview(eventtype *,ClassSelection *);
	void		DropTargetType(eventtype *, ClassSelection *);

	/* Handling Large Selections (INCR protocol) */

	ambiguous	IncrementStart(int, name, ClassSelection *);
	void		IncrementAppend(char *, name, ClassSelection *);
	any		IncrementStop(name, ClassSelection *);
#endif
};

#ifndef _noPdBfixes_
extern "PostScript" {
  ClassCanvas /PDBFixes? known not {
    {   /PDBFixes? true def
	/PdBparentdescendant{ % canvas => null|canvas
		parentdescendant not { null } if
	} def
    } /doit ClassCanvas send
  } if
};
#endif _noPdBfixes_
#endif
