/****************************************************************************
 *
 * HISTORY
 * {2}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassControl_
#define _ClassControl_

#include "ClassObject.h"

extern class ClassControl : ClassObject {

	/* Control Values */

	void		setvalue(any);
	any		value();

	/* Notification and Previewing */

	void 		setnotifier(any);
	any		notifier();
	void 		setpreviewer(any);
	any		previewer();
	void		ExecuteNotifier(any, any);

#if (_OWNversion_ >= 300)
	/* Multi-click detection */

	int		ClickCount;
#endif

	/* Managing references between buttons and other objects */

	void		settarget(ClassObject *);
	void		cleartarget(ClassObject *);
	any		*PdBsendtarget(any *, name);
	ClassObject	*target();

	void		HandleObsoleteTarget(ClassObject *);
};

#ifndef	_noPdBfixes_
extern "PostScript" {
  ClassControl /PDBFixes? known not {
    {
        /PDBFixes? true def

	/PdBsendtarget { % [arguments] /method => [results]
		[ 3 -1 roll aload pop
		  counttomark 2 add -1 roll 
		  sendtarget ]
	} def
    } /doit ClassControl send
  } if
};
#endif	_noPdBfixes_
#endif
