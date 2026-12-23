/****************************************************************************
 * File:   tnt2.0/ClassMenuButtons.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassMenuButtons_
#define _ClassMenuButtons_

#include <news.h>
#include "ClassButtons.h"
#include "ClassMenu.h"

extern class ClassMenuButtons : ClassButtons {

	void		setmenudirection(int, name);
	name		menudirection(int);
	name		setmenu(int, ClassMenu *);
	ClassMenu     * menu(int);
};

#endif
