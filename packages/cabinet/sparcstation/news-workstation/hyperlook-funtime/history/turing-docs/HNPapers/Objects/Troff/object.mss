.nr PS 11
.nr VS 15
.nr PD 24
.nr PO 1.2i
.RP
.TL
\s+2The Object in HyperNeWS\s-2
.AU
\s+2Tim Niblett (tim@turing.ac.uk)\s-2\(dg
.AI
\s+2The Turing Institute
University of Strathclyde\s-2
.FS
\(dgAddress for correspondence: \fIThe Turing Institute,
George House, 36 North Hanover St., GLASGOW G1 2AD\fP.
.FE
.AB
.nr VS 13
.LP
HyperNeWS is an object-oriented User Interface Design Environment,
which is designed to allow  anyone, from novice to seasoned professional,
to develop a very wide range of user interfaces.  It uses a completely
different model from the toolkit-based approaches of Xtk, Xview, Motif etc.
.LP
Central to the fulfillment of the design goals is the notion of object
used in HyperNeWS.  This notion is explained and justified in the context
of the HyperNeWS2.0 system, which is under development.
.nr vs 15
.AE
.NH 1
Introduction
.LP
Graphical User Interfaces (GUIs) can make life much easier for the
users of computer systems.  Unfortunately they can make life more
difficult for programmers. We consider three areas where difficulties
can arise.
.IP \(bu
Simple interfaces can require a large amount of code to
specify. 
.IP \(bu
Toolkits are layered.  A large amount must be learnt to
progress between layers, and for all but the simplest tasks the
top-level layer is usually unsatisfactory.
.IP \(bu
It is often difficult to make a clean separation between
application and interface.
.LP
HyperNeWS is an attempt to overcome these problems, by providing an
integrated User Interface Development Environment with the following
properties. 
.IP \(bu
Interfaces can be constructed by direct manipulation, thereby
eliminating the need for explicit specification of large parts of an
interface.
.IP \(bu
HyperNeWS provides a complete programming environment,
specifically designed to be progressive and easy to learn.
.IP \(bu
HyperNeWS allows users to separate application code from
interface. Unlike systems such as Sun's Guide, no flexibility is
sacrificed in this separation.
.LP
HyperNeWS is an object-based system.  The model of object which it uses is
central to the design and is the subject of this paper.  In
Section 2 the requirements imposed by the direct
manipulation model are discussed.  Section 3 discusses
the object hierarchy.  Section 4 explains how a novel
classing system provides the ability to modify the system in a natural
manner which enhances the re-use of interface components.
Section 5 contains a discussion of a novel way of
creating objects by composition, and other ways in which HyperNeWS is
programmed. Finally, in Section 6 the advantages of
our design are summarised.

.NH 1
Direct manipulation and persistence
.LP
HyperNeWS is a direct manipulation interface.  Users can perform the
following functions by use of the mouse and keyboard, with no
programming.
.IP \(bu
Create a new instance of a class of object.
.IP \(bu
Copy and paste both individual objects and object
hierarchies, and their behaviour.
.IP \(bu
Position and size objects.
.IP \(bu
Set object properties such as colors and name.
.LP
Objects are organised hierarchically at runtime to provide maximum
flexibility in the design of interfaces.  Every object can contain
others, and objects are edited in the context of their parents, as
shown in Figure 1. This provides a general-purpose
mechanism for editing arbitrary hierarchies of objects in a natural
way.
.KF
Figure 1 (editcontext2.ps)
.LP
************
.LP
Direct manipulation in context
.LP
***********
.KE

.NH 2
Persistence
.LP
HyperNeWS is fully programmable. Classes which are created and programmed
by users have exactly the same status as classes provided with the
system.  For direct manipulation to be usable it must be possible to
save and restore objects, which implies some form of persistence.  The
programmability of the system means that the file format cannot be
fixed. If an interface can be modified without alteration of its
associated application the interface must be saved separately from the
application.
.LP
The smallest unit that can be saved is the \fIwindow\fP, which
typically contains many objects.  The grain of persistence is
extremely important here.  Many systems save an image to disk; it is
more difficult to find a finer grain. A window makes sense, since it
is the smallest run-time component that can exist without a parent
object. In many ways the unit of persistence is the individual object,
since this can be copied and pasted, and so is independent of its
context.  When objects are saved only enough information is saved to
reconstruct the object: broadly speaking this is the subclass of the
object, and \fIpersistent\fP instance variables.  Two points must be
made about the nature of persistence in HyperNeWS.
.IP (1)
Objects saved under a given version of HyperNeWS can be restored
on another machine running the same version -- the file
contains enough information to reconstruct the object assuming that
the core of HyperNeWS is present.  The assumption about the common core
allows file sizes to be small enough (typically < 10k bytes) to be
mailed.
.IP (2)
The save and restore mechanism is general, it does not have to
be programmed by the user. If this were not the case then the
previous property couldn't hold!
.LP
The implications of persistence are visible in many of the design
decisions made about objects, and they will be mentioned in the
following sections.

.NH 1
The object hierarchy
.LP
The objects in HyperNeWS form a tree-structured hierarchy at runtime.  The
issue of naming and object reference is always important in such a
context.  All naming in HyperNeWS is done by paths, similar to the
directory structure of Unix. Names are lexically distinguished
with an initial \*Q@\*U.  This mechanism is made somewhat simpler by
the use of \fIdynamic scope\fP throughout.  This means that \fIdynamic\fP
variables defined in one object are automatically visible
to descendants of that object, unless redefined further down the
hierarchy.  The concept is similar to dynamic binding in Lisp.
The values of instance and class variables automatically override
dynamically scoped variables.  Dynamic scope has three main uses.
.IP (1)
It allows the values of some variables, which maintain the
dynamic object hierarchy, to be automatically inherited when objects
are copied and pasted.  For example Open Look uses pseudo-3D coloring
for objects. To appear realistic any object pasted in to a window
must use these colours --- otherwise it looks ridiculous!
Dynamically scoped colour variables solve this problem, and many
others.
.IP (2)
Space is saved by their use, since a variable only occurs once
in an ancestor, rather than in each instance.  Files on disk are
more compact as well.
.IP (3)
Modularity is encouraged since generic names (used for
addressing) can be used.  For example the window in which an object
resides is always referred to as \verb#@window#, the current focus
is always \verb#@focus#, etc.
.LP

.NH 2
Communication between objects
.LP
HyperNeWS objects can communicate with two classes of entity: other HyperNeWS
objects and external (client) processes which form the main
computational backbone of applications.  These two classes of
communication will be discussed separately.

.NH 2
Inter-Object communication
.LP
There are two ways in which objects can communicate with each other.
The first is a standard object-oriented message sending which ensures
that objects execute methods in the correct context, and return the
results to the sending object.  The second is an unreliable message
send (\fBSend\fP), which is the basis of user-level programming and
has the following properties:
.IP \(bu
It never returns values as messages may cause errors, and {\tt
Send} must always return.
.IP \(bu
If an object cannot handle a message it is passed to its
parent.
.IP \(bu
A message which is not handled by any object in the hierarchy
is passed to an external client (if there is one).
.LP

.NH 2
Communication between HyperNeWS and applications
.LP
A HyperNeWS application typically consists of a client process, coded in a
language such as C, Lisp or Prolog, and a set of HyperNeWS windows.
Communication with external clients is of two kinds: low bandwidth
high-level communication using \fBSend\fP, and high-bandwidth
low(er)-level communication using direct graphics programming.  The
situation for an individual object is shown in Figure 2.
.KF
Figure 2 (implementor.ps)
.LP
************
.LP
Message passing and inplementors of an object
.LP
***********
.KE
The \fIimplementor\fP of an object is a C process.  There are two
broad classes of implementor process.  The first is a server which
provides basic implementation for a class of HyperNeWS objects.  Examples
are a text-editor object (i.e. Emacs) or a video object, with a
single server process which implements the behaviour of all objects of
a certain class within HyperNeWS.  The HyperNeWS server is in charge of
communication with implementors. The second class of implementor is an
application itself which needs to implement graphical operations
beyond the scope of HyperNeWS internally.  An example would be a {\sc
wysiwyg} text editor where the client process needs absolute control
of the text display area.
.LP
This combination of implementors and message-based clients, allows a
very wide range of applications to be processed.  For most simple
applications the message-based approach is more than adequate, and the
level of abstraction possibly allows interfaces to be developed extremely
rapidly, and with a minimum of programming. 
.NH 1
Classes and scripting
.LP
HyperNeWS is an object-based system.  Some of the default set of classes
provided with the system are shown in Figure 3.
.KF
Figure 3 (structure.ps)
.LP
************
.LP
The HyperNeWS class hierarchy
.LP
***********
.KE
Classes are concrete objects, used as templates for the creation of
new objects,more resembling Objective C than C++.  Subclassing is the
main method of programming objects, although it differs in many
respects from the details of more conventional languages because of
the presence of persistence and the direct manipulation roots of
HyperNeWS. Any object can have a script.  The object is then \fIsubclassed\fP
from its parent class, which is always a built-in class
(called a plug-in class) by the script.  At run time an object has
three components.
.IP (1)
Its plug-in class.  This is shared between all objects of this
class.
.IP (2)
Its script.  This is shared by all objects in the system with
the same script.  When an object is copied, the copy shares the
script with the original.  If the copy's script is edited it forms a
new script.  One copy of each relevant script is saved to file with
windows. 
.IP (3)
Its instance variables. The use of dynamic scope (see
Section~\ref{sec:scope}) means that objects typically have very few
instance variables (typically only position and label(s)).  Any
instance variable can be labelled persistent.  The script and the
persistent variables are what is saved of objects.
.LP

.NH 1
Programming
.LP
As discussed in Section 4 it is possible to script
HyperNeWS objects.  It is perfectly possible to write complete
applications without programming HyperNeWS outside direct manipulation.
This involves using the message-passing mechanisms discussed in
Section 3. It is also possible to program HyperNeWS
internally. We shall discuss various aspects of this programming here.

.NH 2
The scripting language
.LP
HyperNeWS uses a C-like scripting language called PdB.  HyperNeWS is
implemented in PostScript inside the X-NeWS server and PdB compiles
directly into PostScript.  The code produced is as efficient as that
produced by hand and facilities are available for source-level
debugging.  If users wish to do graphics programming it is still
necessary to learn the PostScript imaging model.  Initial experience with
PdB has shown it to be vastly preferable to programming in raw
PostScript.  It is especially important since most simple scripts are only a
a handful of lines, and if users have to learn PostScript for this the
learning curve is perceived as being very steep.  The quality of
PdB code is illustrated by the following PdB and PostScript versions
of a function for computing Fibonnacci numbers iteratively.  The PdB
code:
.LP
.KS
int fibi(int n)
{
  int f = 0, g = 1;

  for (; n > 0 ; n--) {
    int t = g;
    g += f;
    f = t;
  }
  return f;
}
.KE
.LP
The PostScript code:
.LP
.KS
/fibi {
  % int -- int
  0 1 3 -1 roll 0 max {
    dup 3 -1 roll add
  } repeat
  pop
} def
.KE
.LP
The most common use of scripts is to alter the run-time behaviour of
objects. This is commonly done to create hypertext systems in the
manner of Apple's hypercard.  The flexibility of HyperNeWS is such that
other programming modes are also possible. We shall discuss two.

.NH 2
Rendering objects
.LP
Every HyperNeWS class has a drawing protocol defined.  It is possible to
alter the visual appearance and behaviour of HyperNeWS objects by altering
their \fBPaint\fP procedures. It is also possible to use PostScript
drawings and images for the visual appearance of objects without
programming. 

.NH 2
Combining objects
.LP
One of the guiding principles of HyperNeWS is that the objects created by
one user should be re-usable by others.  This is possible because of
persistence, and because most objects can be provided with a simple
\fBSend\fP-based interface. It is common for a set of components to
be combined into single functional unit.  For example a set of
check-boxes can be combined to provide an exclusive choice,
scroll-bars can be attached to a graph browser, or a label can be
associated with an object. The hierarchical structure of HyperNeWS allows
sets of objects to be grouped, programmed and re-used in a very
flexible manner.  The hierarchical naming scheme with dynamic scoping
provides a convenient framework for this type of re-use. In much the
same way as subclassing provides for re-use in the class hierarchy, so
grouping provides for re-use in the dynamic hierarchy.

.NH 1
Conclusions and status
.LP
Graphical user interfaces should be very much easier to develop than
they are at present.  The interface is the at the cutting edge of
much software development, and better interfaces can be developed if
better tools are available.
.LP
We believe that a significant improvement in interface development
systems requires a radical analysis of the structure of such systems.
The design of HyperNeWS2.0 has been undertaken in such a spirit, based on
our experience over the past three years with systems which have been
extensively used for research and delivery of software products.
Central to HyperNeWS is the design of objects. The combination of
hierarchy, naming, scope, persistence and programmability has provided
a satisfying and unified model with which to develop user interfaces.
.LP
We have shown the flexibility of our notion of object by demonstrating
that we can provide a direct manipulation environment which can create
Open Look compatible interfaces. Although HyperNeWS provides a fully
interactive prototyping environment performance is comparable in
terms of speed and memory with toolkit-based systems, showing that you
can build your interface and use it.
.LP

.B
\s+2Acknowledgements\s-2
.R

The design and development of HyperNeWS has been supported by a
collaborative research grant from Sun Microsystems.

