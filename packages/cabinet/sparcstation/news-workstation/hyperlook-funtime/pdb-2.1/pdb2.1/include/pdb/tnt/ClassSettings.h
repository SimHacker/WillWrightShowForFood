/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassSettings_
#define _ClassSettings_

#include "ClassItemGroup.h"
#include "ClassControl.h"

extern class ClassSettings : ClassItemGroup, ClassControl {

	/* Justification: /Left or /Centered */

	void		setjustification(name);
	name		justification();

	/* Choices: /Exclusive, /NonExclusive or /ExclusiveVariation */

	void		setchoicemode(name);
	name		choicemode();
	boolean		`chosen?`(int);

	/* Value of settings */

	void		setvalue(int *);
	int		*value();
};

#endif
