#ifndef _component_
#define _component_

#define BEGINCOMP(class)	extern "PostScript" {\
					/class FindBaseClass [] classbegin\
				}

#define BEGINCOMPONENT		BEGINCOMP(CardObject)
#define ENDCOMPONENT		extern "PostScript" {classend}

#define NeedsDrawQ	`NeedsDraw?`
#define VisibleQ	`Visible?`
#define FocusQ		`Focus?`
#define Qpromote	`?promote`
#define ShowingQ	`Showing?`

operator void promote(nametype,any);
operator void Qpromote(nametype,any);
operator void unpromote(nametype);

operator dicttype CurrentCard() = "MyStack /CurrentCard get";
operator dicttype CurrentBack() = "MyStack /CurrentBack get";

/* RootObject */
extern nametype 	ObjectName;
extern dicttype 	ObjectParent;
extern dicttype		MyStack;
extern dicttype 	Self;

/* GraphObject */
extern matrixtype	Matrix;
extern float		Width;
extern float		Height;
extern dicttype		MyStack;
extern canvastype	*MyCanvas;
extern void 		SetCanvas();
extern void 		InitMatrix();

/* CardObject */
extern nametype		FontName;
extern float		FontSize;
extern colortype	Color;
extern colortype	FillColor;
extern boolean		VisibleQ;
extern boolean		ShowingQ;
extern boolean		FocusQ;
extern void 		SetFont();
extern boolean 		NeedsDrawQ();
extern void 		Update();
extern void 		Damage();
extern void		FocusForward();
extern void		AcceptFocus();
extern void		RejectAscii();
extern int		FocusRank();

#endif 
