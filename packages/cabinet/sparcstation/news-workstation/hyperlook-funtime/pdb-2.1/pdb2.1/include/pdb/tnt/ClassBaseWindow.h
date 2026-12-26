/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Added the 3.0 command line arguments.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassBaseWindow_
#define _ClassBaseWindow_

#include "ClassWindow.h"

extern class ClassBaseWindow : ClassWindow {

	/* Base Window Icons */

	fonttype		IconFont;
	Dim			IconSize();
	void			seticonimage(DisplayItem);
	DisplayItem		iconimage();
	void			seticonlabel(DisplayItem);
	DisplayItem		iconlabel();

#if (_OWNversion_ >= 300)

	/* Registering Command Line Arguments */

	void			setclientargs(any);	/* string or proc */
#endif
};

#endif
