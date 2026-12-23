/*
 *	Header file for the abstract RootClass.  Until 3.0.1 only
 *	ClassObject had these methods; later on, every root class
 *	had them added by SystemClass, the default metaclass.
 *
 * HISTORY
 * {1}	29-Dec-91  Rafael Bracho (rxb) at home.
 * 	Created.
 */

#ifndef	_RootClass_
#define	_RootClass_

#include <news.h>

extern class SystemClass;		/* Break the circularity */

/*
 *  This class doesn't really exist in NeWS.
 */

extern class RootClass {
    /* "Template" for all classes:
    any		*ParentDictArray;	/* Inheritance array */
    dicttype	InstanceVars;

    /* General class enquiries */
    boolean	       `class?`();
    name		classname();
    RootClass	       *`class`();	    /* TNT : class */
#if (_OWNversion_ > 300)
    boolean	       `metaclass?`();
    name		metaclassname();
    class SystemClass  *metaclass();
#endif
    RootClass	      **subclasses();
    RootClass	      **superclasses();
    boolean	       `instanceof?`(RootClass *);
    boolean	       `descendentof?`(RootClass *); 
    boolean	       `understands?`(name);

    /* To compile methods and install or execute them */
    void		installmethod(name, any);
    void		doit(any, any);

    /* To deal with promotion of class to instance variables */
    void		promote(name, any); 
    boolean	       `promoted?`(name);
    void		unpromote(name);
    void	       `?promote`(name);    

    void		cleanoutclass();    /* Careful with this one */
};

#endif	_RootClass_
