-- Print every access to the SS1's 82072 (physical 07200000..07200007) with the PC.
local cpu = manager.machine.devices[":maincpu"]
local space = manager.machine.devices[":type1"].spaces["program"]
local n = 0
local function pc() return string.format("%08x", cpu.state["PC"].value) end
fd_r = space:install_read_tap(0x07200000, 0x07200007, "fdr", function(offset, data, mask)
	n = n + 1
	if n < 4000 then print(string.format("fdr %08x %08x/%08x pc %s", offset, data, mask, pc())) end
end)
fd_w = space:install_write_tap(0x07200000, 0x07200007, "fdw", function(offset, data, mask)
	n = n + 1
	if n < 4000 then print(string.format("fdw %08x %08x/%08x pc %s", offset, data, mask, pc())) end
end)
