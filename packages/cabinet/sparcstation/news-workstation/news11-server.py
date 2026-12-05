#!/usr/bin/env python3
"""Readies a copy of Sun's NeWS 1.1 server source for SunOS 4.1.4 and the SPARCstation 1's cgthree.

    news11-server.py SERVER_DIR      (SERVER_DIR is SUN/src/server; changed in place)

news11-build.sh runs it. The tree is the one of 1991 in Code/NeWS/old/NeWS.tgz, whose
nucleus/operators.h is empty; the caller puts in the whole one first. That operators.h, of January 1990, has acceptconnection call
an accept_connect that nothing in the tree defines (the server of 1989 calls accept itself), so
os/sunos/SunOSI.c gets one that accepts. The source is Sun's and stays off every published disk; only
this file is in git.

The cg3: the server brings its own pixrect drivers (dev/sunw/pixrectint.c), whose ops vector has
NeWS's shape entries after libpixrect's. It has none for the cg3, so libpixrect's pr_makefun
finds SunOS 4.1.4's own cg3_make, whose ops vector is libpixrect's shorter one, and the server
aborts. This appends a cg3_make that the server's link takes instead: the frame buffer as a
depth 8 memory pixrect, mapped at the driver's CG3_MMAP_OFFSET, with the colour map through the
driver. It maps the frame buffer itself: 4.1.4 libpixrect's pr_makefromfd, which bw2_make uses,
faults when given that offset.

SunOS 4.1.4's compiler and headers: its cc will not take the address of a function's result,
which three places do with make_growable_object; it has no Sun-1 bw1 headers, which pixrectint.c
includes though INCLBW1 is off; its win_screen.h declares struct singlecolor, which the server's
own pixrect.h already has; and its make's built-in .c.o rule turns TARGET_ARCH=-sparc into
-target sparc, a cross compile, so each Makefile gets its own .c.o (TARGET_ARCH stays -sparc,
which the Makefiles use in file names, and which tells nucleus to compile PostScript.c
unoptimised).
"""
import os, sys

CG3 = r'''

/*
 * cg3, the SPARCstation 1's 8 bit colour frame buffer: a memory pixrect over the frame buffer,
 * which the driver maps at CG3_MMAP_OFFSET, with the colour map through the driver.
 */
#include <sun/fbio.h>

#define	CG3_MMAP_OFFSET	0x04000000

static	int cg3_fd;		/* not initialised: cc -R puts initialised data in the text */
int	cg3_destroy(), cg3_putcolormap(), cg3_getcolormap();

struct	pixrectops cg3_ops = {
	mem_rop,
#ifdef PREVIEW
	mem_stencil,
	mem_batchrop,
#else
	Missing /*mem_stencil*/,
	Missing /*mem_batchrop*/,
#endif
	0,
	cg3_destroy,
	mem_get,
	mem_put,
	mem_vector,
	mem_region,
	cg3_putcolormap,
	cg3_getcolormap,
	mem_putattributes,
	mem_getattributes,
	mem_shapetext,
	generic_shaperop,
	mem_shapecurve,
	generic_shapevector,
	generic_replrop,
};

struct pixrect *
cg3_make(fd, size, depth)
	int	fd;
	struct	pr_size size;
	int	depth;
{
	register struct pixrect *pr;
	register struct mpr_data *md;
	int	linebytes = mpr_linebytes(size.x, depth);
	caddr_t	va;

	if ((fd = dup(fd)) < 0)
		return (0);
	va = mmap((caddr_t) 0, linebytes * size.y, PROT_READ | PROT_WRITE, MAP_SHARED,
		fd, (off_t) CG3_MMAP_OFFSET);
	if (va == (caddr_t) -1) {
		perror("cg3_make: mmap");
		close(fd);
		return (0);
	}
	pr = alloctype(struct pixrect);
	md = alloctype(struct mpr_data);
	if (pr == 0 || md == 0) {
		munmap(va, linebytes * size.y);
		close(fd);
		return (0);
	}
	pr->pr_ops = &cg3_ops;
	pr->pr_canvas = 0;
	pr->pr_size = size;
	pr->pr_depth = depth;
	pr->pr_data = (caddr_t) md;
	md->md_linebytes = linebytes;
	md->md_image = (short *) va;
	md->md_offset.x = md->md_offset.y = 0;
	md->md_primary = -1 - fd;
	md->md_flags = MP_DISPLAY;
	cg3_fd = fd;
	return (pr);
}

cg3_destroy(pr)
	struct pixrect *pr;
{
	register struct mpr_data *md;

	if (pr == 0)
		return (0);
	if (md = mpr_d(pr)) {
		if (md->md_primary) {
			munmap((caddr_t) md->md_image, md->md_linebytes * pr->pr_size.y);
			close(-1 - md->md_primary);
		}
		free(md);
	}
	free(pr);
	return (0);
}

static
cg3_cmap(pr, op, index, count, red, green, blue)
	struct pixrect *pr;
	int	op, index, count;
	unsigned char *red, *green, *blue;
{
	struct fbcmap cmap;
	int	fd = mpr_d(pr)->md_primary < 0 ? -1 - mpr_d(pr)->md_primary : cg3_fd;

	cmap.index = index;
	cmap.count = count;
	cmap.red = red;
	cmap.green = green;
	cmap.blue = blue;
	return (ioctl(fd, op, &cmap) == -1 ? PIX_ERR : 0);
}

cg3_putcolormap(pr, index, count, red, green, blue)
	struct pixrect *pr;
	int	index, count;
	unsigned char *red, *green, *blue;
{
	return (cg3_cmap(pr, FBIOPUTCMAP, index, count, red, green, blue));
}

cg3_getcolormap(pr, index, count, red, green, blue)
	struct pixrect *pr;
	int	index, count;
	unsigned char *red, *green, *blue;
{
	return (cg3_cmap(pr, FBIOGETCMAP, index, count, red, green, blue));
}
'''

