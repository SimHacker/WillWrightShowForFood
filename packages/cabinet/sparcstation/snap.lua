-- A screenshot of the frame buffer every SNAP_EVERY emulated seconds (default 10), into MAME's
-- snapshot directory, so a run with no window can still be looked at. With PC_EVERY set, also
-- prints the CPU's PC that often, to see where a stalled boot is spinning.
local every = tonumber(os.getenv("SNAP_EVERY") or "10")
local pc_every = tonumber(os.getenv("PC_EVERY") or "0")
local next_at = every
local next_pc = pc_every
local cpu = manager.machine.devices[":maincpu"]
snap_sub = emu.add_machine_frame_notifier(function()
	local now = manager.machine.time.seconds
	if now >= next_at then
		manager.machine.video:snapshot()
		emu.print_info(string.format("snapshot at %.0f s", now))
		next_at = next_at + every
	end
	if pc_every > 0 and now >= next_pc then
		local s = cpu.state
		emu.print_info(string.format("pc at %.1f s: %08x npc %08x", now, s["PC"].value, s["nPC"] and s["nPC"].value or 0))
		next_pc = next_pc + pc_every
	end
end)
