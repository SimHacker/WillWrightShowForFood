# HyperLook on Noticias

[Noticias](https://github.com/noticias-ps/noticias) is Duncan Mak's NeWS in TypeScript, drawing
to an HTML canvas. It already runs PSIBER and parts of HyperNeWS 1.4. This is what HyperLook and
SimCity need from it, in the order they need it.

## Which version runs on what

| System | Year | Window system it ran on | Source here |
|---|---|---|---|
| GoodNeWS 1.2 | 1989 | NeWS 1.1 ("not tested on SPARC", Sun-3 binaries) | [goodnews-1.2/](goodnews-1.2/), from Davide's repo |
| HyperNeWS 1.4 | 1990 | OpenWindows 2.0, Sun-3 and Sun-4 | [hypernews-1.4/](hypernews-1.4/), plain commented PostScript and C, editor included |
| HyperLook 1.5 | 1992 | OpenWindows 2.0 with TNT 2.0, or OpenWindows 3.0 | runtime in [runtime/](runtime/), decoded in [funtime/HyperLook/](funtime/HyperLook/); some classes in PdB in [hyperlook-1.5-src/](hyperlook-1.5-src/) |
| SimCity, HyperLook edition | 1992 | SunOS 4.1, OpenWindows 3.0, 8-bit color | stacks decoded in [funtime/SimCity/](funtime/SimCity/); the `sim` client is a SPARC binary |

## Steps

1. **HyperNeWS 1.4 complete**, editor included. It is plain PostScript with comments, so it
   needs no decoder, and it shows how the editor drives the classes. This is the shortest way
   to a working stack editor in the browser.
2. **The compressed-token reader.** Every HyperLook 1.5 file and every stack is NeWS compressed
   tokens (NeWS 2.1 Programmer's Guide, Appendix B). Noticias's tokenizer has to read them as
   the server did. [tools/hlps.py](tools/hlps.py) is a reference and
   the 133 Funtime sources are fixtures: tokenizing an encoded file and tokenizing its decoded
   twin must give the same objects.
3. **TNT.** HyperLook 1.5 needs The NeWS Toolkit (2.0 on OpenWindows 2, 3.0 on OpenWindows 3):
   `tntcanvas.ps`, `tntmenu.ps` and SimCity's `SimTNT*` classes subclass TNT. The TNT sources and
   the class headers PdB used (`hyperlook-1.5-src/pdb/include.org/pdb/tnt2.0/`) list what it
   has to provide. HyperLook 1.5's own input and canvases run on TNT (Don moved them there from
   HyperNeWS 1.4's code): `ClassUI`, `ClassFocus`, `ClassTrackInterest`, `ClassTrackingCanvas`,
   `ClassEventMgr` and `TrackRightService` in `tntcanvas.ps`, `ClassCanvas` in `tntmenu.ps`.
   SimCity adds `ClassMenu`, `ClassMenuButtons`, `ClassPanel`, `ClassScrollList`,
   `ClassTextField`, `ClassVScrollbar`, `ClassKeyboard`, `ClassPreviewPieMenu` and
   `ClassPieMenuCanvas`. Davide's `OpenLookCDROM` repository has TNT 2 extracted.
4. **The HyperLook 1.5 runtime.** `bin/hyperlook` (a shell script) starts it;
   `src/HyperLook/init.ps` loads the rest.
5. **C clients over a connection.** HyperLook's C interface, `hlps.cps`
   ([hyperlook-1.5-src/intf/](hyperlook-1.5-src/intf/)), defines user tokens on the client's
   connection with `setfileinputtoken` (`Send`, `ConnectShowStack`, `HideStack`, `FindStack`,
   `FindObject` and more, from a base token). So each connection needs its own user token list,
   and the `enc_usercommon` codes resolve through it.
6. **Shared canvases.** SimCity's map and editor views are canvases made with `/SharedFile` and
   `/RowBytes`: the client draws pixels into a file both sides map, and sends
   `x y w h /update` when it has drawn. In the browser the "file" is a typed array the client
   and Noticias share. See [MACHINE-ROOM.md](MACHINE-ROOM.md) for the same thing across the
   emulated network.
7. **The color cube.** SimCity asks for `getcubedescription` (`BasePixel`, `ExtraGrays`,
   `RedSamples`, `GreenSamples`, `BlueSamples`) and draws 8-bit indexes against it.
8. **Sound.** A sound server for `MakeSound`, `StartSound`, `StopSound` ([GOALS.md](GOALS.md)).
9. **SimCity**, with a TypeScript client on the Micropolis engine ([GOALS.md](GOALS.md)).
10. **The 1.5 stack editor**, from HyperNeWS 1.4's editor, the manual, and the dummy editor's
    method list.

## Later

[VISION.md](VISION.md) has what comes after SimCity runs: Noticias as a machine room CPU, PSIBER's
successor on it, PdB written live, SimCityNet in lockstep, and a distillery built into the paint
path rather than into PostScript.

## Testing

Each step is checked against the original running on the Cabinet's emulated SPARCstation
([MACHINE-ROOM.md](MACHINE-ROOM.md)): the same client bytes into `xnews` and into Noticias, the
replies and the pixels compared.

↑ [README](README.md)
