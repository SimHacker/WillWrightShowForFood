/****************************************************************************
 * File:   tnt2.0/ClassCanvas.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassCanvas_
#define _ClassCanvas_

#include <news.h>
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
	ClassObject   * target;
	boolean		flag;
} ;
typedef struct SelType SelType;

extern class ClassCanvas : ClassDrawable , canvastype {
	
	/* Creation */
	ClassCanvas   * NewObject(any);
	void		NewInit();

	/* Canvas Appearance */

	/* Painting */

	void		FillCanvas(colortype color);
	void		StrokeCanvas(colortype color, float inset);

	/* Cursors */

	void		setcursor(any);
	cursortype    * Cursor;
	dicttype       	Cursors;

	/* The Canvas Tree */
	ClassCanvas  ** children();
	ClassCanvas  ** descendants();
	ClassCanvas   * PdBparentdescendant(ClassCanvas *);
	canvastype   ** parents();
	canvastype   ** siblings();
	void		tobottom();
	void		totop();

	/* Activation and deactivation */

	void		activate(ClassEventMgr *);
	boolean	       `active?`();
	void		deactivate();
	ClassEventMgr * eventmgr();
	ClassEventMgr * EventMgr;
	name		EventsConsumed;

	/* Canvas damage handling */

	boolean		Transparent;
	void		setdamageable(boolean);
	boolean	       `damageable?`;
	void		damage();
	void		damageall();
	void		HandleDamage(eventtype *);
	boolean		SaveBehind;
	boolean		Retained;

	/* Canvas Menus */

	boolean	       `Menuable?`;
	void	        setmenuable(boolean);
	boolean	       `menuable?`();

	/* Mouse Tracking */
	
	boolean	       `Trackable?`;
	void		settrackable(boolean);
	boolean	       `trackable?`();
	void		starttracktimer(float , float );
	void		stoptracktimer();

	/* Subclass responsibility methods */

	ambiguous	TrackStart(eventtype *);
	void		TrackStop(eventtype *event);
	void		TrackCrossing(eventtype *);
	void		TrackMotion(eventtype *);
	void		TrackTimer(eventtype *);
	void		TrackCancel(eventtype *);
	
	/* Getting focus and keystrokes */

	boolean	       `Keyable?`;
	void		setkeyable(boolean);
	boolean	       `keyable?`();
	ambiguous	KeyStart(eventtype *);
	void		KeyStop(eventtype *);
	
	/* Methods that can be specified in KeyStart */
	
	void		StandardKey(eventtype *);
	void		StandardKeyUp(eventtype *);
	void		NumPadKey(eventtype *);
	void		NumPadKeyUp(eventtype *);
	void		MetaKey(eventtype *);
	void		MetaKeyUp(eventtype *);
	void		ArrowKey(eventtype *);
	void		ArrowKeyUp(eventtype *);
	void		ArrowString(eventtype *);
	void		ArrowStringUp(eventtype *);
	void		FunctionKey(eventtype *);
	void		FunctionKeyUp(eventtype *);
	void		FunctionString(eventtype *);
	void		FunctionStringUp(eventtype *);
		
	void		HandleFind(eventtype *);
	void		HandleUndo(eventtype *);
	void		HandleAgain(eventtype *);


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
	ClassCanvas   * Holder;
	void		setselectionholder(any);
	any		selectionholder();
	

	/* Subclass responsibility selectable methods */

	ClassSelection * NewSelection(eventtype *, any);
	ambiguous	 SelectionContext(eventtype *, ClassSelection *);
	boolean		 SelectionStart(eventtype *, ClassSelection *);
	void		 SelectionAdjust(eventtype *, ClassSelection *);
	void		 SelectionStop(eventtype *, ClassSelection *);
	void		 DragStart(eventtype *, ClassSelection *);
	void		 DragAdjust(eventtype *, ClassSelection *);
	void		 DragStop(eventtype *, ClassSelection *);
	
	void		 SelectionCancel(ClassSelection *);
	SelType		 IdentifySelectable(eventtype *);

	/* Drag and Drop -- receptible canvases */

	boolean	       `Receptible?`;
	boolean	       `receptible?`();
	void		setreceptible(boolean); 	

	boolean		HandleReception(eventtype *, ClassSelection *); 
	void		AsciiReception(eventtype *, char *);

	/* Previewing Drag and Drops */

	name		DropPreviewLevel;
	void		setdroppreviewlevel(name);
	name		droppreviewlevel();
	void		DropPreview(eventtype *,ClassSelection *);
	void		DropTarget(eventtype *, ClassSelection *);
};

#ifndef _noPdBfixes_
extern "PostScript" {
  ClassCanvas /PDBFixes? known not {
    {   /PDBFixes? true def
	/PdBparentdescendant{ % canvas => null|canvas
		parentdescendant not { null } if
	} def
    } ClassCanvas send
  } if
};
#endif _noPdBfixes_

#endif
