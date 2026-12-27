#!/usr/bin/env python3
"""The stack editor's property sheets, as HyperLook 1.5 had them (manual chapter 6, EDITOR.md
section 4): ObjectProps, the top half and the controller, with the properties every object has,
and one sheet per class under it, the bottom half, found by the class's name (ButtonProps for a
Button, and so on up the class chain; CardObjectProps, which shows the rest as PostScript, for a
class with no sheet of its own).

    python3 tools/make-propsheets.py funtime/HyperLook/stacks/system

What it writes are ordinary 1.5 stack files, a first set: open any of them in edit mode and
change it, or put a sheet of the same name in a resource directory ahead of the system's, and
HyperLook finds that one instead. Each component (every object whose name does not start with #)
answers the protocol of the demos' sheets (HappyProps, ClockEditor, SimCity's PieMenuProps):

    ResetValue   object -- value    from the object to what the component shows
    CurrentValue -- value           what the component shows, as the object's value
    Check        object -- bool     is it valid?
    Apply        object --          put it into the object
    Edited?      -- bool            changed since the sheet was reset

and, for a pulldown, ShowValue (value --) to show a choice. ObjectProps runs all of them, its own
and the class sheet's, as ClockEditor's controller does. The class sheet docks under it (Place,
and its Move moves ObjectProps along, as HappyProps does), and its buttons send Apply, Reset and
Done to ObjectProps and Script and Help to the object.
"""
import os
import sys

OUT = sys.argv[1] if len(sys.argv) > 1 else 'funtime/HyperLook/stacks/system'
W = 553
PINK = '1 0.87 0.75'
BTN = '1 0.75 0.75'
BTN2 = '1 0.75 0.5'


def esc(t):
    return t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')


def pstr(t):
    return '(' + esc(t) + ')'


GLUE = '/GlueN false def\n/GlueE false def\n/GlueS false def\n/GlueW false def\n'


