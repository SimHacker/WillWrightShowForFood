/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassBag_
#define _ClassBag_

#include "ClassCanvas.h"

extern class ClassBag : ClassCanvas {

    /* Bag clients */

    void		addclient(any, ClassObject *);
    ClassDrawable	*PdBclient(any );
    int			clientcount();
    ClassDrawable	**clientlist();
    int			regionclientcount();
    class ClassRegion	**regionclientlist();
    ClassDrawable	*PdBremoveclient(any);

    /* Miscellaneous */

    void		layout();

    /* Subclasser methods */

    void		Layout();
};

#ifndef	_noPdBfixes_
extern "PostScript" {
  ClassBag /PDBFixes? known not {
    {   /PDBFixes? true def
	/PdBclient { % name => client | null
		 client self send not { null } if
	} def
	/PdBremoveclient { % name => oldclient | null
		removeclient self send not { null } if
	} def
    } /doit ClassBag send
  }if
};
#endif	_noPdBfixes_
#endif

