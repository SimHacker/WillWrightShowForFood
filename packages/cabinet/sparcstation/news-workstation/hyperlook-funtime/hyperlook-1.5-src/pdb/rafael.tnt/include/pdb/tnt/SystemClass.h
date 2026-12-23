/*
 *	Header file for the default MetaClass, the mother of all
 *	classes in OpenWindows V3.0.1 and later.
 *
 * HISTORY
 * {1}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  I pulled it out of RootClass.h where it shouldn't
 *	 have been anyway.
 */

#if (_OWNversion_ > 300) && ! defined(_SystemClass_)
#define	_SystemClass_

#include "RootClass.h"

/*
 *  This class does exist in NeWS.  It's the main metaclass, mother
 *  of all classes.
 */

extern class SystemClass : RootClass {
    /* Methods called by classbegin/classend */
    RootClass	*newclass();
    RootClass	*renewclass(RootClass *);
    RootClass	*initclass(nametype, arraytype, dicttype, RootClass *);
    void	compileclass(RootClass *);
    
    RootClass	*emptyclass(RootClass *);   /* Careful with this one */

    void	destroyclass(RootClass *);  /* Removes it from the system */

    /*
     * Internal methods used by initclass().  The second argument is the
     * class we're initializing.  It's also returned by the functions.
     * Subclassers, please use with care.
     */
    RootClass	*SetAncestry(arraytype, RootClass *);
    RootClass	*AddInstanceVars(dicttype, RootClass *);
};

#endif	_SystemClass_
