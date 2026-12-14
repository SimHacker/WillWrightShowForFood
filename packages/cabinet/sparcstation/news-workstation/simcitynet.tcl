########################################################################
# simcitynet.tcl: SimCityNet for X11 2.17, modernized (SIMCITYNET.md).
# Sourced at the end of res/simcity.tcl, and safe to source again into
# a running SimCity from the Talk line (source ... then Escape).
#
# A player is a screen: unix:0.0 and unix:0.1 are two players with a vote
# each, as in DUX's 2.17, so one workstation with two screens is a
# two-player game. The local host's names ("", unix, localhost, its own
# name) are one host, so unix:0.1 and :0.1 are the same player.
#
# Open on My Other Screen, in the SimCity menu, opens SimCity on the next
# screen of this window's display that has none yet, with no dialog.
#
# Tcl 6: case, not switch. No backslash-n in strings: the recipes that
# type this file into the guest turn it into a newline.
########################################################################


# A window's X display, host and number, without the screen. The local
# host is "" however it was named.
proc SCNDisplay {win} {
  global HostName
  set s [winfo screen $win]
  set c [string last : $s]
  if {$c < 0} {
    return $s
  }
  set host [string range $s 0 [expr "$c - 1"]]
  set dpy [string range $s [expr "$c + 1"] end]
  set dot [string first . $dpy]
  if {$dot >= 0} {
    set dpy [string range $dpy 0 [expr "$dot - 1"]]
  }
  if {("$host" == "unix") || ("$host" == "localhost") ||
      ("$host" == "127.0.0.1") || ("$host" == "$HostName")} {
    set host ""
  }
  return "$host:$dpy"
}


# The player at a window: its display and screen, so ":0.1" for unix:0.1.
proc SCNPerson {win} {
  return "[SCNDisplay $win].[SCNScreenOf $win]"
}


# The screen number of a window's display: 1 for unix:0.1, 0 for unix:0.
proc SCNScreenOf {win} {
  set s [winfo screen $win]
  set dpy [string range $s [expr "[string last : $s] + 1"] end]
  set dot [string first . $dpy]
  if {$dot < 0} {
    return 0
  }
  return [string range $dpy [expr "$dot + 1"] end]
}


proc SCNPeople {} {
  global HeadWindows
  set people {}
  foreach win $HeadWindows {
    if {[catch {SCNPerson $win} p]} continue
    if {[lsearch $people $p] == -1} {
      lappend people $p
    }
  }
  return $people
}


# How many people are voting for name.
proc SCNVoteCount {name} {
  global VotesFor$name
  set seen {}
  foreach head [set VotesFor$name] {
    if {[catch {SCNPerson $head} p]} continue
    if {[lsearch $seen $p] == -1} {
      lappend seen $p
    }
  }
  return [llength $seen]
}


proc IsVotingFor {win name} {
  global VotesFor$name
  if {[catch {SCNPerson $win} p]} {
    return 0
  }
  foreach head [set VotesFor$name] {
    if {[catch {SCNPerson $head} q]} continue
    if {"$q" == "$p"} {
      return 1
    }
  }
  return 0
}


# Casting a vote again takes it back.
proc DoVote {win name notify preview} {
  global VotesFor$name
  set head [WindowLink $win.head]
  if {[IsVotingFor $head $name]} {
    set p [SCNPerson $head]
    set keep {}
    foreach h [set VotesFor$name] {
      if {[catch {SCNPerson $h} q]} continue
      if {"$q" != "$p"} {
        lappend keep $h
      }
    }
    set VotesFor$name $keep
  } else {
    lappend VotesFor$name $head
  }
  UpdateVotesFor$name
  if {[SCNVoteCount $name] >= [NeededVotes]} {
    eval "$notify"
  } else {
    eval "$preview"
  }
}


# As before, counting players by SCNPerson.
proc UpdateVotesFor {name wins} {
  set votes [SCNVoteCount $name]
  set needed [NeededVotes]
  foreach win $wins {
    set head [WindowLink $win.head]
    set but [WindowLink $win.vote]
    if {"$but" == ""} continue
    if {[IsVotingFor $head $name]} {
      set border [max 0 [expr "($needed - $votes) * 2"]]
      $but config -relief sunken
    } else {
      set border [max 0 [expr "($needed - $votes - 1) * 2"]]
      $but config -relief raised
    }
    set pad [expr "12 - $border"]
    $but config -padx $pad -pady $pad
    [WindowLink $win.voteframe] config -borderwidth $border
  }
}


