/****************************************************************************
 * File:   tnt2.0/ClassScrollList.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassScrollList_
#define _ClassScrollList_

#include <news.h>
#include "ClassCanvas.h"
#include "ClassControl.h"
#include "ClassVScrollbar.h"

extern class  ClassScrollList : ClassCanvas, ClassControl {


	/* Items */

	void		setitemlist(DisplayItem *);
	DisplayItem   * itemlist();
	DisplayItem	item(int);
	int		itemcount();
	void		insertitem(int, DisplayItem);
	void		replaceitem(int, DisplayItem);
	void		deleteitem(int);
	void		appenditem(DisplayItem);
	boolean	       `itemvisible?`(int);

	/* Choices */

	void		setchoicemode(name);
	name		choicemode();
	void		locatechoice();
	void		clearchoice();
	boolean	       `chosen?`(int);
	void		setvalue(int *);
	int	      * value();


	/* Scrolling and Scrollbars */

	void		setscrollbar(ClassVScrollbar *);
	void		scroll(int, ClassVScrollbar *);
	void		scrolltohere(int);

	/* List Geometry */

	int		rows();
	float		heightfromrows(int);
	void		setrowgap(float);
	float		rowgap();
};

#endif
