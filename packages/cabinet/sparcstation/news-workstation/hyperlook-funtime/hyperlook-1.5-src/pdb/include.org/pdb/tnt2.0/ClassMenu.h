/****************************************************************************
 * File:   tnt2.0/ClassMenu.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassMenu_
#define _ClassMenu_

#include <news.h>
#include "ClassBorderBag.h"
#include "ClassControl.h"

extern class ClassMenu : ClassBorderBag , ClassControl {

	/* Creation */

	void		NewInit(name placement);

	/* Choice Modes */

	void		setchoicemode(name);
	name		choicemode();

	/*Menu Items */

	void		setitemlist(any *);
	void		setlayoutparameters(any *);
	void		setitemlist(any *);

	any		PARENT();
	any 		CURRENT();
	any		PREVIOUS();
	float		WIDTH(any);
	float		HEIGHT(any);
	Point		POSITION(name, any);
	any	      * layoutparameters();

	/* Other Item methods */

	void		appenditem(any, any);
	void		deleteitem(int);
	void		insertitem(int, any, any);
	any		item(int);
	int		itemcount();
	any 	      * itemlist();
	void		replaceitem(int, any);

	/* Default Item */

	void		setdefault(int);
	int	       `default`();

	/* Labels */

	void		setlabel(any);
	any		label();
	void		setpinnedlabel(any);
	any		pinnedlabel();


	/* Pinned Menus */

	boolean	       `Pinnable?`;
	void		setpinnable(boolean);
	boolean	       `pinnable?`();
	void		pin(Point);
	boolean	       `pinned?`();
	void		unpin();

	/* Menu Values */

	void		setvalue(int *);
	int	      * value();

	/* Help facilities for menus */

	void		setitemhelpkeyword(int, char *);
	char 	      * itemhelpkeyword(int);

};


#ifndef _noPdBfixes_
extern "PostScript" {
ClassMenu begin
  ClassMenu /PDBFixes? known not {

        /PDBFixes? true def

	/PdBsendtarget { % [arguments] /method => [results]
		[ 3 -1 roll aload pop
		  counttomark 2 add -1 roll 
		  sendtarget ]
	} def
  } if
end
};
#endif _noPdBfixes_
#endif
