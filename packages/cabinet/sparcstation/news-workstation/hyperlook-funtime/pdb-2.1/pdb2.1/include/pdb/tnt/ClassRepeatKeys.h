/****************************************************************************
 *
 *	The class implementing the keyboard repeating keys.
 *
 * HISTORY
 * {1}	23-May-92  Rafael Bracho (rxb) at home.
 *	Created.  This was always available, although not documented
 *	till OWN3.0.1.  It's not of much use in TNT 2.0 because I
 *	didn't document the old ClassKeyboard.
 */

#ifndef	_ClassRepeatKeys_
#define	_ClassRepeatKeys_

#include "ClassKeyboard.h"		/* Uses some typedef's from here */

extern class ClassRepeatKeys : ClassObject {

    void		setrepetition(boolean);
    boolean		repetition();
    void		allowrepeat(KeyCode);
    void		inhibitrepeat(KeyCode);
    boolean		`repeats?`(KeyCode);
    void		setinterval(TimeVal);
    TimeVal		interval();
    void		setthreshold(TimeVal);
    TimeVal		threshold();

};

#endif	_ClassRepeatKeys_


