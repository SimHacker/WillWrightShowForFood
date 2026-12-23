/****************************************************************************
 * File:   tnt2.0/ClassRegion.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassRegion_
#define _ClassRegion_

#include <news.h>
#include "ClassFramebuffer.h"
#include "ClassDrawable.h"

extern class ClassRegion : ClassDrawable {
	
	/* Creation */
	ClassRegion	*NewInit(any);


	float		Width;
	float		Height;

	/* Mouse tracking */

	void		TrackStart(eventtype *);
  	void		TrackStop(eventtype *event);
  	void		TrackMotion(eventtype *);
  	void		TrackCancel(eventtype *);

	/* Miscellaneous */

	boolean	       `pointinregion?`;
	ClassEventMgr * eventmgr();

};

#endif
