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
  set players {}
  foreach win $HeadWindows {
    lappend players "[SCNNameOf $win] ([winfo screen $win])"
  }
  sim Players [llength [SCNPeople]]
  foreach win $PlayerWindows {
    set list [WindowLink $win.players]
    $list delete 0 end
    foreach p $players {
      $list insert end $p
    }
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


########################################################################
# Players who join over the network (VIRTUAL-NETWORK.md): the page writes
# "join player1:0" on ttyb when a machine comes into the room, SimCity
# leaves /tmp/scn-join/player1:0, and SCNJoins adds that display as a
# player once its X server lets SimCity in. The machine is pinged first:
# a player can come into the room before their machine is up, and an X
# connection to no machine holds SimCity for a minute and a half. A
# display that never answers is dropped after 60 tries, 5 minutes.
#
# The page writes each player's name too, "name player1:0 Alice", and
# ":0" for this machine's own display: SimCity leaves the name in
# /tmp/scn-name/player1:0, and puts it before what that player says on
# the Talk line, and in the player list. A display with no name is
# called by its host, player1.
#
# ttyb is the line to the page (PAGE-AND-GUEST.md). SimCity reads it
# itself with filehandler, a line at a time, so a line is an event and
# the game never waits. Each line says what it is:
#
#   join DISPLAY          a player to add
#   name DISPLAY NAME     a player's name
#   c- TEXT               part of a long line typed on the console
#   c TEXT                a line typed on SimCity's console: gathered
#                         until it is a whole Tcl command, then evaluated
#                         at the top level. What it returns comes back as
#                         "c LINE" lines, then "c. ok", "c. error", or
#                         "c. more" while the command is not yet whole.
#   u- ID TEXT            the page's own interface: part of request ID
#   u+ ID TEXT            part of request ID, and the end of a line of it
#   u ID TEXT             the last part: the request is evaluated, and its
#                         result comes back as "u ID LINE" lines, then
#                         "u. ID ok" or "u. ID error"
#
# and to the page unasked, "e message TEXT" for each of SimCity's messages
# and "e chat TEXT" for each line on the Talk lines (SCNKeep, below).
#
# Files, for request ID, 8 bits on a raw line (SCNRaw, below):
#
#   b ID N                then N bytes of a file SimCity sends (SCNSendFile)
#   r ID N                SimCity asks for N bytes, which the page sends
#                         next and nothing else before them (SCNReceiveFile)
#
# The tty keeps 255 characters of a line, so a long request comes in
# parts. If SimCity cannot open ttyb, a shell reads it as before, for
# joins and names only.


proc SCNListen {} {
  global SCNPort SCNListening SCNConsoleText
  if {[info exists SCNPort]} return
  catch {exec mkdir -p /tmp/scn-join /tmp/scn-name}
  if {[info exists SCNListening]} {
    # The shell an older simcitynet.tcl started on ttyb, in a game running since.
    # It ignores SIGTERM, as SimCity does, and would take lines meant for SimCity.
    catch {exec sh -c {kill -9 `ps axww | awk '/scn-join/ && !/awk/ {print $1}'`}}
  }
  set SCNConsoleText ""
  # One file to read and one to write: through one r+ file, stdio writes the
  # line it last read back out ahead of the answer.
  if {[catch {
    set f [open /dev/ttyb r]
    set out [open /dev/ttyb w]
    catch {exec sh -c {stty -echo < /dev/ttyb > /dev/ttyb}}
    catch {exec sh -c {stty 38400 < /dev/ttyb > /dev/ttyb}}
    filehandler $f r SCNHear
    set SCNPort $out
  }]} {
    catch {exec sh -c {while read c a r; do case "$c" in join) : > "/tmp/scn-join/$a";; name) echo "$r" > "/tmp/scn-name/$a";; esac; done < /dev/ttyb} > /dev/null 2> /dev/null &}
  }
  if {![info exists SCNListening]} {
    set SCNListening 1
    after 3000 SCNJoins
  }
}


# A string's first word, and the rest after one space, as a list of two.
proc SCNWord {s} {
  set sp [string first " " $s]
  if {$sp < 0} {
    return [list $s ""]
  }
  return [list [string range $s 0 [expr $sp-1]] [string range $s [expr $sp+1] end]]
}


proc SCNHear {mode f} {
  global SCNPort
  if {[gets $f line] < 0} {
    # filehandler closes the file it reads itself at EOF.
    catch {close $SCNPort}
    catch {unset SCNPort}
    return
  }
  SCNLine $line
}