class Sheet:
    def __init__(self):
        self.objs = []
        self.n = 0

    def anon(self):
        self.n += 1
        return f'#{self.n}'

    def label(self, text, x, y, w, adjust='/Right'):
        self.objs.append(
            f"/Field({self.anon()})()BO\n[1 0 0 1 {x} {y}] {w} 25 2 #g null DG\n"
            f"/LucidaSans-Bold 12 0 0 0 rgbcolor 1 1 1 rgbcolor true false {pstr(text)} () DC\n"
            f"/FocusNr -1 def\n{GLUE}/Editable? false def\n/EditTrans? true def\n/EditBox? false def\n"
            f"/Number? false def\n/MaxLength 0 def\n/Adjust {adjust} def\n"
            "/ScrollColor 0.6 0.6 0.6 rgbcolor def\n/ScrollFill 1 1 1 rgbcolor def\n"
            "/SelectionColor 0 0 0 rgbcolor def\nDO")

    def field(self, name, x, y, w, script, editable=True, number=False, focus=100, bold=False):
        # Underlined, not boxed, as the manual's sheets have them.
        font = 'LucidaSans-Bold' if bold else 'LucidaSans'
        self.objs.append(
            f"/Field({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} 25 2 #g null DG\n"
            f"/{font} 12 0 0 0 rgbcolor {PINK} rgbcolor true false () () DC\n"
            f"/FocusNr {focus if editable else -1} def\n{GLUE}/Editable? {'true' if editable else 'false'} def\n"
            f"/EditTrans? {'false' if editable else 'true'} def\n/EditBox? false def\n/Number? {'true' if number else 'false'} def\n"
            "/MaxLength 0 def\n/Adjust /Left def\n/ScrollColor 0.6 0.6 0.6 rgbcolor def\n"
            "/ScrollFill 1 1 1 rgbcolor def\n/SelectionColor 0 0 0 rgbcolor def\nDO")

    def text(self, name, x, y, w, h, script):
        self.objs.append(
            f"/Text({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} {h} 2 #g null DG\n"
            f"/Screen 12 0 0 0 rgbcolor 0.94 0.94 0.94 rgbcolor true false () () DC\n"
            f"/FocusNr 101 def\n/lnmap [0 65536] def\n/EditLines {max(1, (h - 8) // 14)} def\n"
            "/Adjust /None def\n/tabWidth 56 def\nDO")

    def check(self, name, text, x, y, w, script, small=False):
        self.objs.append(
            f"/Button({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} 22 2 #g null DG\n"
            f"/LucidaSans-Bold {11 if small else 12} 0 0 0 rgbcolor {PINK} rgbcolor true false 0 {pstr(text)} DC\n"
            f"{GLUE}/Round 10 def\n/ButtonWidth {10 if small else 13} def\n/ButtonType /Check def\n/DrawingData null def\nDO")

    def drawtool(self, name, x, y, w, h, script):
        # A graphics editor, as ClockEditor's hands and face have them.
        self.objs.append(
            f"/DrawTool({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} {h} 2 #g null DG\n"
            "/LucidaSans-Bold 14 0 0 0 rgbcolor 0.94 0.94 0.94 rgbcolor true false null () DC\n"
            f"{GLUE}/PaperMx [1 0 0 1 0 0] def\n/PaperColor 1 1 1 rgbcolor def\n"
            "/PaperOutsideColor 0.8 0.8 0.8 rgbcolor def\n/MarkerColor 0 0 0 rgbcolor def\n"
            "/GridColor 0.95 0.95 0.95 rgbcolor def\n/ActiveColor 0.8 0.8 0.8 rgbcolor def\n"
            "/Grid 4 def\n/GridLine 4 def\n/GridLines? true def\n/Editable? true def\n/Objects [] def\nDO")

    def push(self, text, x, y, action, bold=False, fill=BTN, help_=''):
        font = 'LucidaSans-Bold' if bold else 'LucidaSans'
        h = f"/HelpText {pstr(help_)} def\n" if help_ else ''
        self.objs.append(
            f"/Button({self.anon()}){pstr('/Action {\t% --\n\t' + action + chr(10) + '} def')}BO\n"
            f"[1 0 0 1 {x} {y}] 75 20 2 #g null DG\n"
            f"/{font} 12 0 0 0 rgbcolor {fill} rgbcolor true false 0 {pstr(text)} DC\n"
            f"{h}{GLUE}/Round 0 def\n/ButtonWidth 14 def\n/ButtonType /Push def\n/DrawingData null def\nDO")

    def pulldown(self, name, x, y, w, items, script, h=25):
        its = ' '.join(pstr(i) for i in items)
        self.objs.append(
            f"/PullDown({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} {h} 2 #g null DG\n"
            f"/LucidaSans 12 0 0 0 rgbcolor 1 1 1 rgbcolor true false [ {its} ] {pstr(items[0])} DC\n"
            f"{GLUE}/ShadowSize 3 def\n/ShadowColor 0.6 0.6 0.6 rgbcolor def\n"
            "/MenuFillColor 1 1 1 rgbcolor def\n/SetLabel? true def\n/MenuFontName /LucidaSans def\n"
            "/MenuFontSize 12 def\nDO")

    def color(self, name, text, x, y, w, script):
        self.objs.append(
            f"/ColorSelect({name}){pstr(script)}BO\n[1 0 0 1 {x} {y}] {w} 28 2 #g null DG\n"
            f"/LucidaSans-Bold 12 0 0 0 rgbcolor 1 1 1 rgbcolor true false 0.5 0.5 0.5 rgbcolor {pstr(text)} DC\nDO")

    def stack(self, name, height, stack_script, title, screen_y, helptext):
        shape = (f"/StackShape BD\nMX 0 0 {W - 1} {height - 2} false Bl false Wh 1 DR [\n"
                 f"MX 0 0 {W - 1} {height - 2} true Bl true {PINK} 1 RE\n")
        if title:
            shape += (f"MX 8 {height - 30} 160 26.4 true 1 0 0 false Wh 1 (Times-Italic) /Left\n[{pstr(title)}\n] TE\n"
                      f"MX 8 {height - 31} {W - 17} 0 true 1 0.5 0.55 true {PINK} 1 0 LI\n")
        shape += "]112 56 ME ED def\n"
        return (
            f"% HyperLook stack (c)1992 Turing Institute\n% Creator: funtime\n1.5 HLBEGIN\n"
            f"/Stack({name}){pstr(stack_script)}BO\n[1 0 0 1 0 0] {W} {height} null null DG\n"
            f"/HelpText {pstr(helptext)} def\n"
            "/Objects [/StackEditor(#StackEditor)()BO\n[1 0 0 1 0 0] 10 10 0 #g null DG\n"
            "/Times-Roman 18 0 0 0 rgbcolor 1 1 1 rgbcolor false false null () DC\n"
            "/EditInvisible? true def\n/EditorGrid 5 def\n/EditBorder 10 def\n/PasteTo /Card def\nDO] def\n"
            "/CardList [/Card(#5)()BO\n[1 0 0 1 0 0] 0 0 /BackGround(#0)()BO\n[1 0 0 1 0 0] 0 0 0 #g null DG\n"
            "/Objects [] def\nDO null DG\n/Objects [" + ' '.join(self.objs) + "] def\nDO] def\n"
            + shape +
            f"/StackPath {{0 0 moveto 0 {height - 1} lineto {W} {height - 1} lineto {W} 0 lineto closepath}} def\n"
            f"/ScreenX 383 def\n/ScreenY {screen_y} def\n/SaveBehind false def\n/Retained false def\n"
            "/Drag true def\n/Creator (funtime) def\n/Cdate (Sat 27 Dec 2026) def\n/Resizable? false def\n"
            f"/MinWidth 400 def\n/MinHeight {height} def\n/TrashDelay 30 def\nDO HLEND\n")


# ---- Component scripts ----

