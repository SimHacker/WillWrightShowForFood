/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassButtons_
#define _ClassButtons_

#include "ClassItemGroup.h"
#include "ClassControl.h"

extern class ClassButtons : ClassItemGroup , ClassControl {

	/* Abbreviated Buttons */

	void	 setabbreviated(int, boolean);
	boolean	`abbreviated?`(int);

	/* Default */

	void	 setdefault(int);
	int	`default`();

	/* Justification */

	void	 setjustification(name);
	name	 justification();

	/* Notification */

	void	 setitemnotifier(int, any);
	any	 itemnotifier(int);

};

#endif