BODY_OF_OBJECT = '''
static struct body *
body_of_object(o)
	struct object o;
{
	return (body_of(&o));
}
'''

server = sys.argv[1]


def edit(name, change):
	path = os.path.join(server, name)
	src = open(path, encoding="latin-1").read()
	new = change(src, path)
	os.chmod(path, 0o644)
	open(path, "w", encoding="latin-1").write(new)


def once(src, old, new, path):
	if src.count(old) != 1:
		sys.exit(f"{path}: {old.strip()!r} is not there exactly once")
	return src.replace(old, new)


if os.path.getsize(os.path.join(server, "nucleus/operators.h")) == 0:
	sys.exit("nucleus/operators.h is empty; put in the whole one first")


def pixrectint(src, path):
	if "cg3_make" in src:
		sys.exit(path + ": already has a cg3_make")
	if "\nbw2_make(fd, size, depth)\n" not in src:
		sys.exit(path + ": not the pixrectint.c this was written for (no bw2_make)")
	src = once(src, "#include <pixrect/bw1reg.h>\n#include <pixrect/bw1var.h>\n",
		"#ifdef INCLBW1\n#include <pixrect/bw1reg.h>\n#include <pixrect/bw1var.h>\n#endif\n", path)
	return src + CG3


def growable(src, path):
	n = src.count("body_of(&make_growable_object(")
	if n == 0:
		sys.exit(path + ": no body_of(&make_growable_object(")
	src = src.replace("body_of(&make_growable_object(", "body_of_object(make_growable_object(")
	return once(src, '#include "PostScript.h"\n', '#include "PostScript.h"\n' + BODY_OF_OBJECT, path)


ACCEPT_CONNECT = '''

accept_connect(fd)
	int	fd;
{
	struct sockaddr_in addr;
	int	len = sizeof addr;

	return (accept(fd, (struct sockaddr *) &addr, &len));
}
'''


def sunosi(src, path):
	if "accept_connect" in src:
		sys.exit(path + ": already has an accept_connect")
	return once(src, "#include <sunwindow/win_screen.h>\n",
		"#define singlecolor ws_singlecolor\n#include <sunwindow/win_screen.h>\n#undef singlecolor\n",
		path) + ACCEPT_CONNECT


COMPILE = """
# SunOS 4.1.4's built-in .c.o passes -target sparc, which its cc takes for a cross compile.
.c.o:
	$(CC) $(CFLAGS) $(CPPFLAGS) -c $<
"""


def makefile(src, path):
	if "\n.c.o:" in src:
		sys.exit(path + ": already has a .c.o rule")
	return src + COMPILE


for d in ["nucleus", "graphics", "os/sunos", "dev/sunw", "../lib/NeWS"]:
	edit(os.path.join(d, "Makefile"), makefile)
edit("dev/sunw/pixrectint.c", pixrectint)
edit("nucleus/input.c", growable)
edit("nucleus/objects.c", growable)
edit("os/sunos/SunOSI.c", sunosi)