def proto(reset, current, apply, check='pop true', edited='Value Was ne'):
    # Edited? only once the sheet has shown a value (Was), so asking before the first reset is no.
    if edited != 'false':
        edited = f"/Was where {{pop {edited}}} {{false}} ifelse"
    return (f"/ResetValue {{\t% object -- value\n\t{reset}\n}} def\n"
            f"/CurrentValue {{\t% -- value\n\t{current}\n}} def\n"
            f"/Check {{\t% object -- bool\n\t{check}\n}} def\n"
            f"/Apply {{\t% object --\n\t{apply}\n}} def\n"
            f"/Edited? {{\t% -- bool\n\t{edited}\n}} def")


NUM = '{Value cvr pop true} stopped {false} {Value length 0 gt} ifelse'


def V(slot):
    # object -- value: the slot as the object sees it, its own or its class's default (a new
    # object has only its class's), which get on the object alone would not find.
    return f"/{slot} exch {{load}} exch send"


def numfield(slot, integer=True):
    conv = 'cvi' if integer else 'cvr'
    return proto(f"{V(slot)} 20 string cvs", f"Value {conv}", f"/{slot} CurrentValue put", check=f"pop {NUM}")


def strfield(slot):
    return proto(f"{V(slot)} dup null eq {{pop ()}} if dup type /stringtype ne {{100 string cvs}} if",
                 "Value", f"/{slot} CurrentValue put")


def namefield(slot):
    return proto(f"{V(slot)} 100 string cvs", "Value cvn", f"/{slot} CurrentValue put")


def checkbox(slot):
    return proto(f"{V(slot)} {{1}} {{0}} ifelse", "Value 1 eq", f"/{slot} CurrentValue put")


def colorsel(slot):
    return proto(V(slot), "Value", f"/{slot} CurrentValue put")


def choice(reset, apply):
    # A pulldown: what it shows is its Label.
    return (proto(reset, "Label", apply, edited="Label Was ne")
            + "\n/ShowValue {\t% string --\n\t/Label exch promote Damage\n} def")


def enum(slot, pairs):
    # A pulldown for a slot with a few values: pairs are (label, the value as PostScript).
    return choice(V(slot) + " " + _chain(pairs), f"/{slot} " + _unchain(pairs) + " put")


def _chain(pairs):
    # value -- label
    out = ''
    for l, v in pairs:
        out += f"dup {v} eq {{pop {pstr(l)}}} {{"
    out += f"pop {pstr(pairs[0][0])}" + '} ifelse' * len(pairs)
    return out


def _unchain(pairs):
    # -- value, from Label
    out = ''
    for l, v in pairs:
        out += f"Label {pstr(l)} eq {{{v}}} {{"
    out += f"{pairs[0][1]}" + '} ifelse' * len(pairs)
    return out


LINES = ("/Lines {\t% string -- array: one item a line\n\t[exch {(\\n) search {3 1 roll pop} {exit} ifelse} loop]\n} def\n"
         "/Unlines {\t% array -- string\n\t() exch {exch dup length 0 gt {(\\n) append} if exch dup type /stringtype ne {100 string cvs} if append} forall\n} def\n")


def linestext(slot):
    return LINES + proto(f"{V(slot)} dup type /arraytype eq {{Unlines}} {{pop ()}} ifelse",
                         "Value Lines", f"/{slot} CurrentValue put")


# ---- The controller: ObjectProps ----

