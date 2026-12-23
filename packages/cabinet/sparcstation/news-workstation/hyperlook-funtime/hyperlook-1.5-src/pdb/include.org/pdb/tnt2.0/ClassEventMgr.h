/****************************************************************************
 * File:   tnt2.0/ClassEventMgr.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassEventMgr_
#define _ClassEventMgr_

#include <news.h>
#include "ClassObject.h"

extern class  ClassEventMgr : ClassObject, processtype {

  /* Creation */

  ClassEventMgr	* NewObject();

  /* Error handling in event managers */

  boolean      `Robust?`;
  boolean      `robust?`();
  void		setrobust(boolean);
  void		HandleError();

  /* Changing event managers for execution and sends */

  void		callmanager(any);
  void		sendmanager(any *);


};

#endif
