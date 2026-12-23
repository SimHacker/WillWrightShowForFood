#ifndef _hyperlook_
#define _hyperlook_
#include <pdb/news.h>
#include <pdb/tnt/ClassObject.h>

/************************************************************************
 * Names with sill characters
 */

#define NeedsDrawQ	`NeedsDraw?`
#define VisibleQ	`Visible?`
#define FocusQ		`Focus?`
#define ShowingQ	`Showing?`
#define DoubleClickQ    `DoubleClick?`

/************************************************************************
 * Some utillity functions
 */

#define ctrl(c)		(((c) - 'A')+1)

/* class support */
#define PERSIST(v) extern "PostScript" {/v persist}
#define INSTANCE(v) extern "PostScript" {/v instance}
#define DOCUMENT(v,d) extern "PostScript" {/v (d) documentq}

/* HyperLook */
operator void DEBUG(any);

extern float LastX;
extern float LastY;
extern float trackx;
extern float tracky;
extern nametype track(any);
extern nametype track_time(any,any,any);
extern nametype track_timed(any,any,any);
extern boolean track_is_timed;
extern any ScrollThresh;
extern any ScrollDelay;
extern int mouselevel;

operator void SetColor(colortype);
operator void SetColor(float);
operator void SetColor(float *);
operator void fill(colortype) = "SetColor fill";
operator void stroke(colortype) = "SetColor stroke";

operator void setxorop(colortype,colortype);

operator eventtype LastEvent;

operator void `Send`(any *,nametype,nametype);
operator void `Send`(any *,nametype,class RootObject *);
operator class RootObject *FindObject(nametype,nametype);
operator class RootObject *FindObject(class Stack *,nametype);

operator char **Str2Text(char *);
operator char *Text2Str(char **);

operator boolean MenuMetaKey(dicttype target, int ch, dicttype menu) = 
		"/MetaKey exch send";

processtype *StartTimer(any proc, any delay);
void StopTimer(processtype *timer);

/************************************************************************
 * Class defintions
 */

extern class Stack;
extern class HyperLook : ClassObject {};

extern class RootObject : HyperLook {
	nametype	ObjectName;
	RootObject	*ObjectParent;
	RootObject	*MyStack;
	RootObject	*Self;
	stringtype	Script;
	stringtype	ForeignScript;

	void		ReInit();
	void		NewInit();
	RootObject	*clone();
	void		destroy();
	void		DoIt(any);
	stringtype	ObjectString();
};

extern class GraphObject : RootObject {
	matrixtype	Matrix;
	float		Width;
	float		Height;
	class Stack	*MyStack;
	canvastype	*MyCanvas;

	float		x();
	float		y();
	void		SetCanvas();
	void		InitMatrix();
	boolean		SetScript(stringtype);
	void		ScriptInfo();
	void		OnMouse2();
	void		OnStackSize();
	void		OnStackIconify();
	void		OnStackDeIconify();
	void		OnMouse();
	void		OnHelp();
	void		OnProps();
	void		OnMeta(int);
	void		OnAscii(int);
	void		OnMenu();
	void		OnOpen();
	void		OnClose();
	void		Show();
	void		Hide();
};

extern class CardObject : GraphObject {
	class BackGround	*ObjectParent;
	nametype	FontName;
	float		FontSize;
	colortype	Color;
	colortype	FillColor;
	boolean		VisibleQ;
	boolean		ShowingQ;
	boolean		FocusQ;
	int		FocusNr;
	any		Value;
	stringtype	Label;
	boolean		GlueN;
	boolean		GlueS;
	boolean		GlueW;
	boolean		GlueE;

	void		SetFont();
	boolean		NeedsDrawQ();
	void		Update();
	void		Damage();
	void		ToFront();
	void		ToBack();
	void		Reshape(float,float,float,float);
	void		Move(float,float);
	void		Size(float,float);
	void		OnStackSize();
	void		Path();
	void		WidePath();
	void		SetFont();
	void		Draw();
	void		FocusForward();
	void		AcceptFocus();
	void		RejectAscii();
	int		FocusRank();
	void		SetValue(any);
	void		Info();
};

extern class BackGround : GraphObject {
	class Stack	*ObjectParent;
	CardObject	**Objects;
	void		Draw();
	void		BackInfo();
	void		OnMouseEnter();
	void		OnMouseExit();
};

extern class Card : BackGround {
	BackGround 	*ObjectParent;
	void		NewBack();
	void		CardInfo();
};

extern class Stack : BackGround {
	filetype	*ObjectParent;
	Card		**CardList;
	dicttype	ObjectDict;
	struct Drawing	*StackShape;
	float		ScreenX;
	float		ScreenY;
	float		IconX;
	float		IconY;
	boolean		SaveBehind;
	boolean		Retained;
	boolean		Drag;
	stringtype	Creator;
	float		MinHeight;
	float		MinWidth;

	void		SetShape(struct Drawing *);
	colortype	StackColor();
	void		ToFont();
	void		ToBack();
	void		ToFrontBack();
	void		Reshape(float,float,float,float);
	void		Move(float,float);
	void		Size(float,float);
	void		IconifyStack();
	void		DeIconifyStack();
	void		FlipIconifyStack();
	void		GotoCard(any);
	void		GoHomeCard();
	void		GoLastCard();
	void		GoNextCard();
	void		GoPreviousCard();
	void		FocusInit();
	void		FocusForward();
	void		StackInfo();
	Card		*CurrentCard();
	BackGround	*CurrentBack();
};

#endif