proc UpdatePlayers {} {
  global HeadWindows PlayerWindows
  set players ""
  foreach win $HeadWindows {
    lappend players [winfo screen $win]
  }
  sim Players [llength [SCNPeople]]
  foreach win $PlayerWindows {
    set list [WindowLink $win.players]
    $list delete 0 end
    eval "$list insert 0 $players"
  }
  UpdateVotesForUseThisMap
  UpdateVotesForAsk
  UpdateVotesForBudget
}


proc DoPendTool {view tool x y} {
  global HeadWindows ToolInfo VotesForAsk

  set win [WindowLink $view.top]
  set head [WindowLink $win.head]

  if {($tool == [sim PendingTool]) &&
      ($x == [sim PendingX]) &&
      ($y == [sim PendingY])} {
    if {[IsVotingFor $head Ask]} {
      # you can only vote once
      UIMakeSound edit Oop
    } else {
      UIMakeSound edit Boing
      set ask [WindowLink $head.ask]
      PressVoteButton $ask [WindowLink $ask.vote] Ask
    }
  } else {
    UIAutoGoto $x $y $win

    UIMakeSound edit Boing
    set info [lindex $ToolInfo $tool]
    set a [lindex $info 0]
    set name [lindex $info 1]
    set cost [lindex $info 2]
    set title "Build $a $name"
    set question "Do you support the plan to build $a $name for $cost?"
    AskQuestion [Color $win #00ff00 #ffffff] "$title" \
        "$question" \
        "{Veto plan.} Plan.Veto
           {RejectPlan}" \
        "{Goto plan.} Plan.Goto
           {ComeTo %s $x $y}" \
        "{Support plan!} Plan.Support
           {SupportPlan $view %s $tool $x $y}
           {PreviewSupportPlan $view %s $tool $x $y}"
    set VotesForAsk $head
    UpdateVotesForAsk

    sim PendingTool $tool
    sim PendingX $x
    sim PendingY $y
    sim Votes [SCNVoteCount Ask]
  }
}


proc SupportPlan {view h tool x y} {
  sim Votes [SCNVoteCount Ask]
  sim PendingTool -1
  sim OverRide 1
  $view DoTool $tool $x $y
  sim OverRide 0
  WithdrawAsks
  UIMakeSound edit Aaah
}


proc PreviewSupportPlan {view h tool x y} {
  sim Votes [SCNVoteCount Ask]
}


# A player with two heads on one screen, from Add Player... of a screen
# already playing, can close one of them.
proc UIQuit {head} {
  set mine [llength [SCNHeadsOf [SCNPerson $head]]]
  set l "{Keep playing.} Quit.No {RejectPlan}"
  if {[sim Players] == 1} {
    set m ""
    set r "{I quit!} Quit.IQuit {DoReallyQuit %s}"
    if {$mine > 1} {
      set m "{Close this screen.} Quit.IResign {DoIResign %s}"
    }
  } else {
    set m "{I quit!} Quit.IResign {SCNResignPerson %s}"
    set r "{Everyone quit!} Quit.AllQuit {DoReallyQuit %s}"
    if {$mine > 1} {
      set m "{Close this screen.} Quit.IResign {DoIResign %s}"
    }
  }
  AskQuestion [Color $head #ff0000 #ffffff] "Quit Playing SimCity" \
    "Do you want to quit playing SimCity?" \
    $l $m $r
}


proc SCNHeadsOf {person} {
  global HeadWindows
  set heads {}
  foreach h $HeadWindows {
    if {[catch {SCNPerson $h} q]} continue
    if {"$q" == "$person"} {
      lappend heads $h
    }
  }
  return $heads
}


proc SCNResignPerson {head} {
  foreach h [SCNHeadsOf [SCNPerson $head]] {
    DoIResign $h
  }
}


proc DoIResign {head} {
  set display [winfo screen $head]
  set p [SCNPerson $head]
  CrushHead $head
  DecRefDisplay $display
  if {[llength [SCNHeadsOf $p]] > 0} {
    UISetMessage "Closed SimCity on X11 Display $display."
  } else {
    UISetMessage "The player on X11 Display $display has resigned."
  }
  UpdatePlayers
  if {([sim Players] == 0) ||
      ([SCNVoteCount Ask] >= [sim Players])} {
    sim ReallyQuit
  }
}


# A closed head's votes stay with its player's other head, if they have
# one; and the budget's votes are cleaned too, which 2.17 forgot.
if {"[info procs SCN.CrushHead]" == ""} {
  rename CrushHead SCN.CrushHead
}
proc CrushHead {head} {
  global VotesForBudget
  set heir ""
  set p [SCNPerson $head]
  foreach h [SCNHeadsOf $p] {
    if {"$h" != "$head"} {
      set heir $h
      break
    }
  }
  foreach name {UseThisMap Ask Zone Budget} {
    global VotesFor$name
    set votes {}
    foreach v [set VotesFor$name] {
      if {"$v" == "$head"} {
        if {("$heir" != "") && ([lsearch $votes $heir] == -1)} {
          lappend votes $heir
        }
      } else {
        lappend votes $v
      }
    }
    set VotesFor$name $votes
  }
  SCN.CrushHead $head
}


########################################################################
# Open on My Other Screen


proc UIOpenOnMyOtherScreen {head} {
  global HeadWindows
  set s [winfo screen $head]
  set base [string range $s 0 [expr "[string last : $s] - 1"]]
  set dpy [string range $s [expr "[string last : $s] + 1"] end]
  set dot [string first . $dpy]
  if {$dot >= 0} {
    set dpy [string range $dpy 0 [expr "$dot - 1"]]
  }
  set base "$base:$dpy"
  set d [SCNDisplay $head]
  set taken {}
  foreach h $HeadWindows {
    if {[catch {SCNDisplay $h} q]} continue
    if {"$q" == "$d"} {
      lappend taken [SCNScreenOf $h]
    }
  }
  foreach n {0 1 2 3 4 5 6 7} {
    if {[lsearch $taken $n] != -1} continue
    catch {destroy .scnprobe}
    if {[catch "toplevel .scnprobe -screen $base.$n"]} continue
    destroy .scnprobe
    sim Flush
    update idletasks
    if {"[AddPlayer $base.$n]" != ""} {
      return
    }
  }
  UIMakeSoundOn $head edit Sorry
  UISetMessage "There is no other screen on X11 Display $base for SimCity."
}


# The SimCity menu: Open on My Other Screen after Add Player..., the
# three entries after it put back below it.
proc SCNAddMenuItems {win} {
  global SCNMenu
  if {[info exists SCNMenu($win)]} return
  set SCNMenu($win) 1
  set m $win.f1.simcity.m
  $m delete 4
  $m delete 4
  $m delete 4
  $m add command -label {Open on My Other Screen} -command "UIOpenOnMyOtherScreen $win"
  $m add command -label {Get Key...} -command "UIGetKey $win"
  $m add command -label {Choose City!} -command "UISelectCity $win"
  $m add command -label {Quit Playing!} -command "UIQuit $win"
}


if {"[info procs SCN.MakeWindow.head]" == ""} {
  rename MakeWindow.head SCN.MakeWindow.head
}
proc MakeWindow.head {{display ":0"}} {
  set win [SCN.MakeWindow.head $display]
  if {"$win" != ""} {
    SCNAddMenuItems $win
  }
  return $win
}


# InitHeadMenus enables and disables entries 1, 2 and 5 (Choose City!),
# which is 6 now.
if {"[info procs SCN.InitHeadMenus]" == ""} {
  rename InitHeadMenus SCN.InitHeadMenus
}
proc InitHeadMenus {win} {
  global State SCNMenu
  SCN.InitHeadMenus $win
  if {![info exists SCNMenu($win)]} return
  set m0 [WindowLink $win.m0]
  case $State {
    scenario {
      $m0 enable 5
      $m0 disable 6
    }
    play {
      $m0 enable 6
    }
  }
}


# Into a SimCity already running.
foreach win $HeadWindows {
  SCNAddMenuItems $win
  InitHeadMenus $win
}
if {"$HeadWindows" != ""} {
  UpdatePlayers
}
