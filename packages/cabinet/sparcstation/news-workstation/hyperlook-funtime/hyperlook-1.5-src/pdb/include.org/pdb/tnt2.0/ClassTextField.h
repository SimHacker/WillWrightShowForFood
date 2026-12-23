/****************************************************************************
 * File:   tnt2.0/ClassTextField.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ClassTextField_
#define _ClassTextField_

#include <news.h>
#include "ClassTextCanvas.h"
#include "ClassControl.h"

struct  CharRange {
	int start_pos;
	int no_chars;
};

typedef struct CharRange CharRange;


extern class ClassTextField : ClassTextCanvas , ClassControl {

	/* State of TextFields */

	boolean		`ReadOnly?`;
	void		setreadonly(boolean);
	boolean	       `readonly?`();

	/* Value of TextFields */

	void		setvalue(char *);
	char	      * value();
	int		characters();
	int		MinimumVisible;
	void		setminimumvisible(int);
	int		minimumvisible();

	/* the text insertion point (the caret) */

	void		setcaret(int);
	int		caret();

	/* Painting */

	void		PaintText(int);

	/* Manipulating Text */

	void		deletecharacters(int);
	void		deletespan(CharRange);
	void		DeleteSpan(CharRange);
	void		deletewords(int);
	void		insertcharacter(char);
	void		insertstring(char *);
	void		InsertString(char *);

	/* Selections */

	void		setselection(CharRange);
	CharRange	PdBselection();

	/* Moving between textfields and other textfields or canvases */

	void		setnextfocus(ClassCanvas *);
	ClassCanvas   * nextfocus();
	ClassCanvas   * previousfocus();
	void		gotonextfocus();
	void		gotonextfield();
	void		gotopreviousfield();

	/* Scrolling */

	void		scroll(int);
	void		Scroll(int);
	void		fitcaret();
	boolean		FitCaret(name);
	float		AutoScrollPosition;
	void		InvisibleCaret();
	void		VisibleCaret(boolean);
	float		CaretDelay;
	int		ResolveToChar(eventtype *);
	boolean	       `AlphaNumeric?`(int);
	dicttype	AlphaNumericTable;
	dicttype	SpecialActions;

	/* Misellaneous */

	void		movebaseline(Point);
};

#ifndef _noPdBfixes_
extern "PostScript" {
  ClassTextField /PDBFixes? known not {
      {
	/PdBFixes? true def
	/PdBselection{ % - => start_pos no_chars
		selection not { -1 -1 } if
	} def
      } ClassTextField send
  } if
};
#endif _noPdBfixes_

#endif
