/****************************************************************************
 * File:   tnt2.0/ClassItemGroup.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassItemGroup_
#define _ClassItemGroup_

#include <news.h>
#include "ClassRegion.h"
#include "ClassLayout.h"

extern class ClassItemGroup : ClassRegion , ClassLayout{
		
	/* Creation */

	void		NewInit(name, any) ;

	/* Items */

	void		setitemlist(any *);

	/* altering the item group */

	void		appenditem(DisplayItem, any);
	void		deleteitem(int);
	void		insertitem(int, DisplayItem, any);
	void		replaceitem(int, DisplayItem);

	/* Querying the item group */

	DisplayItem	item(int);
	dicttype	Item(int);
	int		itemcount();
	DisplayItem   * itemlist();


	/* Geometry and Location of the Items */

	Rect		itembbox(int);
	Point		itemlocation(int);
	Dim		itemsize(int);
	boolean	       `pointitem?`(Dim, int);
	int		PdBpointtoitem(Dim);

	/* Painting Items */

	void		paintitem(int);
	void		PaintItem(dicttype);

	/* Item Size */

	boolean	       `FixedItemSize?`;
	void		setfixeditemsize(boolean);
	boolean	       `fixeditemsize?`();

	/* Validation */

	boolean	       `ItemListValid?`;
	void		ValidateItemList();
	void	       `ValidateItemList?`();

	/* Mouse tracking in items -- subclass responsibility methods */

	void		ItemStart(int);
	void		ItemStop(int);
	void		ItemMotion(int);
	void		ItemCancel(int);

	/* Help facilities */

	void		setitemhelpkeyword(int, char *);
	char	      * itemhelpkeyword(int);

	/* Item Creation - strict subclass responsibility methods */

	dicttype	NewItem(any);

};

#ifndef _noPdBfixes_
extern "PostScript" {
    ClassItemGroup /PDBFixes? known not {
	{
	    /PPDBFixes? true def
	    /PdBpointtoitem{ % x, y => index|-1
		pointtoitem not { -1 } if
	    } def
	} ClassItemGroup send
    } if
};
#endif _noPdBfixes_

#endif
