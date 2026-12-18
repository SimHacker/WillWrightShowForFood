;;; Loads all of Garnet from its binaries, lets go of the display, and saves the Lisp as
;;; garnet.core. /usr/local/bin/garnet starts it and calls (opal:reconnect-garnet).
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
(setf ext:*gc-verbose* nil)
(dolist (part '(load-multifont-p load-gesture-p load-aggregraphs-p load-gadgets-p load-demos-p
                load-gilt-p load-c32-p load-lapidary-p))
  (proclaim `(special ,part))
  (setf (symbol-value part) t))
(load "/usr/local/lib/garnet/garnet-loader")
(load "/usr/local/lib/garnet/start.lisp" :if-does-not-exist nil)
(opal:disconnect-garnet)
(format t "~&GARNET LOADED, SAVING~%")
(ext:save-lisp "/usr/local/lib/garnet/garnet.core")
