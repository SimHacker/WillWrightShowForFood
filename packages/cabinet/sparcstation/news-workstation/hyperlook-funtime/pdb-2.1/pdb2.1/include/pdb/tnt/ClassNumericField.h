/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef	_ClassNumericField_
#define _ClassNumericField_

#include "ClassTextField.h"

extern class ClassNumericField : ClassTextField {

	/* NumericField Values */

	void 	setvalue(float);
	float	value();
	void	setrange(Range);
	Range	range();
	void	setdelta(float);
	float	delta();
	void	increment();
	void	decrement();

	/* NumericField Granularity */

	any	Normalizer;
	void	setnormalizer(any);
	any	normalizer();
};

#endif
