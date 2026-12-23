/****************************************************************************
 * File:   tnt2.0/ClassControl.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassControl_
#define _ClassControl_

#include <news.h>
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

	/* Managing references between buttons and other objects */

	void		settarget(ClassObject *);
	void		cleartarget(ClassObject *);
	any	      * PdBsendtarget(any *, name);
	ClassObject   * target();

	void		HandleObsoleteTarget(ClassObject *);
};

#ifndef _noPdBfixes_
extern "PostScript" {
ClassControl begin
  ClassControl /PDBFixes? known not {

        /PDBFixes? true def

	/PdBsendtarget { % [arguments] /method => [results]
		[ 3 -1 roll aload pop
		  counttomark 2 add -1 roll 
		  sendtarget ]
	} def
  } if
end
};
#endif _noPdBfixes_

#endif
