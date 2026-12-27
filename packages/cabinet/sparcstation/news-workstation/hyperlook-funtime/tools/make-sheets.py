# The editor's sheets, ScriptProps, ObjectProps and StackFrameProps, made from Arthur van Hoff's
# ForeignScriptProps.stack (April 1992, arthur/etc-stack.old/, from Arthur's etc/stack.old/ on the bar tape), the one
# surviving sheet of the 1.5 editor: its window, parts and controller, with a new Apply each.
#   python3 tools/make-sheets.py funtime/HyperLook/stacks/system
import re, sys
import os
SRC = open(os.path.join(os.path.dirname(__file__), '..', 'arthur', 'etc-stack.old', 'ForeignScriptProps.stack')).read()
OUT = sys.argv[1]  # funtime/HyperLook/stacks/system
esc = lambda t: t.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')

COMMON = r"""/TARGET null def
/SENDER null def
/NEWSTACK null def
/NEWTYPE null def

% proc --
% Run proc, but if the text was changed and not applied, ask first.
/AskUser {
	TARGET null ne Showing? and
	/Changed? /Text LookupObject send and {
		[TARGET Object2Str
		(Throw away changes to the WHAT of %) sprintf
		3 -1 roll null] /InitResponse /Confirm Send
	} {cvx exec} ifelse
} def

% The line at the top: the object, and its stack when it is not the stack.
/ShowTarget {
	[TARGET Object2Str /MyStack TARGET send dup TARGET ne {
		Object2Str exch (% on %) sprintf
	} {pop} ifelse] /SetValue /Object Send
} def

% Say something under the text.        % string --
/Say { [exch] [exch] /SetValue /Errors Send } def

/OnClose {
	/TARGET null def
	/SENDER null def
} def

% stack type --
% Another sheet wants this one's place: give it up, and show that one in its own place.
/ReplaceModal {
	/NEWTYPE exch def /NEWSTACK exch def
	{MyStack HideStack NEWSTACK NEWTYPE ShowModalStack} AskUser
} def

% The object or its stack was deleted: go away.
/CheckDelete {
	Sender Self ne TARGET null ne and {
		/MyStack TARGET send Sender eq Sender TARGET eq or {
			Self HideStack
		} if
	} if
} def

/Reset {/ReallyReset AskUser} def
/Done {{MyStack HideStack} AskUser} def
"""

SCRIPT = COMMON.replace('WHAT', 'script') + r"""
/ReallyReset {
	/TARGET SENDER def
	ShowTarget
	[TARGET /Script //nullstring ?get] /SetValue /Text Send
	[//nullarray] /SetValue /Errors Send
} def

% --
% Start on the object that sent Init (GraphObject's ScriptInfo).
/Init {
	/SENDER Sender def
	{ReallyReset Self /pProperties ShowModalStack} AskUser
} def

% --
% Install the script (CardObject's SetScript: OnClose, the new script, ReInit, OnOpen). On an
% error, PostScriptError shows it; the text stays as typed, to fix and apply again.
/Apply {
	TARGET null ne {
		/Text LookupObject dup /Value get
		/SetScript TARGET send dup not
		3 -1 roll /Changed? 3 -1 roll put
		{(Script installed)} {
			dictbegin
				/$Trace ScriptError def
				/$Receiver TARGET def
				/$SendMeth /SetScript def
				/$SendArgs //nullarray def
			dictend [exch] /Init /PostScriptError Send
			(Not installed: the script has an error)
		} ifelse
		Say
		/MyStack TARGET send /Updated? true put
	} if
} def
"""

PROPS = COMMON.replace('WHAT', 'properties') + r"""
% Names this sheet does not show: where the object is in the stack, and what it is.
/Hidden dictbegin
	/ObjectParent dup def /LocalDict dup def /MyStack dup def /ParentDictArray dup def
	/ObjectType dup def /Script dup def /ObjectName dup def /CardList dup def /Objects dup def
	/MyCanvas dup def /CurrentCard dup def /CurrentBack dup def /ObjectDict dup def
dictend def

% value -- bool
% Shown as text: anything but a dictionary (an object, a drawing), or an array holding one.
/Simple? {
	dup type /dicttype eq {pop false} {
		dup type /arraytype eq {true exch {Simple? and} forall} {pop true} ifelse
	} ifelse
} def

/PropFile (USER) getenv (/tmp/hyperlook.props.%) sprintf def
/PROPS null def

% -- string
% Every persistent property of the object, as "/name value def", one a line: what a stack file
% keeps of it (save15.ps). The values come from the object, so a class's default shows too.
/PropText {
	PropFile (w) file
	/persistent TARGET send {
		Hidden 1 index known {pop} {
			dup {load} TARGET send dup Simple? {
				exch 2 index exch writeobj
				1 index 32 write
				1 index exch writeobj
				dup ( def\n) writestring
			} {
				pop 1 index (% ) writestring 1 index exch writeobj
				dup ( holds objects: not shown here\n) writestring
			} ifelse
		} ifelse
	} forall
	closefile
	PropFile (r) file dup 60000 string readstring pop dup length string copy exch closefile
} def

/ReallyReset {
	/TARGET SENDER def
	ShowTarget
	[PropText] /SetValue /Text Send
	[//nullarray] /SetValue /Errors Send
} def

% --
% Run the text in a dictionary of its own, then put each name into the object; its place and
% size (Matrix, Width, Height) go through Reshape, so it is drawn again where it now is.
/Apply {
	TARGET null ne {
		mark /Text LookupObject /Value get
		{40 dict begin cvx exec currentdict end} stopped {
			cleartomark (Not applied: the text has an error) Say
		} {
			exch pop /PROPS exch def
			NIL /HideHilite /MyStack TARGET send Send
			TARGET /CardList known not {NIL /Damage TARGET Send} if
			PROPS {
				1 index dup /Matrix eq exch dup /Width eq exch /Height eq or or
				{pop pop} {{promote} TARGET send} ifelse
			} forall
			PROPS /Matrix known PROPS /Width known or PROPS /Height known or {
				PROPS /Matrix known {PROPS /Matrix get} {{Matrix} TARGET send} ifelse
				dup 4 get exch 5 get
				PROPS /Width known {PROPS /Width get} {{Width} TARGET send} ifelse
				PROPS /Height known {PROPS /Height get} {{Height} TARGET send} ifelse
				4 array astore /Reshape TARGET Send
			} if
			TARGET /CardList known {NIL /Redisplay TARGET Send} {
				NIL /OnSize TARGET Send
				NIL /Damage TARGET Send
			} ifelse
			NIL /ShowHilite /MyStack TARGET send Send
			/MyStack TARGET send /Updated? true put
			/PROPS null def
			ReallyReset
			(Applied) Say
		} ifelse
	} if
} def
"""