CONTROLLER = r"""/TARGET null def
/SENDER null def
/SHEET null def
/NEWSHEET null def
/NEWSTACK null def
/NEWTYPE null def

% -- array
% The components: every named object of this stack and of the class sheet whose name does not
% start with #.
/Comps {
	[ObjectDict {exch 100 string cvs 0 get 35 eq {pop} if} forall
	SHEET null ne {SHEET /ObjectDict get {exch 100 string cvs 0 get 35 eq {pop} if} forall} if]
} def

% A component that does not say whether it was edited (an older sheet's) counts as not.
/Edited? {false Comps {{/Edited? where {pop Edited?} {false} ifelse} exch send or} forall} def

% proc --
% Run proc, but if anything was changed and not applied, ask first.
/AskUser {
	TARGET null ne Showing? and {Edited?} {false} ifelse {
		[TARGET Object2Str (Throw away changes to the Properties of %) sprintf
		3 -1 roll null] /InitResponse /Confirm Send
	} {cvx exec} ifelse
} def

% Each component shows the object's value, and keeps it in Was to see later if it was edited.
/ReallyReset {
	/TARGET SENDER def
	Comps {
		dup TARGET exch /ResetValue exch send
		dup type /stringtype eq {dup length string copy} if
		1 index /Was 2 index put
		1 index /ShowValue known {exch /ShowValue exch send} {[exch] /SetValue 3 -1 roll Send} ifelse
	} forall
	% A class sheet may want to know: PieMenuProps tries the menu in its preview.
	SHEET null ne {SHEET /AfterReset known {NIL /AfterReset SHEET Send} if} if
} def

/Check {true Comps {TARGET exch /Check exch send and} forall} def

% --
% If every component is valid: take the object's highlight off, damage it, have each component
% put its value in, tell it its size, draw it again, and the highlight back.
/Apply {
	TARGET null ne {
		Check {
			NIL /HideHilite /MyStack TARGET send Send
			NIL /Damage TARGET Send
			Comps {TARGET exch /Apply exch send} forall
			NIL /OnSize TARGET Send
			NIL /Damage TARGET Send
			NIL /ShowHilite /MyStack TARGET send Send
			/MyStack TARGET send /Updated? true put
			ReallyReset
		} {beep} ifelse
	} if
} def

% sheet|null --
% From CardObject's Info: the object that sent it, and its class's sheet (the bottom half).
/Init {
	/NEWSHEET exch def
	/SENDER Sender def
	{
		SHEET null ne SHEET NEWSHEET ne and {SHEET HideStack} if
		/SHEET NEWSHEET def
		ReallyReset
		Self /Properties ShowModalStack
		SHEET null ne {SHEET ShowStack Place} if
	} AskUser
} def

% Sit just above the class sheet: stacks are placed on the screen by ScreenX and ScreenY, up from
% the bottom.
/Place {
	SHEET null ne {SHEET /ScreenX get SHEET /ScreenY get SHEET /Height get 2 add add [3 1 roll] /Move Self Send} if
} def

/OnClose {
	SHEET null ne {SHEET HideStack} if
	/TARGET null def
	/SENDER null def
} def

% stack type --
/ReplaceModal {
	/NEWTYPE exch def /NEWSTACK exch def
	{MyStack HideStack NEWSTACK NEWTYPE ShowModalStack} AskUser
} def

/CheckDelete {
	Sender Self ne TARGET null ne and {
		/MyStack TARGET send Sender eq Sender TARGET eq or {Self HideStack} if
	} if
} def

/Reset {/ReallyReset AskUser} def
/Done {{MyStack HideStack} AskUser} def
"""

# A class sheet's own script: its buttons go to ObjectProps, and it takes ObjectProps along.
SHEET_SCRIPT = r"""/Apply {NIL /Apply /ObjectProps Send} def
/Done {NIL /Done /ObjectProps Send} def
/Reset {NIL /Reset /ObjectProps Send} def
/IconifyStack nullproc def
/OnOpen {NIL /Place /ObjectProps Send} def
/Move {2 copy /Move SuperDo Height 2 add add [3 1 roll] /Move /ObjectProps Send} def
/ToBack {NIL /ToBack /ObjectProps Send} def
/ToFront {NIL /ToFront /ObjectProps Send} def
"""


def buttons(s):
    tgt = '/TARGET /ObjectProps FindStack send'
    s.push('Script', 15, 10, f'NIL /ScriptInfo {tgt} Send', fill=BTN2, help_='Edit the object\'s script.')
    s.push('Help', 100, 10, f'NIL /HelpInfo {tgt} Send', fill=BTN2, help_='Edit the object\'s help text.')
    s.push('Reset', 300, 10, 'NIL /Reset /ObjectProps Send', help_='Back to the object\'s properties as they are.')
    s.push('Apply', 380, 10, 'NIL /Apply /ObjectProps Send', bold=True, help_='Apply the properties to the object.')
    s.push('Done', 460, 10, 'NIL /Done /ObjectProps Send', help_='Close the properties.')


def write(name, text):
    head = (f"% {'SimCity/Stacks' if name.startswith('SimCity') else 'HyperLook/stacks/system'}/{name}.stack: the stack editor's property sheet "
            + ("(the top half and the controller)" if name == 'ObjectProps' else "for its class (the bottom half under ObjectProps)") + "\n"
            "%\n% Funtime source, new in Funtime (27 December 2026), not in what shipped; written by\n"
            "% tools/make-propsheets.py from the manual's chapter 6 and the demos' sheets (EDITOR.md, section 4).\n"
            "% An ordinary stack: edit it in edit mode, or put your own of the same name in a resource\n"
            "% directory ahead of the system's. Claude Opus 5.5 (medium effort).\n%\n")
    # SimCity's own sheets go beside SimCity's classes, the rest in HyperLook's system stacks.
    where = os.path.join(OUT, '..', '..', '..', 'SimCity', 'Stacks') if name.startswith('SimCity') else OUT
    open(os.path.join(where, f'{name}.stack'), 'w').write(head + text)




def bottom_buttons(s):
    tgt = '/TARGET /ObjectProps FindStack send'
    s.push('Script', 15, 8, f'NIL /ScriptInfo {tgt} Send', fill=BTN2, help_="Edit the object's script.")
    s.push('Help', 100, 8, f'NIL /HelpInfo {tgt} Send', fill=BTN2, help_="Edit the object's help text.")
    s.push('Reset', 300, 8, 'NIL /Reset /ObjectProps Send', help_="Back to the object's properties as they are.")
    s.push('Apply', 380, 8, 'NIL /Apply /ObjectProps Send', bold=True, help_='Apply the properties to the object.')
    s.push('Done', 460, 8, 'NIL /Done /ObjectProps Send', help_='Close the properties.')


