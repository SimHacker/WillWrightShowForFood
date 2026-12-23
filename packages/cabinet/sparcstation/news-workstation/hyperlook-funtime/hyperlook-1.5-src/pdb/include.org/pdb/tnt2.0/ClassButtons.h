/****************************************************************************
 * File:   tnt2.0/ClassButtons.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassButtons_
#define _ClassButtons_

#include <news.h>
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
