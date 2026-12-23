/****************************************************************************
 *	Header file for TNT's ClassObject
 *
 * HISTORY
 * {2}	29-Dec-91  Rafael Bracho (rxb) at home.
 * 	Modified for TNT 3.0 adding dependency on abstract RootClass
 *	and Metaclasses for OWN 3.0.1.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassObject_
#define _ClassObject_

#include "RootClass.h"

/* Used in ClassSelection and ClassHGauge */
struct Range {
	float minimum;
	float maximum;
};
typedef struct Range Range;

/* For wire clients */
struct	WireClient {
	dicttype    tagdict;
	int	    tok;
	processtype *proc;
};
typedef	struct WireClient WireClient;

/*
 * SubClassResponsibility may be used to define a function that
 * MUST be implemented in a subclass.  An undefined error will result
 * if this is not the case.  By convention, the argument is the name
 * of the method that should cause the error.  For example:
 *
 *	void foo()
 *	{
 *	    SubClassResponsibility(/foo);
 *	}
 */

operator void SubClassResponsibility();
operator void SubClassResponsibility(nametype);

/*
 *  This is the root of all INSTANTIATABLE objects, ClassObject.
 *
 *  In OpenWindows V3.0.1 and later, every parent-less class is
 *  given a set of methods, defined in the pseudo-class RootClass
 *  below.  For prior versions of V3.0.1, only ClassObject has
 *  those methods.
 */

extern class ClassObject : RootClass {

	/* Object creation and destruction */
	void		NewInit();	    /* Note: PdB figures out /new */
	ClassObject	*NewObject();
	ClassObject	*NewMagic(dicttype);
	void		destroy();
	void		obsolete();

	/* Object naming */
   	name		ObjectName;
   	name	       `name`();
	void		setname(name);
	boolean	       `named?`();

#if (_OWNversion_ < 300)
	/* Class enquiries */
	ClassObject	*topmostinstance();
	ClassObject	*topmostdescendant();
	void		sendtopmost(any, any);
#endif
	
	/* Property management */
   	dicttype	Properties;
   	void		setproperty(name key, any value);
   	any		property(name value);
	any	       `?property`(any key, any value); 
	dicttype	properties();

#if (_OWNversion_ >= 300)
	/* Wire communication */
	dicttype	wireTags;
	int		wireToken;
	processtype	*wireProcess;
	processtype	*wireSyncProc;
	arraytype	wireReturnValue;
	void		setwireclient(WireClient);
	WireClient	wireclient();
	void		clearwireclient();
	void		wireresume(any *);
#if (_OWNversion_ > 300)
	void		WireSend(any *, name);
	any		*WireSendSync(any *, name);
#endif
#endif

};

#endif
