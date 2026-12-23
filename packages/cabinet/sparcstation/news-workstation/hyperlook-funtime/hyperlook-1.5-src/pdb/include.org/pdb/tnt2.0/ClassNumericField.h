/****************************************************************************
 * File:   tnt2.0/ClassNumericField.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef	_ClassNumericField_
#define _ClassNumericField_

#include <news.h>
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
