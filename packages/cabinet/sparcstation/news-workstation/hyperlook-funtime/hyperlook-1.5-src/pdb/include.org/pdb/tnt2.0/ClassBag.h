/****************************************************************************
 * File:   tnt2.0/ClassBag.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassBag_
#define _ClassBag_

#include <news.h>
#include "ClassCanvas.h"

extern class ClassBag : ClassCanvas {
    
    /* Bag clients */
    
    void		addclient(any , ClassObject *);
    ClassDrawable     * PdBclient(any );
    int			clientcount();
    ClassDrawable    ** clientlist();
    int			regionclientcount();
    ClassDrawable    ** regionclientlist();
    ClassDrawable     * PdBremoveclient(any );
    
    /* Miscellaneous */
    
    void		layout();
    
    /* Subclasser methods */
    
    void		Layout();
};

#ifndef _noPdBfixes_
extern "PostScript" {
  ClassBag /PDBFixes? known not {
    {   /PDBFixes? true def
	/PdBclient { % name => client | null
		 client self send not { null } if
	} def
	/PdBremoveclient { % name => oldclient | null
		removeclient self send not { null } if
	} def
    } ClassBag send
  }if
};
#endif _noPdBfixes_

#endif