def label_field(s, text, comp, script, x, y, lw, fw, number=False):
    s.label(text, x, y, lw)
    s.field(comp, x + lw + 3, y, fw, script, number=number)


def swatch(s, comp, text, slot, y, x=420, w=125):
    s.color(comp, text, x, y, w, colorsel(slot))


def checkcol(s, items, x, y, step=24):
    for i, (comp, text, slot) in enumerate(items):
        s.check(comp, text, x, y - i * step, 125, checkbox(slot))


def class_sheet(name, height, build, helptext):
    s = Sheet()
    build(s, height)
    bottom_buttons(s)
    write(name, s.stack(name, height, SHEET_SCRIPT, None, 150, helptext))


# ---- ObjectProps: the generic half (Figure 125) ----

FONTS = {
    'Times': ['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic'],
    'Helvetica': ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'],
    'Courier': ['Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'],
    'LucidaSans': ['LucidaSans', 'LucidaSans-Bold', 'LucidaSans-Italic', 'LucidaSans-BoldItalic'],
    'LucidaBright': ['LucidaBright', 'LucidaBright-Demi', 'LucidaBright-Italic', 'LucidaBright-DemiItalic'],
    'LucidaSans-Typewriter': ['LucidaSans-Typewriter', 'LucidaSans-TypewriterBold', 'LucidaSans-Typewriter', 'LucidaSans-TypewriterBold'],
}
STYLES = ['P', 'B', 'I', 'BI']
FONT_TABLES = ("/FontIndex dictbegin\n" + ''.join(
    f"\t/{n} [{pstr(fam)} {pstr(STYLES[i])}] def\n" for fam, ns in FONTS.items() for i, n in enumerate(ns)) + "dictend def\n"
    "/FontNames dictbegin\n" + ''.join(f"\t/{fam} [{' '.join('/' + n for n in ns)}] def\n" for fam, ns in FONTS.items())
    + "dictend def\n/StyleIndex dictbegin /P 0 def /B 1 def /I 2 def /BI 3 def dictend def\n")

FAMILY = FONT_TABLES + choice(
    V("FontName") + " FontIndex 1 index known {FontIndex exch get 0 get} {100 string cvs} ifelse",
    # The family and the style beside it make the font's name; a font not in the table is kept.
    "Label cvn FontNames 1 index known {FontNames exch get StyleIndex /FontStyle LookupObject /Label get cvn get get "
    "/FontName exch put} {pop pop} ifelse")
STYLE = FONT_TABLES + choice(
    V("FontName") + " FontIndex 1 index known {FontIndex exch get 1 get} {pop (P)} ifelse", "pop")
SIZES = ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '30', '36']


def object_props():
    H = 162
    s = Sheet()
    y = H - 62
    s.field('Kind', 10, y, 100, proto(V("ObjectType") + " 100 string cvs (:) append", "Value", "pop", edited='false'),
            editable=False, bold=True)
    s.field('Name', 113, y, 425, proto(
        V("ObjectName") + " 100 string cvs", "Value cvn",
        "dup /ObjectName get CurrentValue ne {/MyStack 1 index send dup /ObjectDict get 2 index /ObjectName get undef "
        "exch dup /ObjectName CurrentValue put exch /NameObject exch send} {pop} ifelse",
        # Another object of the stack with that name: refuse, as the manual's Figure 126 shows.
        check="/MyStack 1 index send /ObjectDict get CurrentValue 2 copy known {get ne "
              "{[(Duplicate Object Name) Value] ShowError false} {true} ifelse} {pop pop pop true} ifelse"), bold=True)
    y -= 30
    s.label('Layer:', 10, y, 100)
    s.pulldown('Layer', 113, y, 270, ['Stack', 'BackGround', 'Card'], choice(
        V("ObjectParent") + " dup /CardList known {pop (Stack)} {/ObjectType get /Card eq {(Card)} {(BackGround)} ifelse} ifelse",
        "Label Was ne {Label (Stack) eq {NIL /ToStack} {Label (Card) eq {NIL /ToCard} {NIL /ToBackGround} ifelse} ifelse "
        "3 -1 roll Send} {pop} ifelse"), h=22)
    s.label('Glue:', 388, y, 42)
    for i, d in enumerate('NESW'):
        s.check(f'Glue{d}', d, 432 + i * 28, y, 28, checkbox(f'Glue{d}'), small=True)
    y -= 30
    s.label('Pos:', 10, y, 100)
    s.field('X', 113, y, 40, proto(V("Matrix") + " 4 get cvi 20 string cvs", "Value cvi",
                                   "dup " + V("Matrix") + " dup length array copy dup 4 CurrentValue put /Matrix exch put",
                                   check=f"pop {NUM}"), number=True)
    s.field('Y', 158, y, 40, proto(V("Matrix") + " 5 get cvi 20 string cvs", "Value cvi",
                                   "dup " + V("Matrix") + " dup length array copy dup 5 CurrentValue put /Matrix exch put",
                                   check=f"pop {NUM}"), number=True)
    s.label('Size:', 205, y, 45)
    s.field('Width', 253, y, 40, numfield('Width'), number=True)
    s.field('Height', 298, y, 40, numfield('Height'), number=True)
    s.check('Visible', 'Visible', 455, y, 85, checkbox('Visible?'))
    y -= 32
    s.label('Font:', 10, y, 100)
    s.pulldown('FontFamily', 113, y, 200, list(FONTS), FAMILY, h=22)
    s.pulldown('FontSize', 316, y, 34, SIZES, choice(V("FontSize") + " cvi 20 string cvs", "/FontSize Label cvi put"), h=22)
    s.pulldown('FontStyle', 353, y, 30, STYLES, STYLE, h=22)
    s.color('Stroke', 'Stroke:', 390, y - 3, 88, colorsel('Color'))
    s.color('Fill', 'Fill:', 482, y - 3, 62, colorsel('FillColor'))
    write('ObjectProps', s.stack('ObjectProps', H, CONTROLLER, 'Object Properties', 470,
                                 "The properties every object has; the object's own kind of properties are in the sheet under this one."))


