;;; What garnet.core starts with: a few names for the demos, said when it starts. Loaded into
;;; the core by save-garnet.lisp, and from /usr/local/bin/garnet each time it starts.
(in-package :common-lisp-user)
(defun demos ()
  "The Garnet demos controller: one window with a button for each demo."
  (funcall (intern "DO-GO" (find-package "DEMOS-CONTROLLER"))))
(defun tour ()
  "The Garnet tour: load it, then follow the tour in the manual."
  (load (merge-pathnames "tour" common-lisp-user::garnet-demos-pathname)))
(defun hello ()
  (format t "~&Garnet 3.0, Brad Myers's group at Carnegie Mellon, 1987-1994, on CMU Common Lisp 18a.
  (demos)             the demos controller: a button for each demo
  (gilt:do-go)        Gilt, the interface builder
  (lapidary:do-go)    Lapidary, drawing behaviors by example
  (c32:do-go)         C32, a spreadsheet of an object's slots and formulas
  (ext:quit)          leave~%"))
