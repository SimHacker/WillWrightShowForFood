/****************************************************************************
 * File:   tnt2.0/ClassWindow.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassWindow_
#define _ClassWindow_

#include <news.h>
#include "ClassBorderBag.h"

struct Footer {
	DisplayItem	left;
	DisplayItem	right;
};
typedef struct Footer Footer;

extern class ClassWindow : ClassBorderBag {

	/* Creation and Initialization */

	void 		NewInit(any);
	void		setattribute(name, boolean);
	boolean		attribute(name);

	/* Label and footers */

	void 		setlabel(DisplayItem);
	DisplayItem	label();
	void 		setfooter(Footer);
	Footer		footer();

	/* Painting */

	void		flashframe();
	void		paintwindow();
	fonttype	FooterFont;

	/* freezing windows */

 	boolean	       `Freezable?`;
	dicttype	FreezeFilter;

	/* Window Placement */

	void 		place();
	ClassWindow   * SubWindows;
	ClassWindow   * subwindows();
	void		addsubwindow(ClassWindow *);
	void		removesubwindow(ClassWindow *);
	void		opensubwindows();
	void		closesubwindows();
	ClassWindow   * SuperWindow();
	ClassWindow   * RootWindow();

	/* Viewing States */

	void		open();
	void		close();
	boolean	       `opened?`();
	void		toggleopened();
	void		pin();
	boolean	       `pinned?`();
	void		togglepinned();
	void		unpin();
	void		zoom();
	void	       `zoomed?`();
	void		togglezoomed();
	void		unzoom();

	/* Miscellaneous */

	void		QuitFromUser(any);
};

#endif