object_props()



# ---- CardObjectProps: the rest as PostScript, for a class with no sheet of its own ----

GENERIC = ['ObjectParent', 'LocalDict', 'MyStack', 'ParentDictArray', 'ObjectType', 'Script', 'ObjectName',
           'Matrix', 'Width', 'Height', 'FontName', 'FontSize', 'Color', 'FillColor', 'Visible?', 'GlueN',
           'GlueE', 'GlueS', 'GlueW', 'HelpText', 'Focus?', 'MyCanvas']
REST = ("/Hidden dictbegin " + ' '.join(f'/{n} dup def' for n in GENERIC) + " dictend def\n"
        "/Simple? {\t% value -- bool: anything but an object, or an array holding one\n"
        "\tdup type /dicttype eq {pop false} {dup type /arraytype eq {true exch {Simple? and} forall} {pop true} ifelse} ifelse\n} def\n"
        "/PropFile (USER) getenv (/tmp/hyperlook.props.%) sprintf def\n"
        "/ResetValue {\t% object -- string: its other persistent properties, as /name value def lines\n"
        "\tPropFile (w) file exch dup /persistent exch send {\n"
        "\t\tHidden 1 index known {pop} {\n"
        "\t\t\t2 copy exch {load} exch send dup Simple? {\n"
        "\t\t\t\texch 3 index exch writeobj 2 index 32 write 2 index exch writeobj 1 index ( def\\n) writestring\n"
        "\t\t\t} {pop pop} ifelse\n"
        "\t\t} ifelse\n\t} forall\n"
        "\tpop closefile PropFile (r) file dup 60000 string readstring pop dup length string copy exch closefile\n} def\n"
        "/CurrentValue {Value} def\n"
        "/Check {\t% object -- bool: the text runs (in a dictionary of its own; the dictionary stack is put back)\n"
        "\tpop countdictstack /DS exch def mark Value {40 dict begin cvx exec end} stopped\n"
        "\t{cleartomark {countdictstack DS gt {end} {exit} ifelse} loop false [(The properties text has an error)] ShowError}\n"
        "\t{cleartomark true} ifelse\n} def\n"
        "/Apply {\t% object --: the text run in the object, each name it defines promoted there\n"
        "\tValue exch {40 dict begin cvx exec currentdict end {promote} forall} exch send\n} def\n"
        "/Edited? {/Was where {pop Value Was ne} {false} ifelse} def")

# ---- The class sheets (Figures 132 to 155) ----

def button_sheet(s, H):
    y = H - 35
    label_field(s, 'Label:', 'Label', strfield('Label'), 10, y, 100, 250)
    s.label('Type:', 368, y, 45)
    reset = ("dup " + V("ButtonType") + " dup /Push eq {pop " + V("Round") + " 0 gt {(Rounded Button)} {(Square Button)} ifelse} {"
             "dup /Check eq {pop " + V("ButtonWidth") + " 12 lt {(Small Checkbox)} {(Checkbox)} ifelse} {"
             "dup /Transparent eq {pop pop (Transparent Button)} {"
             "pop " + V("Alternating?") + " {(Alternating Drawing)} {(Drawing)} ifelse} ifelse} ifelse} ifelse")
    apply = ("Label (Rounded Button) eq {dup /ButtonType /Push put /Round 10 put} {"
             "Label (Square Button) eq {dup /ButtonType /Push put /Round 0 put} {"
             "Label (Transparent Button) eq {/ButtonType /Transparent put} {"
             "Label (Checkbox) eq {dup /ButtonType /Check put /ButtonWidth 14 put} {"
             "Label (Small Checkbox) eq {dup /ButtonType /Check put /ButtonWidth 10 put} {"
             "Label (Drawing) eq {dup /ButtonType /Drawing put /Alternating? false put} {"
             "dup /ButtonType /Drawing put /Alternating? true put} ifelse} ifelse} ifelse} ifelse} ifelse} ifelse")
    s.pulldown('ButtonType', 416, y, 128, ['Rounded Button', 'Square Button', 'Transparent Button', 'Checkbox',
                                           'Small Checkbox', 'Drawing', 'Alternating Drawing'], choice(reset, apply), h=22)
    # The drawing of a drawing button (its states piled bottom to top, for an alternating one).
    s.drawtool('Drawing', 15, 38, 530, H - 80, proto(
        V("DrawingData"), "GetValue", "/DrawingData CurrentValue put", edited='false'))


