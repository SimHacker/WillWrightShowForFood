/****************************************************************************
 *
 *	Internationalization is done via Locale packages.  This is the
 *	definition of what you can expect in such a package.
 *
 * HISTORY
 * {1}	23-May-92  Rafael Bracho (rxb) at home.
 * 	Created.  This is documented in the OWN3.0.1 manual.
 */

#if (_OWNversion_ > 300) && ! defined(_locale_package)
#define	_locale_package

class localepackage {

    /* Variables */

    name	LocaleName;
    fonttype	locale_DefaultFont;
    fonttype	locale_EmphasisFont;
    fonttype	locale_IconFont;
    fonttype	locale_FooterFont;
    fonttype	locale_NoticeFont;
    fonttype	locale_FixedWidthFont;
    name	locale_FontEncoding;
    

    /* Methods */

    char	*locale_cvs(any, char *);
    int		locale_cvi(any);	    /* Actually string or float */
    float	locale_cvr(any);	    /* Actually string or float */
    char	*gettext(char *);
    char	*dgettext(char *, name);
    void	bindtextdomain(char *, name);

};

#endif	_locale_package