# The control port (VIRTUAL-NETWORK.md, "Titan on the network"): ttyb's
# protocol on a TCP connection to Titan, at 192.168.60.1, which is always
# this machine's own adapter. SimCity dials, as DUX's accept kills it; it
# tries again every 5 seconds until Titan answers, and again when the
# connection closes. While one is open, the answers go to it, and back to
# ttyb when it closes. Unbuffered, a line read leaves the next in the
# socket, where filehandler sees it; one file reads and its dup writes.
proc SCNDial {{host 192.168.60.1} {port 7777}} {
  global SCNNet SCNPort SCNTtyPort
  if {[info exists SCNNet]} return
  if {[catch {connect $host $port} f]} {
    after 5000 SCNDial $host $port
    return
  }
  catch {fcntl $f NOBUF 1}
  set out [dup $f]
  catch {fcntl $out NOBUF 1}
  if {[info exists SCNPort]} {
    set SCNTtyPort $SCNPort
  }
  set SCNNet [list $f $out $host $port]
  set SCNPort $out
  filehandler $f r SCNHearNet
}


proc SCNHearNet {mode f} {
  global SCNNet SCNPort SCNTtyPort
  if {[gets $f line] < 0} {
    if {[info exists SCNNet] && ("[lindex $SCNNet 0]" == "$f")} {
      catch {close [lindex $SCNNet 1]}
      set again [lrange $SCNNet 2 3]
      unset SCNNet
      if {[info exists SCNTtyPort]} {
        set SCNPort $SCNTtyPort
      } else {
        catch {unset SCNPort}
      }
      after 5000 SCNDial $again
    }
    return
  }
  SCNLine $line
}


proc SCNLine {line} {
  set w [SCNWord [string trimright $line [format %c 13]]]
  set rest [lindex $w 1]
  case [lindex $w 0] {
    join {SCNAsked join $rest}
    name {SCNAsked name $rest}
    c- {SCNConsolePart $rest}
    c {SCNConsole $rest}
    u- {SCNRequest $rest 0 0}
    u+ {SCNRequest $rest 1 0}
    u {SCNRequest $rest 0 1}
  }
}


proc SCNAsked {what rest} {
  set w [SCNWord $rest]
  set d [lindex $w 0]
  if {("$d" == "") || ([string first / $d] >= 0)} return
  case $what {
    join {
      catch {exec touch /tmp/scn-join/$d}
    }
    name {
      catch {
        set f [open /tmp/scn-name/$d w]
        puts $f [lindex $w 1]
        close $f
      }
    }
  }
}


# Lines back to the page, each with its tag; none for empty text.
proc SCNSend {tag text} {
  global SCNPort
  if {![info exists SCNPort] || ("$text" == "")} return
  foreach line [split $text [format %c 10]] {
    puts $SCNPort "$tag $line"
  }
  flush $SCNPort
}


# Whether text is a whole command. SimCity's Tcl 6 has no info complete, and
# its list parser fails on the open braces and quotes that want more lines.
proc SCNComplete {text} {
  if {![catch {info complete $text} whole]} {
    return $whole
  }
  if {[catch {llength $text} why]} {
    if {[string match "unmatched open*" $why]} {
      return 0
    }
  }
  return 1
}


proc SCNConsolePart {text} {
  global SCNConsoleText
  set SCNConsoleText "$SCNConsoleText$text"
}


