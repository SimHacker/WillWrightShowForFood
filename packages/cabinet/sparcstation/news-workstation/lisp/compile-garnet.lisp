;;; Compiles all of Garnet 3.0, the way FTPINSTR.UNIX says: prepare, the loader, the compiler.
;;; make-garnet.sh runs it in /usr/local/lib/garnet with DISPLAY set, from a core with CLX.
(setf *compile-verbose* nil *compile-print* nil)
(setf ext:*gc-verbose* nil)
(load "/usr/local/lib/garnet/garnet-prepare-compile")
(load "/usr/local/lib/garnet/garnet-loader")
(load "/usr/local/lib/garnet/garnet-compiler")
(format t "~&GARNET COMPILED~%")
(ext:quit)
