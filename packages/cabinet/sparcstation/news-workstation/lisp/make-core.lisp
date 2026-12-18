;;; CMU CL 18a's lisp.core with CLX and Hemlock loaded, saved over library:lisp.core: what
;;; lib/config does when both are chosen. make-garnet.sh runs it from the plain core.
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
(load "library:subsystems/clx-library")
(load "library:subsystems/hemlock-library")
(format t "~&Features now include CLX: ~a, Hemlock: ~a~%" (and (member :clx *features*) t) (and (find-package "HEMLOCK") t))
(ext:save-lisp "library:lisp.core")
