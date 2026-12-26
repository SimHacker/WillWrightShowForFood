/****************************************************************************
 *
 *	Simple text selection class.  It will override CanRenderAs() from
 *	ClassSelection to accept /ContentsPostScript, in addition to
 *	/ContentsAscii.
 *
 * HISTORY
 * {1}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  This is documented for the first time in the OWN3.0.1
 *	manuals but existed since TNT 3.0
 */

#if (_OWNversion_ >= 300) && ! defined(_ClassTextSelection_)
#define	_ClassTextSelection_

#include "ClassSelection.h"

extern class ClassTextSelection : ClassSelection {

    /*
     *	This dictionary is like CanRenderAs but contains those requests
     *  with side-effects, instead of values.  It has /DeleteContents
     *  and /Canvas (which doesn't have side effects but you don't want
     *  to create sticky windows by copying a /Canvas to the clipboard).
     *
     *  Note that AllRequests() will return ActionRequests and CanRenderAs.
     */
    dicttype		ActionRequests;
};

#endif	_ClassTextSelection_
