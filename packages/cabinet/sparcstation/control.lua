-- Loaded by sunconsole.py with -autoboot_script. MAME saves the NVRAM (the PROM's settings and the
-- clock) only when it exits cleanly, and with no window it ignores SIGTERM, so `sunconsole.py stop`
-- writes "exit" to the file named by SPARC_CONTROL and this asks MAME to quit. "snap" saves a
-- screenshot of the frame buffer in MAME's snap directory (<workdir>/snap). "key <text>" types
-- the text on the emulated keyboard.
-- SPARC_LUA names one more script to run, since MAME takes only one -autoboot_script.
if os.getenv("SPARC_LUA") then dofile(os.getenv("SPARC_LUA")) end
local path = os.getenv("SPARC_CONTROL")
local frames = 0
if path then
	control_sub = emu.add_machine_frame_notifier(function()
		frames = frames + 1
		if frames % 30 ~= 0 then return end
		local f = io.open(path, "r")
		if f then
			local cmd = f:read("l")
			f:close()
			os.remove(path)
			if cmd == "exit" then
				emu.print_info("control: exit")
				manager.machine:exit()
			elseif cmd == "snap" then
				manager.machine.video:snapshot()
				emu.print_info("control: snap")
			elseif cmd and cmd:sub(1, 4) == "key " then
				-- Typed on the emulated keyboard; {ENTER} and the like are MAME's codes.
				manager.machine.natkeyboard:post_coded(cmd:sub(5))
				emu.print_info("control: key")
			end
		end
	end)
end
