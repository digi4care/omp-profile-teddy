import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import teddySpikeGate from "../agent/extensions/teddy-spike-gate.ts";

const scopeSlug = "test-slice";
const sliceId = "slice-123";
let sessionNumber = 0;

async function createHarness(t, approval = false) {
	const cwd = await mkdtemp(path.join(os.tmpdir(), "teddy-spike-gate-"));
	const prototypeDir = path.join(cwd, "spikes", "prototypes", scopeSlug);
	await mkdir(prototypeDir, { recursive: true });
	const artifactPath = path.join(prototypeDir, "spike.md");
	await writeFile(artifactPath, "spike evidence\n");
	t.after(() => rm(cwd, { recursive: true, force: true }));

	const handlers = new Map();
	const tools = new Map();
	const entries = [];
	const sessionId = `spike-gate-test-${++sessionNumber}`;
	const schema = {
		min() {
			return this;
		},
		optional() {
			return this;
		},
		regex() {
			return this;
		},
		describe() {
			return this;
		},
	};
	const pi = {
		setLabel() {},
		on(name, handler) {
			handlers.set(name, handler);
		},
		registerTool(tool) {
			tools.set(tool.name, tool);
		},
		appendEntry(customType, data) {
			entries.push({ type: "custom", customType, data });
		},
		zod: {
			object: () => schema,
			union: () => schema,
			literal: () => schema,
			string: () => schema,
		},
	};
	const ctx = {
		cwd,
		hasUI: true,
		sessionManager: {
			getSessionId: () => sessionId,
			getBranch: () => entries,
		},
		ui: {
			confirm: async () => approval,
		},
	};

	teddySpikeGate(pi);
	const tool = tools.get("teddy_spike_gate");
	assert.ok(tool, "extension registers the public spike-gate tool");

	return {
		cwd,
		artifactPath,
		ctx,
		hook: handlers.get("tool_call"),
		call: (params) => tool.execute("test-call", params, undefined, () => {}, ctx),
	};
}

async function startSpike(harness, status) {
	const begun = await harness.call({ action: "begin", sliceId, scopeSlug });
	assert.equal(begun.details.status, "active");

	if (status === "continuation") {
		const approved = await harness.call({
			action: "approve",
			sliceId,
			artifactPath: path.relative(harness.cwd, harness.artifactPath),
			summary: "The spike evidence supports continuation.",
		});
		assert.equal(approved.details.status, "continuation");
	}
}

function hashlineEdit(source, operations) {
	return {
		input: `*** Begin Patch\n[${source}#AB12]\n${operations}\n*** End Patch`,
	};
}

test("denial releases unrelated writes but the denied slice cannot restart", async (t) => {
	const harness = await createHarness(t, false);
	await startSpike(harness, "active");

	const denied = await harness.call({
		action: "approve",
		sliceId,
		artifactPath: path.relative(harness.cwd, harness.artifactPath),
		summary: "The spike was denied.",
	});
	assert.equal(denied.details.status, "denied");

	const restart = await harness.call({ action: "begin", sliceId, scopeSlug });
	assert.equal(restart.isError, true);
	assert.equal(restart.details.status, "denied");
	assert.match(restart.content[0].text, /denied.*terminal/i);

	const unrelatedWrite = await harness.hook(
		{ toolName: "write", input: { path: "src/unrelated-feature.ts" } },
		harness.ctx,
	);
	assert.equal(unrelatedWrite, undefined);
});

