/****************************************************************************
 *	PostScript graphics operators
 *
 * HISTORY
 * {1}	 May 1991  Arthur van Hoff at Turing Institute.
 *	Created.
 *
 */

#ifdef _pdb_
#ifndef _postscript_graphics_
#define _postscript_graphics_
#include <postscript.h>


/* graphics types */
typedef float   *matrixtype;
typedef struct fonttype *fonttype;

/* new graphics types */
typedef struct {float x, y;} Point;
typedef struct {float w, h;} Dim;
typedef struct {float x, y, w, h;} Rect;
typedef struct {float x1, y1, x2, y2;} BBox;
typedef struct {float h, s, b;} HSB;
typedef struct {float r, g, b;} RGB;

/* graphics state operators */
operator void           gsave();
operator void           grestore();
operator void           grestoreall();

/* matrix operators */
operator matrixtype     matrix();
operator void           initmatrix();
operator matrixtype     identmatrix(matrixtype);
operator matrixtype     defaultmatrix(matrixtype);
operator matrixtype     currentmatrix(matrixtype);
operator void           setmatrix(matrixtype);
operator void           translate(float,float);
operator matrixtype     translate(float,float,matrixtype);
operator void           scale(float,float);
operator matrixtype     scale(float,float,matrixtype);
operator void           rotate(float);
operator matrixtype     rotate(float,matrixtype);
operator void           concat(matrixtype);
operator matrixtype     concatmatrix(matrixtype,matrixtype,matrixtype);

operator Point          transform(float,float);
operator Point          transform(float,float,matrixtype);
operator Point          dtransform(float,float);
operator Point          dtransform(float,float,matrixtype);
operator Point          itransform(float,float);
operator Point          itransform(float,float,matrixtype);
operator Point          idtransform(float,float);
operator Point          idtransform(float,float,matrixtype);
operator matrixtype     invertmatrix(matrixtype,matrixtype);

/* character and font operators */
operator dicttype	FontDirectory();
operator fonttype       currentfont();
operator fonttype       definefont(name,fonttype);
operator fonttype       findfont(name);
operator fonttype       scalefont(fonttype,float);
operator fonttype       makefont(fonttype,matrixtype);
operator void           setfont(fonttype);
operator void           show(char *);
operator void           widthshow(float,float,float,char *);
operator void           ashow(float,float,char *);
operator void           awidthshow(float,float,float,float,float,char *);
operator void           kshow(any *,char *);
operator Dim		stringwidth(char *);

/* path construction operators */
operator void           newpath();
operator Point          currentpoint();
operator void           moveto(float,float);
operator void           rmoveto(float,float);
operator void           lineto(float,float);
operator void           rlineto(float,float);
operator void           arc(float,float,float,float,float);
operator void           arcn(float,float,float,float,float);

typedef struct {float xt1, yt1, xt2, yt2;} Arcto;
operator Arcto    	arcto(float,float,float,float,float);
operator void           curveto(float,float,float,float,float,float);
operator void           rcurveto(float,float,float,float,float,float);
operator void           closepath();
operator BBox          	pathbbox();
operator void           flattenpath();
operator void           reversepath();
operator void           strokepath();
operator void           charpath(char *,boolean);
operator void           clippath();
operator void           pathforall(any *,any *,any *,any *);

/* graphics output operators */
operator void           initgraphics();
operator void           erasepage();
operator void           showpage();
operator void           copypage();
operator void           initclip();
operator void           clip();
operator void           eoclip();
operator void           fill();
operator void           eofill();
operator void           stroke();
operator void           image(int,int,int,matrixtype,any *);
operator void           imagemask(int,int,boolean,matrixtype,any *);
operator void           setlinewidth(float);
operator float          currentlinewidth();
operator void           setlinecap(int);
operator int            currentlinecap();
operator void           setlinejoin(int);
operator int            currentlinejoin();

typedef struct {float *d, offset;} Dash;
operator void           setdash(float *,float);
operator Dash           currentdash();
operator void           setflat(float);
operator float          currentflat();
operator void           setmiterlimit(float);
operator float          currentmiterlimit();
operator void           setgray(float);
operator float          currentgray(float);
operator void           sethsbcolor(float,float,float);
operator HSB            currenthsbcolor();
operator void           setrgbcolor(float,float,float);
operator RGB          	currentrgbcolor();
operator void           settransfer(any *);
operator any            *currenttransfer();

/* some useful extentions */
operator void		fill(float) = 
				"setgray fill";
operator void		fill(float,float,float) = 
				"setrgbcolor fill";
operator void		eofill(float) = 
				"setgray eofill";
operator void		eofill(float,float,float) = 
				"setrgbcolor eofill";
operator void		stroke(float) = 
				"setgray stroke";
operator void		stroke(float,float,float) = 
				"setrgbcolor stroke";
operator void		show(char *, fonttype) = 
				"setfont show";
operator void		setfont(name, float) = 
				"exch findfont exch scalefont setfont";

#endif
#endif
