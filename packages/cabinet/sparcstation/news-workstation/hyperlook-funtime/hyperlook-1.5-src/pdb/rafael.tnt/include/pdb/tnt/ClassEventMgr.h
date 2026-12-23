/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Added an entry for the Global Event Manager (GEM).
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassEventMgr_
#define _ClassEventMgr_

#include "ClassObject.h"

extern class  ClassEventMgr : ClassObject, processtype {

  /* Creation */

  ClassEventMgr	*NewObject();

  /* Error handling in event managers */

  boolean      `Robust?`;
  boolean      `robust?`();
  void		setrobust(boolean);
  void		HandleError();

  /* Changing event managers for execution and sends */

  void		callmanager(any);
  void		sendmanager(any *);


};

extern ClassEventMgr *GlobalEventMgr;

#endif
