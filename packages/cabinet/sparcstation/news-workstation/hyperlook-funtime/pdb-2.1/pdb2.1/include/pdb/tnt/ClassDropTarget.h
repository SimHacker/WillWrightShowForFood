/****************************************************************************
 *
 * HISTORY
 * {1}	16-May-92  Rafael Bracho (rxb) at home.
 *	Created for TNT 3.0 and above.
 */ 

#if (_OWNversion >= 300) && ! defined(_ClassDropTarget_)
#define	_ClassDropTarget_

#include "ClassCanvas.h"
#include "ClassSelection.h"

extern class ClassDropTarget : ClassCanvas {

    ClassSelection	*selection();
    void		setselection(ClassSelection *);
    void		clearselection();

    /* Subclass responsibility (there are others, see TNT doc) */

    boolean		notifier(eventtype *, ClassSelection *);
    void		PaintImage();

};

#endif	_ClassDropTarget_
