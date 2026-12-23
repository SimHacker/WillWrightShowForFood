/****************************************************************************
 * File:   tnt2.0/ClassSelection.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassSelection_
#define _ClassSelection_

#include <news.h>
#include "ClassObject.h"


extern class ClassSelection : ClassObject {

	/* Retrieving selection values */

	any		PdBquery(name);
	dicttype	request(dicttype);

	/* Making selections */

	void		NewInit(any, any);
	void		setselection();
	void		unsetselection();
	void		Deslect();

	/* Responding to selection requests */	

	any		SingleRequest(any, name);

	/* utilities */

	int		ComputeNamedPosition(int,int,int, name);
	float		computepin(int,int,int);
	Range		computerange(int,int,int);

	dicttype	CanRenderAs;
	void		PdBsendtocanvas(ClassObject *,any);
	void		clearselection(name);
};

#ifndef _noPdBfixes_
extern "PostScript" {
ClassSelection begin
  ClassSelection /PDBFixes? known not {

        /PDBFixes? true def

	/PdBquery { % name
		query not { null} if
	} def
	/PdBsendtocanvas { % canvas bool
		 dup null eq {pop} if sendtocanvas
	} def
  } if
end
};
#endif _noPdBfixes_
#endif
