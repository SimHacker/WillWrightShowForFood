/****************************************************************************
 * File:   tnt2.0/ClassBaseWindow.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassBaseWindow_
#define _ClassBaseWindow_

#include <news.h>
#include "ClassWindow.h"

extern class ClassBaseWindow : ClassWindow {

	/* Base Window Icons */

	fonttype		IconFont;
	Dim				IconSize();
	void			seticonimage(DisplayItem);
	DisplayItem		iconimage();
	void			seticonlabel(DisplayItem);
	DisplayItem		iconlabel();

	/* Painting */

	void			Paint();
};


#endif
