/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassNotice_
#define _ClassNotice_

#include "ClassPanel.h"
#include "ClassBaseWindow.h"
#include "ClassButtons.h"

extern	class ClassNotice : ClassPanel {

    /* Creation */

    void 		NewInit(ClassBaseWindow *);

    /* Setting the frozen application */

    void		setbasewindow(ClassBaseWindow *);
    ClassBaseWindow	*basewindow();

    /* Text in notices */

    void		settext(any);
    any			text();

    /* Buttons in notices */

    void		setbuttons(ClassButtons *);
    ClassButtons	*buttons();

    /* Invoking a notice */

    void		open(any);
    void		close();
};

#endif
