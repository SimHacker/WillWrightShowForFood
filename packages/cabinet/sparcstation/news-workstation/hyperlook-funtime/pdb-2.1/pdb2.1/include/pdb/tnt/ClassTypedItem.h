/****************************************************************************
 *
 *	One of the classes for Hierarchical Scrolling Lists.
 *
 * HISTORY
 * {1}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  This is a new class for TNT 3.0 and beyond.
 * 
 */

#if (_OWNversion_ >= 300) && ! defined(_ClassTypedItem_)
#define	_ClassTypedItem_

#include "ClassDrawable.h"

extern class ClassTypedItem : ClassDrawable {

    void		NewInit(char *);

    DisplayItem		maketypeddispitem(DisplayItem);

};

#endif	_ClassTypedItem_

