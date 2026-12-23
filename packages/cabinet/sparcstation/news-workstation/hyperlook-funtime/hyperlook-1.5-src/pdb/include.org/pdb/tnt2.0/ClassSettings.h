/****************************************************************************
 * File:   tnt2.0/ClassSettings.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassSettings_
#define _ClassSettings_

#include <news.h>
#include "ClassItemGroup.h"
#include "ClassControl.h"

extern class ClassSettings : ClassItemGroup, ClassControl {

	/* Justification */

	void		setjustification(name);
	name		justification();

	/* Choices */

	void		setchoicemode(name);
	name		choicemode();
	boolean	       `chosen?`(int);

	/* Value of settings */

	void		setvalue(int *);
	int 	      * value();
};

#endif
