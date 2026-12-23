/****************************************************************************
 * File:   tnt2.0/ClassLayout.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassLayout_
#define _ClassLayout_

#include <news.h>
#include "ClassObject.h"

struct XYGaps{
	float horiz_gap;
	float vertical_gap;
};

typedef struct XYGaps XYGaps;

extern class ClassLayout : ClassObject {

	/* Geometry */

	Dim	minsize();
	Dim	preferredsize();

	/* Layout */

	void	Layout();
	void	setlayoutparameters(any *);
	any 	CURRENT();
	float	HEIGHT(any);
	any	PARENT();
	Point	POSITION(name, any);
	any	PREVIOUS();
	float	WIDTH(any);
	any   * layoutparameters();
	void	setgaps(XYGaps);
	XYGaps	gaps();


	/* Subclass Responsibility Procedures */

	Dim	CellSize();
	any   * List();
	void	Move(float, float, any);
	Dim	Size(any);
	Point	Location(any);
	Point	ResolveOffset(ClassObject *,name);
	any	ResolveReference(any);

};

#endif
