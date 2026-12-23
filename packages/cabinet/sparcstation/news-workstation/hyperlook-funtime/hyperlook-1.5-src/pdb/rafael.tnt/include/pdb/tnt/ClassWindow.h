/****************************************************************************
 *
 * HISTORY
 * {2}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Fixed some typos from the TNT 2.0 manual.
 * 
 * {1}	May 1991  Cathy Waite & Tim Niblett, Turing Institute
 *	Created for tnt2.0.
 */ 

#ifndef _ClassWindow_
#define _ClassWindow_

#include "ClassBorderBag.h"

struct Footer {
	DisplayItem	left;
	DisplayItem	right;
};
typedef struct Footer Footer;

extern class ClassWindow : ClassBorderBag {

	/* Window Attributes */

	boolean		`Close?`;
	boolean		`Footer?`;
	boolean		`Label?`;
	boolean		`Pin?`;
	boolean		`Reshape?`;

	/* Creation and Initialization */

	void 		NewInit(any);	    /* The client */
	void		setattribute(name, boolean);
	boolean		attribute(name);

	/* Label and footers */

	void 		setlabel(DisplayItem);
	DisplayItem	label();
	void 		setfooter(Footer);
	Footer		footer();

	/* Painting */

	void		flashwindow();
	void		paintwindow();
	fonttype	FooterFont;

	/* freezing windows */

 	boolean		`Freezable?`;
	dicttype	FreezeFilter;

	/* Window Placement */

	void 		place();

	/* SubWindows */

	ClassWindow	*SubWindows;
	ClassWindow	*subwindows();
	void		addsubwindow(ClassWindow *);
	void		removesubwindow(ClassWindow *);
	void		opensubwindows();
	void		closesubwindows();
	ClassWindow	*SuperWindow();
	ClassWindow	*RootWindow();

	/* Viewing States */

	void		open();
	void		close();
	boolean		`opened?`();
	void		toggleopened();
	void		pin();
	boolean		`pinned?`();
	void		togglepinned();
	void		unpin();
	void		zoom();
	void		`zoomed?`();
	void		togglezoomed();
	void		unzoom();

	/* Miscellaneous */

	void		QuitFromUser(any);
};

#endif
