/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0 and beyond.  Added the ClassStringSelection
 *	and getselection utilities.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassSelection_
#define _ClassSelection_

#include "ClassObject.h"

extern class ClassSelection : ClassObject {

	/* Retrieving selection values */

	any		PdBquery(name);
	dicttype	request(dicttype);

	/* To transfer a selection (in your HandleReception method */

	void		begintransfer(ClassObject *);
	void		endtransfer(boolean);
#if (_OWNversion_ >= 300)
	any		*PdBsendtarget(any *, name);
#endif

	/* SubClassing: Creation */

	void		NewInit(any, any);

	/* SubClassing: Selection Variables */

	boolean		`AcknowledgeDrop?`;
	boolean		`DeleteSource?`;
	ClassObject	*Holder;
	boolean		`ToggleSelected?`;
	name		InsertionPoint;
	int		Level;
	boolean		`PendingDelete?`;
	any		Pin;
	any		Rank;	    /* should be name for X11 selections */
	boolean		`Registered?`;
	boolean		`SelectResult?`;
	name		Style;
	TimeVal		Time;	    /* helps resolve X11 race conditions */
	boolean		`Transient?`;

	/* SubClassing: Registering and unregistering selections */

	void		setselection();
	void		unsetselection();
	void		Deslect();

	/* SubClassing: Responding to selection requests */	

	any		SingleRequest(any, name);

#if (_OWNversion_ >= 300)
	/* Drag and Drop Animation */

	name		DragCursorType;	    /* /Boxed or /SourceImage */
	void		setdragimage(canvastype *, canvastype *);

	cursortype	*InsertMoveCursor;
	cursortype	*InsertCopyCursor;
	cursortype	*ReplaceMoveCursor;
	cursortype	*ReplaceCopyCursor;
	cursortype	*NeutralMoveCursor;
	cursortype	*NeutralCopyCursor;
	cursortype	*InvalidMoveCursor;
	cursortype	*InvalidCopyCursor;
#endif

	/* SubClassing: Copying selections */

	dicttype	CanRenderAs;
	ClassSelection	*CopySelection(any);
#if (_OWNversion_ >= 300)
	dicttype	AllRequests;	    /* equiv to ICCCM's TARGETS */
#endif

	/* Utility Methods */

	int		ComputeNamedPosition(int, int, int, name);
	float		computepin(int, int, int);
	Range		computerange(int, int, int);
	void		PdBsendtocanvas(ClassObject *, any);
	void		clearselection(name);

};

/* Utility class for string selections, responds to /ContentsAscii only */

extern class ClassStringSelection : ClassSelection {
	void		NewInit(char *);
};

/* This is an important utility to get selections from the clipboard */

extern ClassSelection	*getselection(name);


#ifndef _noPdBfixes_
extern "PostScript" {
    ClassSelection /PDBFixes? known not {
	{
	    /PDBFixes? true def

	    /PdBquery { % name
		query not { null} if
	    } def
	    /PdBsendtarget { % [arguments] /method => [results]
		[ 3 -1 roll aload pop
		  counttomark 2 add -1 roll 
		  sendtarget ]
	    } def
	    /PdBsendtocanvas { % canvas bool
		 dup null eq {pop} if sendtocanvas
	    } def
	} /doit ClassSelection send
  } if
};
#endif _noPdBfixes_
#endif
