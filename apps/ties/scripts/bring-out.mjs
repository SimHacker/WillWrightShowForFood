/**
 * Opens a place's row in the outline for a headless check, by its title, from whichever pie of the
 * Places menu has it. `short` is what the pie calls it, if that is not the title.
 */
export async function bringOut(p, title, short = title) {
	const row = p.locator('button.twisty', { has: p.locator('.title', { hasText: new RegExp(`^\\s*${title}\\s*$`) }) }).first();
	const labels = async () => (await p.locator('.pie .label').allTextContents()).map((t) => t.trim());
	const pick = async (i) => {
		const at = await p.locator('.pie .label').nth(i).boundingBox();
		const was = (await labels()).join();
		await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
		for (let n = 0; n < 40 && (await labels()).join() === was; n++) await p.waitForTimeout(100);
		await p.waitForTimeout(200);
	};
	const start = async () => {
		for (let i = 0; i < 4 && (await p.locator('.pie .label').count()); i++) await p.keyboard.press('Escape'), await p.waitForTimeout(250);
		await p.locator('button.places:visible').first().click();
		await p.locator('.pie .label').first().waitFor({ timeout: 5000 });
		await p.waitForTimeout(200);
	};
	const seen = [];
	/** Looks in the pie at this path, then in the pies under it. */
	const look = async (path) => {
		await start();
		for (const label of path) await pick((await labels()).indexOf(label));
		const here = await labels();
		seen.push(...here);
		const i = here.findIndex((t) => t.replace(/^[^\p{L}]+|[^\p{L}\p{N}]+$/gu, '') === short);
		if (i >= 0) return await pick(i), true;
		if (path.length < 3) for (const label of here) if (label.endsWith('🥧') && !path.includes(label) && (await look([...path, label]))) return true;
		return false;
	};
	if (!(await row.count()) && !(await look([]))) throw new Error(`no ${short} in the pies: ${seen.join(' | ')}`);
	await row.waitFor({ timeout: 5000 });
	if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
	await p.waitForTimeout(300);
}
