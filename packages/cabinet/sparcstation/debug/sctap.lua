-- ESP (53C90) command and FIFO writes, and the PC once a second (60 frames), with emulated time.
local cpu = manager.machine.devices[":maincpu"]
local space = manager.machine.devices[":type1"].spaces["program"]
local function t() return string.format("%.3f", manager.machine.time:as_double()) end
local fifo = {}
sc_w = space:install_write_tap(0x08800008, 0x0880000f, "scw", function(offset, data, mask)
	local b = (data >> 24) & 0xff
	if offset == 0x08800008 then
		fifo[#fifo + 1] = string.format("%02x", b)
	else
		print(string.format("esp %s cmd %02x fifo [%s] pc %08x", t(), b, table.concat(fifo, " "), cpu.state["PC"].value))
		fifo = {}
	end
end)
local frames = 0
pc_sub = emu.add_machine_frame_notifier(function()
	frames = frames + 1
	if frames % 60 == 0 then print(string.format("pc %s %08x", t(), cpu.state["PC"].value)) end
end)
