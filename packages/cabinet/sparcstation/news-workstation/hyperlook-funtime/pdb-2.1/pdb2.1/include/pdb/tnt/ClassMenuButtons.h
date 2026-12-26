/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassMenuButtons_
#define _ClassMenuButtons_

#include "ClassButtons.h"

extern class ClassMenuButtons : ClassButtons {

	void		setmenudirection(int, name);
	name		menudirection(int);
	name		setmenu(int, class ClassMenu *);
	class ClassMenu	*menu(int);

};

#endif