HELP = COMMON.replace('WHAT', 'help text') + r"""
/ReallyReset {
	/TARGET SENDER def
	ShowTarget
	[TARGET /GetHelpText exch send dup null eq {pop ()} if] /SetValue /Text Send
	[//nullarray] /SetValue /Errors Send
} def

% --
% Start on the object that sent Init (GraphObject's HelpInfo).
/Init {
	/SENDER Sender def
	{ReallyReset Self /pProperties ShowModalStack} AskUser
} def

% --
% The text is the object's HelpText, shown by the Help key over it.
/Apply {
	TARGET null ne {
		/Text LookupObject dup /Value get /HelpText exch {promote} TARGET send
		/Changed? false put
		(Help text applied) Say
		/MyStack TARGET send /Updated? true put
	} if
} def
"""

def make(name, script, title, init, props_button):
    s = SRC
    a = s.index('/Stack(ForeignScriptProps)(') + len('/Stack(ForeignScriptProps)(')
    b = s.index(')BO\n[1 0 0 1 0 0] 553 566 null null DG')
    s = s[:a].replace('ForeignScriptProps', name) + esc(script + init) + s[b:]
    s = s.replace('% Creator: arthur', '% Creator: arthur, made into ' + name + ' for HyperLook Funtime')
    # the Errors list: only SetErrors kept
    a = s.index('DO /List(Errors)(') + len('DO /List(Errors)(')
    b = s.index(')BO', a)
    s = s[:a] + s[b:]
    s = s.replace('[(compilation successful)]', '[]')
    s = s.replace('/Selection [0] def\n/Exclusive? true def\n/Required? true def', '/Selection [] def\n/Exclusive? true def\n/Required? false def')
    # the text: named Text, empty, Return is a new line (no Action)
    a = s.index('/Text(Script)(') ; b = s.index(')BO', a)
    s = s[:a] + '/Text(Text)(' + s[b:]
    s = s.replace('(int x;\\n\\nint Action\\(\\)\\n{\\n\\treturn x = 2;\\n})', '()')
    s = s.replace('[(Object Script)\n] TE', '[(' + title + ')\n] TE')
    s = s.replace('(Button\\(Test\\) on Stack\\(Untitled-#1\\))', '()')
    # the left button
    old = "/Button(#4)(/Action {\t% --\n\tNIL /Info /TARGET MyStack send Send\n} def)BO"
    assert old in s
    s = s.replace(old, '/Button(#4)(' + esc(props_button[0]) + ')BO')
    s = s.replace('0 (Props) DC', '0 (' + props_button[1] + ') DC')
    s = s.replace('/Cdate (Thu 16 Jan 1992 14:43) def', '/Cdate (Sat 27 Dec 2026) def')
    s = s.replace('/Creator (arthur) def', '/Creator (funtime) def')
    head = (f"% HyperLook/stacks/system/{name}.stack: {title}, the stack editor's sheet for "
            + {"ScriptProps": "an object's script", "HelpProps": "an object's help text", "StackFrameProps": "a stack's properties"}[name] + "\n"
            "%\n% Funtime source, new in Funtime (27 December 2026), not in what shipped: made from Arthur van Hoff's\n"
            "% ForeignScriptProps.stack of April 1992 (EDITOR.md, section 4), the one sheet of the editor's that\n"
            "% survives, keeping its window, its parts and its controller (TARGET, SENDER, AskUser, ReallyReset,\n"
            "% ReplaceModal, CheckDelete), with its own Apply. Written by Claude Opus 5.5 (medium effort).\n%\n")
    open(f'{OUT}/{name}.stack', 'w').write(head + s)

make('ScriptProps', SCRIPT, 'Object Script', '',
     ("/Action {\t% --\n\tNIL /Info /TARGET MyStack send Send\n} def", 'Props'))
make('StackFrameProps', PROPS, 'Stack Properties',
     "\n% --\n% From StackFrame's Info.\n/Init {\n\t/SENDER Sender def\n\t{ReallyReset Self /Properties ShowModalStack} AskUser\n} def\n",
     ("/Action {\t% --\n\tNIL /ScriptInfo /TARGET MyStack send Send\n} def", 'Script'))
print('ok')
make('HelpProps', HELP, 'Object Help', '',
     ("/Action {\t% --\n\tNIL /Info /TARGET MyStack send Send\n} def", 'Props'))
