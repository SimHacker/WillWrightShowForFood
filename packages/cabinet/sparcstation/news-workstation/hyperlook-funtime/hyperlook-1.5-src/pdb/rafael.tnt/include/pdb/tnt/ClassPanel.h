/****************************************************************************
 *
 * HISTORY
 * {2}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Added internationalization for OpenWindows 3.0.1
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassPanel_
#define _ClassPanel_

#include "ClassLayout.h"
#include "ClassBag.h"

extern class ClassPanel : ClassBag, ClassLayout {

	/* Creation */

	void		NewInit(any);

	/* Panel Clients */

	void		addclient(name, ClassObject *, any *);

#if (_OWNversion_ > 300)

	/* Dynamically adjusting clients, for internationalization */

	void		adjustclients(any *);

	/* Panel Borders */

	boolean		`Bordered?`;
	void		setbordered(boolean);
	boolean		`bordered?`();
	void		`PaintBorder?`();

#endif

};

#endif
