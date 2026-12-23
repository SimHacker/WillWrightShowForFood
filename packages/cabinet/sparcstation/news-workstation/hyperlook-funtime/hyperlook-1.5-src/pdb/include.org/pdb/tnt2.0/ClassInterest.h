/****************************************************************************
 * File:   tnt2.0/ClassInterest.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassInterest
#define _ClassInterest

#include <news.h>
#include "ClassObject.h"

extern class  ClassInterest : ClassObject, eventtype {

  /* Creation */

  ClassInterest	* NewObject();

  /* Interests */

  boolean	`Active?`();
  void      	activate(eventtype *);
  void		deactivate();
  void		addclient(canvastype *);
  void		removeclient(canvastype *);

  /* Changing event managers for execution and sends */

  void		callmanager(any);
  void		sendmanager(any *);


};

#endif
