;;; Compiles all of Garnet 3.0, the way FTPINSTR.UNIX says: prepare, the loader, the compiler.
;;; make-garnet.sh runs it in /usr/local/lib/garnet with DISPLAY set, from a core with CLX.
;;; An error with a way to continue (a redefinition, say) is printed and continued; any other
;;; prints what it was and where, and quits, instead of waiting in the debugger.
(setf *debugger-hook*
      (lambda (c hook)
        (declare (ignore hook))
        (let ((go-on (find-restart 'continue c)))
          (format t "~&~%LISP ERROR~:[~; (continuing)~]: ~a~%" go-on c)
          (finish-output)
          (when go-on (invoke-restart go-on))
          (ignore-errors (debug:backtrace 15))
          (finish-output)
          (ext:quit))))
(setf *compile-verbose* nil *compile-print* nil)
(setf ext:*gc-verbose* nil)
(load "/usr/local/lib/garnet/garnet-prepare-compile")
(load "/usr/local/lib/garnet/garnet-loader")
(load "/usr/local/lib/garnet/garnet-compiler")
(format t "~&GARNET COMPILED~%")
(ext:quit)
