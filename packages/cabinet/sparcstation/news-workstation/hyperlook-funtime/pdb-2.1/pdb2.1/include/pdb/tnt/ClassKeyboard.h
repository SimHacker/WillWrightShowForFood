/****************************************************************************
 *
 *	The class implementing the keyboard actions.  Included is a
 *	stub for ClassKeyService so one can add a suite to the
 *	KeyService.  This is NOT the complete definition, however.
 *
 * HISTORY
 * {1}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  This class was documented in the OWN3.0.1 manual.  I'm
 * 	documenting the TNT 3.0 version as well (the TNT 2.0 was too
 *	different due to the keyboard rewrite done in OWNV3).
 */

#if (_OWNversion_ > 300) && ! defined(_ClassKeyboard_)
#define	_ClassKeyboard_

#include "ClassObject.h"
#include "ClassInterest.h"

typedef dicttype KeyMap;
typedef int KeyCode, KeySym;
typedef struct KeySuite KeySuite;

struct KeySuite {
    KeyMap	*KeyMaps;
    dicttype	ShiftDict;
};

extern class ClassKeyboard : ClassObject {

    void		buildkeydict(dicttype, any *);
    void		addnotifier(ClassObject *, name);
    void		removenotifier(ClassObject *);
    KeyMap		buildmap(any);	    /* arg: dict, name */
    KeySuite		buildsuite(any);    /* arg: dict, name */
    KeyCode		keyforsymbol(any);  /* arg: name, int, char, string */
    boolean		PdBmodifierdown(eventtype, any);

#if (_OWNversion_ > 300)
    any			LockingKey(int);    /* return used by KeyService */
    KeySym		xkeysym(any);	    /* arg: name, int, char, string */
#endif

};

/* Incomplete definition for the KeyService (needed to add suites) */
extern class ClassKeyService : ClassNotifyInterest {
    void		addsuite(name, KeySuite);
};

extern ClassKeyService *KeyService;	/* The global key service */

#ifndef	_noPdBfixes_
extern "PostScript" {
    ClassKeyboard /PDBFixes? known not {
	{
	    /PDBFixes? true def
	    /PdBmodifierdown {	% event key | event [key ...] => boolean
		modifierdown? exch pop
	    } def
	} /doit ClassKeyboard send
    } if
};
#endif	_noPdBfixes_

#endif	_ClassKeyboard_
