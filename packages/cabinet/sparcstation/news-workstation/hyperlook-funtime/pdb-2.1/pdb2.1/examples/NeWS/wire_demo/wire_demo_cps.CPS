#include <cps.h>
#include <news.h>
#include <tnt.h>

int clienthandle;
int quittag;
ClassHSlider *slider;
ClassPanel *pan;
ClassBaseWindow *win;

#if (_OWNversion_ >= 300)
extern "PostScript" {/NeWS 3 0 findpackage beginpackage};
#endif

int ClassHSlider::normalize2int(float v)
{
	return round(v);
}

void ClassHSlider::mynotifier(float v, ClassHSlider *s)
{
	tagprint(clienthandle,[v]);
	win->setfooter("Slider Notify",sprintf("%",[v]));
}

void ClassHSlider::mypreviewer(float v, ClassHSlider *s)
{
	win->setfooter("Slider Preview",sprintf("%",[v]));
}

void ClassBaseWindow::quitFromUser(any x)
{
	tagprint(quittag);
	super->QuitFromUser(x);
}

void ps_create_slider(int client_handle, int quit_tag, 
	int x, int y, int width)
{
	quittag = quit_tag;
	clienthandle = client_handle;

	pan = new ClassPanel(/Calculated,framebuffer);
	win = new ClassBaseWindow(pan,framebuffer);
	win->setlabel("Wire Service Demo");
	win->setfooter("Value 10","extends slider");

	/* Make a slider. */
	slider = new ClassHSlider(framebuffer);

	/* Turn on end boxes */
	slider->setendboxes(true);

	/* Range 0..20 */
	slider->setrange(0,20);

	/* tick marks every two units */
	slider->settickmarks(2);

	/* Make values integer. */
	slider->setnormalizer(load(/normalize2int));

	/* set up slider targer, notifier and previewer */
	slider->settarget(win);

	slider->setnotifier(load(/mynotifier));
	slider->setpreviewer(load(/mypreviewer));

	/* Put the slider in the center of the panel */
	pan->addclient(/slider,slider,[/Center,
		cvx([/Center,cvx(/PARENT),cvx(/POSITION)])]);

	/* Size it */
	slider->reshape(x,y,width,slider->minsize().h);

	win->installmethod(/QuitFromUser,load(/quitFromUser));

	/* Reshape and activate window */
	win->setgaps(20,40,20,40);
	win->place();
	win->activate(new ClassEventMgr());
	win->map();
}

void ps_grow_slider(int delta)
{
	Rect r = slider->bbox();
	Dim d;

	r = slider->bbox();
	r.w += delta;
	slider->reshape(r);

	r = win->bbox();
	d = win->preferredsize();
	win->reshape(r.x,r.y,xymax(r.w,r.h,d));

}