def field_sheet(s, H):
    y = H - 35
    s.label('Adjust:', 10, y, 100)
    s.pulldown('Adjust', 113, y, 110, ['Left', 'Center', 'Right'],
               enum('Adjust', [('Left', '/Left'), ('Center', '/Center'), ('Right', '/Right')]), h=22)
    label_field(s, 'Focus Number:', 'FocusNr', numfield('FocusNr'), 230, y, 115, 40, number=True)
    swatch(s, 'SelectionColor', 'Selection:', 'SelectionColor', y - 3)
    y -= 32
    label_field(s, 'Value:', 'Value', strfield('Value'), 10, y, 100, 290)
    swatch(s, 'ScrollColor', 'Scroll:', 'ScrollColor', y - 3)
    y -= 32
    label_field(s, 'Max length:', 'MaxLength', numfield('MaxLength'), 10, y, 100, 40, number=True)
    swatch(s, 'ScrollFill', 'Scroll Fill:', 'ScrollFill', y - 3)
    y -= 30
    for i, (comp, text, slot) in enumerate([('Editable', 'Editable', 'Editable?'), ('Transparent', 'Transparent', 'EditTrans?'),
                                            ('Boxed', 'Boxed', 'EditBox?'), ('Number', 'Number', 'Number?')]):
        s.check(comp, text, 113 + i * 105, y, 100, checkbox(slot))


def text_sheet(s, H):
    y = H - 35
    s.label('Adjust:', 10, y, 100)
    s.pulldown('Adjust', 113, y, 110, ['None', 'Wrap', 'Left', 'Center', 'Right'],
               enum('Adjust', [('None', '/None'), ('Wrap', '/Wrap'), ('Left', '/Left'), ('Center', '/Center'), ('Right', '/Right')]), h=22)
    label_field(s, 'Focus Number:', 'FocusNr', numfield('FocusNr'), 230, y, 115, 40, number=True)
    swatch(s, 'SelectionColor', 'Selection:', 'SelectionColor', y - 3)
    s.label('Value:', 10, y - 30, 100)
    s.text('Value', 113, 40, 300, y - 45, proto(V("Value") + " dup type /stringtype ne {pop ()} if", "Value", "/Value CurrentValue put"))
    swatch(s, 'ScrollColor', 'Scroll Act:', 'ScrollColor', y - 38)
    swatch(s, 'ScrollFill', 'Scroll Fill:', 'ScrollFill', y - 73)
    checkcol(s, [('Editable', 'Editable', 'Editable?'), ('Scrollbar', 'Scrollbar', 'Scroll?'),
                 ('Transparent', 'Transparent', 'EditTrans?'), ('Boxed', 'Boxed', 'EditBox?'),
                 ('AutoIndent', 'AutoIndent', 'EditAutoIndent?')], 425, y - 100)


def list_sheet(s, H):
    y = H - 35
    s.label('Value:', 10, y, 100)
    s.text('Value', 113, 70, 300, y - 45, linestext('Value'))
    swatch(s, 'SelectionColor', 'Selection:', 'SelectionColor', y - 3)
    swatch(s, 'ScrollColor', 'Scroll Act:', 'ScrollColor', y - 38)
    swatch(s, 'ScrollFill', 'Scroll Fill:', 'ScrollFill', y - 73)
    checkcol(s, [('Editable', 'Editable', 'Editable?'), ('Required', 'Required', 'Required?'),
                 ('Exclusive', 'Exclusive', 'Exclusive?'), ('Boxed', 'Boxed', 'Boxed?')], 425, y - 100)
    label_field(s, 'Focus Number:', 'FocusNr', numfield('FocusNr'), 245, 40, 120, 40, number=True)


