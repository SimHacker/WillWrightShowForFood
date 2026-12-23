/****************************************************************************
 *
 *	ClassInterest is the father of all services.  It has never been
 *	documented since it belongs to the "basement" of TNT.
 *	Nonetheless, this is an important class sometimes needed and
 *	chances are that these interfaces won't change.
 *
 *	ClassNotifyInterest depicts interests which trigger others, like
 *	focus or keyboard management.  These are synchronous events.
 *	ClassNotifyInterest is the father of ClassKeyService, which is
 *	documented in ClassKeyboard.h.
 *
 *	ClassDependentInterest are interests activated by a Notify interest.
 *	It is not expressed until activated.
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Fixed some errors in this file.  Added more classes.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassInterest
#define _ClassInterest

#include "ClassObject.h"

extern class  ClassInterest : ClassObject, eventtype {

    /* Creation */

    ClassInterest	*NewObject();
    void		NewInit(canvastype *, any, any);

    /* Interests */

    boolean		`Active?`();
    void          	activate(eventtype *);
    void		deactivate();
    void		addclient(canvastype *);
    void		removeclient(canvastype *);

};


extern class ClassNotifyInterest;	    /* Forward reference */

extern class ClassDependentInterest : ClassInterest {

    /* Notifier interest */

    ClassNotifyInterest	*NotifyInterest;

    /* Dependencies */

    void		adddependency(any, ClassNotifyInterest *);
    void		removedependency();
};


extern class ClassNotifyInterest : ClassInterest {

    /* Dependents */

    ClassDependentInterest  *DepCreate(any, canvastype *, any, any);
    void		    AddDependent(any, ClassDependentInterest *);
    void		    RemoveDependent(any);	/* may be the event */
    ClassDependentInterest  *PdBFindDependent(any);
    void		    ActivateDependents(eventtype *);
    void		    DeactivateDependents();

    /* Affect all dependents */

    boolean		    `Triggered?`;
    boolean		    `triggered?`();
    void		    trigger(eventtype *);
    void		    untrigger(eventtype *);

};

#ifndef	_noPdBfixes_
extern "PostScript" {
    ClassNotifyInterest /PDBFixes? known not {
	{
	    /PDBFixes? true def
	    /PdBFindDependent {	% value => Dependent
		/FindDependent self send not {null} if
	    } def
	} /doit ClassNotifyInterest send
    } if
};
#endif	_noPdBfixes_
#endif
