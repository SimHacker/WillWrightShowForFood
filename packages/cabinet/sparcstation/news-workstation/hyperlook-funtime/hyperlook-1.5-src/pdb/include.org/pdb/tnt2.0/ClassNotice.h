/****************************************************************************
 * File:   tnt2.0/ClassNotice.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassNotice_
#define _ClassNotice_

#include <news.h>
#include "ClassPanel.h"
#include "ClassBaseWindow.h"
#include "ClassButtons.h"

extern	class ClassNotice : ClassPanel {

  /* Creation */

  void 		NewInit(ClassBaseWindow *);

  /* Setting the frozen application */

  void		    setbasewindow(ClassBaseWindow *);
  ClassBaseWindow * basewindow();

  /* Text in notices */

  void		settext(any);
  any		text();

  /* Buttons in notices */

  void		  setbuttons(ClassButtons *);
  ClassButtons	* buttons();

  /* Invoking a notice */

  void		open(any);
  void		close();
};

#endif
