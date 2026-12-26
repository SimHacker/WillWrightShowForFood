/****************************************************************************
 *
 * HISTORY
 * {2}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for V3 and beyond.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassMenu_
#define _ClassMenu_

#if (_OWNversion < 300)
#include "ClassBorderBag.h"
#include "ClassControl.h"

extern class ClassMenu : ClassBorderBag, ClassControl

#else			    /* Since V3, Menus are popup windows */
#include "ClassPopupWindow.h"

extern class ClassMenu : ClassPopupWindow

#endif
{
	/* Creation */

	void		NewInit(name placement);

	/* Choice Modes */

	void		setchoicemode(name);
	name		choicemode();

	/*Menu Items */

	void		setitemlist(any *);
	void		setlayoutparameters(any *);
	any		*layoutparameters();

	any		PARENT();
	any 		CURRENT();
	any		PREVIOUS();
	float		WIDTH(any);
	float		HEIGHT(any);
	Point		POSITION(name, any);

	/* Other Item methods */

	void		appenditem(any, any);
	void		deleteitem(int);
	void		insertitem(int, any, any);
	any		item(int);
	int		itemcount();
	any		*itemlist();
	void		replaceitem(int, any);

	/* Default Item */

	void		setdefault(int);
	int	       `default`();

	/* Labels */

	void		setlabel(any);
	any		label();
	void		setpinnedlabel(any);
	any		pinnedlabel();


	/* Pinned Menus */

	boolean	       `Pinnable?`;
	void		setpinnable(boolean);
	boolean	       `pinnable?`();
	void		pin(Point);
	boolean	       `pinned?`();
	void		unpin();

	/* Invoker Mechanism */

	any		invoker();

#if (_OWNversion_ >= 300)	/* V3 and above don't inherit ClassControl */
	/* Notification */

	void		setnotifier(any);
	any		notifier();

	/* Target interface */

	void		settarget(ClassObject *);
	void		cleartarget(ClassObject *);
	ClassObject	*target();
	any		*PdBsendtarget(any *, name);
#endif

	/* Menu Values */

	void		setvalue(int *);
	int		*value();

	/* Help facilities for menus */

	void		setitemhelpkeyword(int, char *);
	char		*itemhelpkeyword(int);

};


#ifndef	_noPdBfixes_
extern "PostScript" {
    ClassMenu /PDBFixes? known not {
	{
	    /PDBFixes? true def

	    /PdBsendtarget { % [arguments] /method => [results]
		[ 3 -1 roll aload pop
		  counttomark 2 add -1 roll 
		  sendtarget ]
	    } def
	} /doit ClassMenu send
  } if
};
#endif	_noPdBfixes_
#endif
