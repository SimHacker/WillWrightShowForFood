include ../../../Makefile.pdb

PSHFILES= basewindow.psh borderbag.psh buttons.psh checkboxes.psh\
	hgauge.psh hslider.psh label.psh list.psh\
	menu.psh menubuttons.psh notice.psh numfield.psh popup.psh\
	region.psh settings.psh textfield.psh vgauge.psh\
	vslider.psh hscrollbar.psh vscrollbar.psh

all:	$(PSHFILES)

install: all

clean:
	/bin/rm -f *.psh *~

sampler: $(PSHFILES)
	cat basewindow.psh | $(PSRUN)
	cat borderbag.psh | $(PSRUN)
	cat buttons.psh | $(PSRUN)
	cat checkboxes.psh | $(PSRUN)
	cat hgauge.psh | $(PSRUN)
	cat hscrollbar.psh | $(PSRUN)
	cat hslider.psh | $(PSRUN)
	cat label.psh | $(PSRUN)
	cat list.psh | $(PSRUN)
	cat menu.psh | $(PSRUN)
	cat menubuttons.psh | $(PSRUN)
	cat notice.psh | $(PSRUN)
	cat numfield.psh | $(PSRUN)
	cat popup.psh | $(PSRUN)
	cat region.psh | $(PSRUN)
	cat settings.psh | $(PSRUN)
	cat textfield.psh | $(PSRUN)
	cat vgauge.psh | $(PSRUN)
	cat vscrollbar.psh | $(PSRUN)
	cat vslider.psh | $(PSRUN)

