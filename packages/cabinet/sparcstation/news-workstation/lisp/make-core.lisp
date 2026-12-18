;;; CMU CL 18a's lisp.core with CLX and Hemlock loaded, saved over library:lisp.core: what
;;; lib/config does when both are chosen. make-garnet.sh runs it from the plain core.
(load "library:subsystems/clx-library")
(load "library:subsystems/hemlock-library")
(format t "~&Features now include CLX: ~a, Hemlock: ~a~%" (and (member :clx *features*) t) (and (find-package "HEMLOCK") t))
(ext:save-lisp "library:lisp.core")
