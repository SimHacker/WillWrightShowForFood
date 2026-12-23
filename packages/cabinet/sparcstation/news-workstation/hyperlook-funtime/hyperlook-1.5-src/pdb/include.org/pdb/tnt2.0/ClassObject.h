/****************************************************************************
 * File:   tnt2.0/ClassObject.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassObject_
#define _ClassObject_

#include <news.h>
#include <ambiguous.h>

/* Used in ClassSelection and ClassHGauge */
struct Range {
	float minimum;
	float maximum;
};

typedef struct Range Range;

extern class ClassObject {

	/* Class Variables */

   	name		ObjectName;

	/* Methods */
	void		NewInit();
	ClassObject	* NewObject();

	void		destroy();
	void		obsolete();
	void		cleanoutclass();
	void		doit(any, any);
	void		installmethod(name, any);
	void		promote(name, any); 
	boolean	       `promoted?`(name);
	void		unpromote(name);
	void	       `?promote`(name);

   	name	       `name`();
	void		setname(name);
	boolean	       `named?`();
	
	/* Class creation */


	/* Class enquiries */

	boolean	       `class?`();
	name		classname();
	ClassObject  * `class`();		/* TNT : class */
	ClassObject  ** superclasses();
	ClassObject  ** subclasses();
	boolean	       `instanceof?`(ClassObject *); 
	boolean	       `descendentof?`(ClassObject *); 
	boolean	       `understands?`(name);
	ClassObject   * topmostinstance();
	ClassObject   * topmostdescendant();
	void		sendtopmost(any, any);

	/* Property Management */

   	dicttype	Properties;
   	void		setproperty(name key, any value);
   	any		property(name value);
	any	       `property?`(any key, any value); 
	dicttype	properties();
};

#endif
