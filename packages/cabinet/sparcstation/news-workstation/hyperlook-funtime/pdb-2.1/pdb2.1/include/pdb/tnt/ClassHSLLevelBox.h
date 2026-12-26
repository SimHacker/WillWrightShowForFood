/****************************************************************************
 *
 *	One of the classes for Hierarchical Scrolling Lists.
 *
 * HISTORY
 * {1}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  This is a new class for TNT 3.0 and beyond.
 * 
 */

#if (_OWNversion_ >= 300) && ! defined(_ClassHSLLevelBox_)
#define	_ClassHSLLevelBox_

#include "ClassBag.h"

typedef struct LevelBoxVal LevelBoxVal;

struct LevelBoxVal {
    DisplayItem		*DItems;	/* Display Items defining the path */
    int			level;		/* Level of the current node */
};

extern class ClassHSLLevelBox : ClassBag {

    void		setvalue(LevelBoxVal)
    LevelBoxVal		value();
    void		setlevel(int);
    int			level();

    void		setnotifier(any);

    fonttype		*BulletFont;
    char		*Bullet;

};

#endif	_ClassHSLLevelBox_



