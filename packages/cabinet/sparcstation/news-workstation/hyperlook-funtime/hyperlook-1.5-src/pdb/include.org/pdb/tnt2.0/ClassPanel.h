/****************************************************************************
 * File:   tnt2.0/ClassPanel.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassPanel_
#define _ClassPanel_

#include <news.h>
#include "ClassLayout.h"
#include "ClassBag.h"

extern class ClassPanel : ClassBag , ClassLayout{

	/* Creation */

	void 	NewInit(any);

	/* Panel Clients */

	void	addclient(name, ClassObject *, any *);

	
};

#endif