def pulldown_sheet(s, H):
    y = H - 35
    label_field(s, 'Label:', 'Label', strfield('Label'), 10, y, 100, 290)
    swatch(s, 'ShadowColor', 'Shadow:', 'ShadowColor', y - 3)
    y -= 32
    s.label('Menu Font:', 10, y, 100)
    s.field('MenuFontName', 113, y, 250, namefield('MenuFontName'))
    s.pulldown('MenuFontSize', 368, y, 34, SIZES, choice(V("MenuFontSize") + " cvi 20 string cvs", "/MenuFontSize Label cvi put"), h=22)
    swatch(s, 'MenuFillColor', 'Menu Fill:', 'MenuFillColor', y - 3)
    y -= 30
    s.label('Value:', 10, y, 100)
    s.text('Value', 113, 40, 300, y - 15, linestext('Value'))
    s.check('Shadow', 'Shadow', 425, 70, 120, proto(V("ShadowSize") + " 0 gt {1} {0} ifelse", "Value 1 eq",
                                                    "/ShadowSize CurrentValue {3} {0} ifelse put"))
    s.check('SetLabel', 'Set label', 425, 46, 120, checkbox('SetLabel?'))


def slider_sheet(s, H):
    y = H - 35
    label_field(s, 'Min:', 'MinValue', numfield('MinValue', False), 10, y, 45, 45, number=True)
    label_field(s, 'Value:', 'Value', numfield('Value', False), 108, y, 50, 45, number=True)
    label_field(s, 'Max:', 'MaxValue', numfield('MaxValue', False), 210, y, 40, 45, number=True)
    swatch(s, 'ValueColor', 'Value:', 'ValueColor', y - 3)
    y -= 30
    s.label('Type:', 10, y, 100)
    s.pulldown('SliderType', 113, y, 140, ['Bar', 'ScrollBar'], enum('SliderType', [('Bar', '/Bar'), ('ScrollBar', '/ScrollBar')]), h=22)
    y -= 30
    for i, (comp, text, slot) in enumerate([('Editable', 'Editable', 'Editable?'), ('Vertical', 'Vertical', 'Vertical?'),
                                            ('ShowValue', 'Show value', 'ShowValue?'), ('Boxed', 'Boxed', 'Box?')]):
        s.check(comp, text, 113 + i * 110, y, 105, checkbox(slot))


def colorselect_sheet(s, H):
    label_field(s, 'Label:', 'Label', strfield('Label'), 10, H - 35, 100, 300)


def drawtool_sheet(s, H):
    # The drawing itself, in a graphics editor, and the editor's own colors and switches.
    s.drawtool('Drawing', 15, 38, 390, H - 50, proto("/GetValue exch send", "GetValue",
                                                    "[CurrentValue] /SetValue 3 -1 roll Send", edited='false'))
    for i, (comp, text, slot) in enumerate([('ActiveColor', 'Scroll:', 'ActiveColor'), ('PaperColor', 'Paper:', 'PaperColor'),
                                            ('PaperOutsideColor', 'Border:', 'PaperOutsideColor'), ('GridColor', 'Grid:', 'GridColor'),
                                            ('MarkerColor', 'Markers:', 'MarkerColor')]):
        swatch(s, comp, text, slot, H - 40 - i * 33, x=415, w=130)
    checkcol(s, [('Editable', 'Editable', 'Editable?'), ('GridLines', 'Grid lines', 'GridLines?')], 415, H - 210)


def rest_sheet(s, H):
    s.label('Its other properties, as PostScript: edit them and Apply.', 15, H - 35, 500, adjust='/Left')
    s.text('Rest', 15, 38, 525, H - 80, REST)


class_sheet('ButtonProps', 290, button_sheet, 'The properties of a Button: its label, its type, and the drawing of a drawing button.')
class_sheet('FieldProps', 165, field_sheet, 'The properties of a Field, a single line of text.')
class_sheet('TextProps', 250, text_sheet, 'The properties of a Text, a multi line text editor.')
class_sheet('ListProps', 245, list_sheet, 'The properties of a List: its items, one a line.')
class_sheet('PullDownProps', 260, pulldown_sheet, 'The properties of a PullDown: its label and its menu, one item a line, indented for a pull right menu.')
class_sheet('SliderProps', 130, slider_sheet, 'The properties of a Slider.')
class_sheet('ColorSelectProps', 80, colorselect_sheet, 'The properties of a ColorSelect: its label.')
class_sheet('DrawToolProps', 300, drawtool_sheet, 'The properties of a DrawTool: its drawing and the editor itself.')
def panel_sheet(s, H):
    s.label('A TNT OPEN LOOK widget, wrapped as a HyperLook object:', 15, H - 35, 500, adjust='/Left')
    s.label('what it does is in its script and its class.', 15, H - 57, 500, adjust='/Left')
    label_field(s, 'Cursor:', 'Cursor', namefield('Cursor'), 10, H - 90, 100, 120)


class_sheet('SimCityPanelProps', 140, panel_sheet, "The properties of one of SimCity's TNT widgets: the editor and map views, the pie menu, the buttons, fields and sliders.")
class_sheet('CardObjectProps', 300, rest_sheet, 'The properties of an object with no sheet of its own, as PostScript.')
print('ok')
