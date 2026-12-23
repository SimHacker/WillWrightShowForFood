#ifndef _drawing_
#define _drawing_

typedef struct Drawing Drawing;

struct Drawing {
	/* always defined */
	float           *Matrix;
	float           w;
	float           h;
	nametype        Type;
	colortype       FillColor;
	colortype       StrokeColor;
	boolean         `Fill?`;
	boolean         `Stroke?`;
	float           LineWidth;

	/* NOT always defined */
	Drawing         **Members;
	int             Arrow;
	float           *Points;
	float           Corner;
	float           d1, d2;
	nametype        FontName;
	char            **Text;
	canvastype      *Image;
	dicttype        EPSData;
};

operator Drawing  *LoadDrawing(char *file) = "run";

/* groups */
operator void ObjectSend(Drawing *,nametype);
operator void DrawObject(Drawing *);
operator void DrawDrawing(Drawing *);

/* members */
operator void drawDrawing(Drawing *d) = "Drawing begin DrawDrawing end";
operator void objectSend(Drawing *d,nametype) = "Drawing begin ObjectSend end";

#endif