for (const status of ["active", "continuation"]) {
	test(`hashline edits inside the prototype directory are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					"PUT 1.=1:\n+updated evidence",
				),
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});

	test(`hashline headers with lowercase hexadecimal tags are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: {
					input:
						`*** Begin Patch\n[spikes/prototypes/${scopeSlug}/experiment.md#ab12]\n` +
						"PUT 1.=1:\n+changed\n*** End Patch",
				},
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});

	test(`hashline headers outside the prototype directory are rejected while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit("src/unrelated-feature.ts", "PUT 1.=1:\n+changed"),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});

	test(`hashline edits reject later headers outside the prototype directory while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					`PUT 1.=1:\n+changed\n[src/unrelated-feature.ts#CD34]\nPUT 1.=1:\n+changed`,
				),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});

	test(`hashline headers with a leading BOM cannot hide an outside target while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: {
					input:
						`*** Begin Patch\n\uFEFF[src/unrelated-feature.ts#CD34]\n` +
						`[spikes/prototypes/${scopeSlug}/experiment.md#AB12]\n` +
						"PUT 1.=1:\n+changed\n*** End Patch",
				},
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});

	test(`hashline edits reject later headers with trailing whitespace and CRLF while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: {
					input:
						`*** Begin Patch\n[spikes/prototypes/${scopeSlug}/experiment.md#AB12]\n` +
						`PUT 1.=1:\n+changed\n[src/unrelated-feature.ts#CD34]  \r\n` +
						"PUT 1.=1:\n+changed\n*** End Patch",
				},
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});
	for (const [description, malformedHeader] of [
		["a missing closing bracket", "[src/unrelated-feature.ts#CD34"],
		["an untagged unclosed header", "[src/unrelated-feature.ts"],
		["a short-tag unclosed header", "[src/unrelated-feature.ts#CD3"],
		["trailing garbage", "[src/unrelated-feature.ts#CD34] trailing"],
	]) {
		test(`hashline edits reject ${description} headers after an in-scope header while ${status}`, async (t) => {
			const harness = await createHarness(t, true);
			await startSpike(harness, status);

			const result = await harness.hook(
				{
					toolName: "edit",
					input: hashlineEdit(
						`spikes/prototypes/${scopeSlug}/experiment.md`,
						`PUT 1.=1:\n+changed\n${malformedHeader}`,
					),
				},
				harness.ctx,
			);
			assert.equal(result?.block, true);
			assert.match(result.reason, /malformed or unverifiable target\(s\)/);
			assert.ok(result.reason.includes(malformedHeader), result.reason);
		});
	}

	for (const [quoteType, quotedDestination] of [
		["single-quoted", "'src/unrelated feature.ts'"],
		["double-quoted", '"src/unrelated feature.ts"'],
	]) {
		test(`hashline edits reject ${quoteType} MV destinations outside the prototype directory while ${status}`, async (t) => {
			const harness = await createHarness(t, true);
			await startSpike(harness, status);

			const result = await harness.hook(
				{
					toolName: "edit",
					input: hashlineEdit(
						`spikes/prototypes/${scopeSlug}/experiment.md`,
						`PUT 1.=1:\n+changed\nMV ${quotedDestination}`,
					),
				},
				harness.ctx,
			);
			assert.equal(result?.block, true);
			assert.match(result.reason, /Blocked target\(s\):/);
			assert.ok(result.reason.includes("src/unrelated feature.ts"), result.reason);
		});
	}

	for (const [description, malformedMove] of [
		["a missing destination", "MV"],
		["an empty single-quoted destination", "MV ''"],
		["an empty double-quoted destination", 'MV ""'],
		["mismatched quotes", `MV 'src/unrelated feature.ts"`],
		["an unquoted destination containing spaces", "MV src/unrelated feature.ts"],
	]) {
		test(`hashline edits reject MV lines with ${description} while ${status}`, async (t) => {
			const harness = await createHarness(t, true);
			await startSpike(harness, status);

			const result = await harness.hook(
				{
					toolName: "edit",
					input: hashlineEdit(
						`spikes/prototypes/${scopeSlug}/experiment.md`,
						`PUT 1.=1:\n+changed\n${malformedMove}`,
					),
				},
				harness.ctx,
			);
			assert.equal(result?.block, true);
			assert.match(result.reason, /malformed or unverifiable target\(s\)/);
			assert.ok(result.reason.includes(malformedMove), result.reason);
		});
	}


	test(`hashline edits reject leading-whitespace MV destinations outside the prototype directory while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					"PUT 1.=1:\n+changed\n  MV src/unrelated-feature.ts",
				),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});

	test(`hashline headers with balanced brackets and # in an in-scope path are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/[draft]#notes.md`,
					"PUT 1.=1:\n+changed",
				),
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});

	test(`single-quoted hashline MV destinations containing spaces are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					`PUT 1.=1:\n+changed\nMV 'spikes/prototypes/${scopeSlug}/new file.ts'`,
				),
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});


	test(`hashline moves inside the prototype directory are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					`PUT 1.=1:\n+changed\nMV spikes/prototypes/${scopeSlug}/renamed.md`,
				),
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});

	test(`quoted hashline MV destinations containing spaces are allowed while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					`PUT 1.=1:\n+changed\nMV "spikes/prototypes/${scopeSlug}/new file.ts"`,
				),
			},
			harness.ctx,
		);
		assert.equal(result, undefined);
	});



	test(`hashline MV destinations outside the prototype directory are rejected while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					"PUT 1.=1:\n+changed\nMV src/unrelated-feature.ts",
				),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /src\/unrelated-feature\.ts/);
	});

	test(`hashline edits reject colon-delimited MV destinations outside the prototype directory while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					"PUT 1.=1:\n+changed\nMV:../../../../../../outside.ts",
				),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /Blocked target\(s\):/);
		assert.ok(result.reason.includes("outside.ts"), result.reason);
	});
	test(`hashline MV destinations separated by vertical tab are rejected while ${status}`, async (t) => {
		const harness = await createHarness(t, true);
		await startSpike(harness, status);

		const result = await harness.hook(
			{
				toolName: "edit",
				input: hashlineEdit(
					`spikes/prototypes/${scopeSlug}/experiment.md`,
					"PUT 1.=1:\n+changed\nMV\u000B../../../../outside.ts",
				),
			},
			harness.ctx,
		);
		assert.equal(result?.block, true);
		assert.match(result.reason, /Blocked target\(s\):/);
		assert.ok(result.reason.includes("../../../../outside.ts"), result.reason);
	});
	for (const [description, move] of [
		["between MV and the destination", "MV\u0085../../../../outside.ts"],
		["before MV", "\u0085MV ../../../../outside.ts"],
	]) {
		test(`hashline MV destinations with U+0085 ${description} are rejected while ${status}`, async (t) => {
			const harness = await createHarness(t, true);
			await startSpike(harness, status);

			const result = await harness.hook(
				{
					toolName: "edit",
					input: hashlineEdit(
						`spikes/prototypes/${scopeSlug}/experiment.md`,
						`PUT 1.=1:\n+changed\n${move}`,
					),
				},
				harness.ctx,
			);
			assert.equal(result?.block, true);
			assert.match(result.reason, /Blocked target\(s\):/);
			assert.ok(result.reason.includes("../../../../outside.ts"), result.reason);
		});
	}

}