proc SCNConsole {text} {
  global SCNConsoleText
  set SCNConsoleText "$SCNConsoleText$text[format %c 10]"
  if {![SCNComplete $SCNConsoleText]} {
    SCNSend c. more
    return
  }
  set command $SCNConsoleText
  set SCNConsoleText ""
  set code [catch {uplevel #0 $command} result]
  SCNSend c $result
  if {$code == 1} {
    SCNSend c. error
  } else {
    SCNSend c. ok
  }
}


proc SCNRequest {rest newline last} {
  global SCNRequests SCNId
  set w [SCNWord $rest]
  set id [lindex $w 0]
  if {![info exists SCNRequests($id)]} {
    set SCNRequests($id) ""
  }
  set SCNRequests($id) "$SCNRequests($id)[lindex $w 1]"
  if {$newline} {
    set SCNRequests($id) "$SCNRequests($id)[format %c 10]"
  }
  if {!$last} return
  set command $SCNRequests($id)
  unset SCNRequests($id)
  set SCNId $id
  set code [catch {uplevel #0 $command} result]
  set SCNId ""
  SCNSend "u $id" $result
  if {$code == 1} {
    SCNSend "u. $id" error
  } else {
    SCNSend "u. $id" ok
  }
}


proc SCNJoins {} {
  global SCNJoinTries HeadWindows
  after 5000 SCNJoins
  catch SCNReadNames
  if {![catch {glob /tmp/scn-join/*} files]} {
    foreach f $files {
      set d [file tail $f]
      set playing 0
      foreach h $HeadWindows {
        if {[catch {SCNDisplay $h} q]} continue
        if {"$q" == "$d"} {
          set playing 1
        }
      }
      set host [string range $d 0 [expr "[string first : $d] - 1"]]
      if {!$playing && ![catch {exec /usr/etc/ping $host 2}]} {
        catch {destroy .scnprobe}
        if {![catch "toplevel .scnprobe -screen $d.0"]} {
          destroy .scnprobe
          sim Flush
          update idletasks
          if {"[AddPlayer $d.0]" != ""} {
            set playing 1
          }
        }
      }
      if {![info exists SCNJoinTries($d)]} {
        set SCNJoinTries($d) 0
      }
      incr SCNJoinTries($d)
      if {$playing || ($SCNJoinTries($d) >= 60)} {
        catch {exec rm -f $f}
        unset SCNJoinTries($d)
      }
    }
  }
}


proc SCNReadNames {} {
  global SCNNames HeadWindows
  if {[catch {glob /tmp/scn-name/*} files]} return
  set changed 0
  foreach f $files {
    if {[catch {exec cat $f} n]} continue
    set d [file tail $f]
    set was ""
    if {[info exists SCNNames($d)]} {
      set was $SCNNames($d)
    }
    if {![info exists SCNNames($d)] || ("$was" != "$n")} {
      set SCNNames($d) $n
      set changed 1
    }
  }
  if {$changed && ("$HeadWindows" != "")} {
    UpdatePlayers
  }
}


# The name of the player at a window: what they chose, or their host.
proc SCNNameOf {win} {
  global SCNNames HostName
  if {[catch {SCNDisplay $win} d]} {
    return "someone"
  }
  if {[info exists SCNNames($d)]} {
    return $SCNNames($d)
  }
  set host [string range $d 0 [expr "[string first : $d] - 1"]]
  if {"$host" == ""} {
    set host $HostName
  }
  if {("$host" == "") && [catch {exec hostname} host]} {
    set host "here"
  }
  return $host
}


proc DoEnterMessage {win var} {
  global $var
  set msg [eval ident "\$\{$var\}"]
  DoSendMessage "[SCNNameOf $win]: $msg"
  $win delete 0 end
}


proc DoEvalMessage {win var} {
  global $var
  set command [eval ident "\$\{$var\}"]
  $win delete 0 end
  DoSendMessage "[SCNNameOf $win] evaluates: $command"
  catch {uplevel #0 $command} result
  DoSendMessage "Result: $result"
}


# The city for the page (LINES.md, "SimCity as a service"). SimCity tells its
# interface what changed by calling UISet procedures; SCNKeep wraps one so
# it keeps its last arguments, and the page reads them all with SCNCity in
# one request and parses them itself. A message also goes to the page as it
# happens, as "e message TEXT". Wrapping twice keeps the first original.
proc SCNKeep {name} {
  if {"[info procs $name]" == ""} return
  if {"[info procs SCNWas$name]" == ""} {
    rename $name SCNWas$name
  }
  proc $name {args} "global SCNLast; set SCNLast($name) \$args; SCNTell $name \$args; eval SCNWas$name \$args"
}


proc SCNTell {name argv} {
  case $name {
    UISetMessage {SCNSend "e message" [lindex $argv 0]}
    DoSendMessage {SCNSend "e chat" [lindex $argv 0]}
  }
}


set SCNKept {UISetDate UISetFunds UISetEvaluation UISetDemand UISetMessage UISetOptions UISetSpeed UISetGameLevel UISetCityName}


# Name and value pairs: sim's settings, then each kept UISet procedure's
# last arguments as a list, under its name.
proc SCNCity {} {
  global SCNLast SCNKept
  set r {}
  foreach k {CityName Year Funds TaxRate Speed GameLevel Disasters AutoBudget AutoBulldoze AutoGoto Sound FireFund PoliceFund RoadFund} {
    if {![catch {sim $k} v]} {
      lappend r $k $v
    }
  }
  foreach k $SCNKept {
    if {[info exists SCNLast($k)]} {
      lappend r $k $SCNLast($k)
    }
  }
  return $r
}


# The map from column x, row y, w wide and h high: a row of tiles a line,
# each tile 4 hex digits, its 10-bit number and the flags above it.
proc SCNTiles {x y w h} {
  set r ""
  for {set j $y} {$j < $y + $h} {incr j} {
    set row ""
    for {set i $x} {$i < $x + $w} {incr i} {
      append row [format %04x [expr {[sim Tile $i $j] & 65535}]]
    }
    append r $row [format %c 10]
  }
  return [string trimright $r [format %c 10]]
}


foreach p $SCNKept {
  SCNKeep $p
}

# Every line on the Talk lines, "NAME: TEXT" from a player, an agent or the
# angel, also goes to the page as "e chat TEXT", for agents to hear.
SCNKeep DoSendMessage


# Files both ways on ttyb, 8 bits and exactly so many bytes, for the request
# running (SCNId). SCNSendFile says "b ID N" and sends the file's N bytes
# right after the newline. SCNReceiveFile says "r ID N", and the page,
# which sends nothing else until then, sends N bytes. The line is raw for
# those bytes alone: ttyb is 7 bits with even parity, and turns CR into NL
# and ^S into a stop. /usr/5bin/stty works on its input and keeps the modes
# with -g, so they go back as they were. SimCity waits for the bytes, about
# 7 seconds for a city at 38400 baud; a page that never sends them lets it
# go after a minute and a half.
proc SCNRaw {script} {
  exec sh -c "s=`/usr/5bin/stty -g < /dev/ttyb`; /usr/5bin/stty raw -echo cs8 -parenb -istrip -icrnl -inlcr -igncr -ixon -ixany -opost < /dev/ttyb; $script; /usr/5bin/stty \$s < /dev/ttyb"
}


proc SCNFileFor {} {
  global SCNId
  if {![info exists SCNId] || ("$SCNId" == "")} {
    error "a file goes only to a request on the interface"
  }
  return $SCNId
}


proc SCNSendFile {path} {
  global SCNNet SCNPort
  set id [SCNFileFor]
  set n [lindex [exec wc -c $path] 0]
  SCNSend "b $id" $n
  if {[info exists SCNNet]} {
    set in [open $path r]
    copyfile $in $SCNPort
    close $in
    return $n
  }
  SCNRaw "cat $path > /dev/ttyb"
  return $n
}


proc SCNReceiveFile {n path} {
  global SCNNet
  if {[info exists SCNNet]} {
    error "on the network a file comes by rsh, then SCNLoadCityFile"
  }
  set id [SCNFileFor]
  catch {exec rm -f $path}
  SCNRaw "echo r $id $n > /dev/ttyb; dd bs=1 count=$n < /dev/ttyb > $path 2> /dev/null & p=\$!; (sleep 90; kill \$p) > /dev/null 2>&1 & wait \$p"
  set got 0
  catch {set got [lindex [exec wc -c $path] 0]}
  if {$got != $n} {
    error "got $got of $n bytes"
  }
  return $n
}


# The city as SimCity saves it, to the page. SaveCityAs names the city
# after the file, tells every player it saved, and keeps the file's name
# for the next Save, so the telling is off for it, and the city's name and
# the game's file name are put back.
proc SCNSaveCity {} {
  set was [sim CityFileName]
  set name [sim CityName]
  catch {exec mkdir -p /tmp/scn-save}
  set path /tmp/scn-save/city.cty
  rename UIDidSaveCity SCNDidSaveCity
  proc UIDidSaveCity {} {}
  set code [catch {sim SaveCityAs $path} why]
  rename UIDidSaveCity {}
  rename SCNDidSaveCity UIDidSaveCity
  if {"$was" == "(null)"} {
    set was {}
  }
  sim CityFileName $was
  sim CityName $name
  if {$code} {
    error $why
  }
  SCNSendFile $path
}


# A city from the page, N bytes, loaded as the city called NAME and played.
proc SCNLoadCity {n name} {
  catch {exec mkdir -p /tmp/scn-load}
  set path /tmp/scn-load/city.cty
  SCNReceiveFile $n $path
  return [SCNLoadCityFile $path $name]
}


# A city file already on the machine, put there by rsh, loaded as NAME and played.
proc SCNLoadCityFile {path name} {
  global State
  sim LoadCity $path
  if {"[sim CityFileName]" != "$path"} {
    error "SimCity did not load the city"
  }
  sim CityName $name
  if {[info exists State] && ("$State" != "play")} {
    catch UIPlayGame
  }
  return [sim CityName]
}


# Into a SimCity already running.
foreach win $HeadWindows {
  SCNAddMenuItems $win
  InitHeadMenus $win
}
if {"$HeadWindows" != ""} {
  UpdatePlayers
}
SCNListen
SCNDial
