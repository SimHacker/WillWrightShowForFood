/****************************************************************************
 *
 * HISTORY
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassRegion_
#define _ClassRegion_

#include "ClassFramebuffer.h"
#include "ClassDrawable.h"

extern class ClassRegion : ClassDrawable {
	
	/* Creation */
	ClassRegion	*NewObject(canvastype *);


	float		Width;
	float		Height;

	/* Mouse tracking */

	void		TrackStart(eventtype *);
  	void		TrackStop(eventtype *event);
  	void		TrackMotion(eventtype *);
  	void		TrackCancel(eventtype *);

	/* Miscellaneous */

	boolean	       `pointinregion?`;
	ClassEventMgr	*eventmgr();

};

#endif
