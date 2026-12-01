import * as fs from "node:fs";
import * as path from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";

/**
 * TeDDy spike gate (`teddy_spike_gate`).
 *
 * Enforces the TeDDy Prototyper workflow for one active spike:
 *
 * - `begin(sliceId, scopeSlug)` starts a spike and scopes direct `write`/`edit`
 *   tool calls to `spikes/prototypes/<scopeSlug>/`.
 * - `approve(sliceId, artifactPath, summary)` shows the spike artifact and its
 *   summary to the user via `ctx.ui.confirm`. Approval moves the spike into
 *   the `continuation` status: the main session may dispatch the Prototyper
 *   Documentation → Conclusion continuation, but direct writes stay scoped to
 *   the prototype directory. Denial is terminal for that spike — it cannot be
 *   reset by re-approving or re-beginning the same slice — but it lifts the
 *   direct write/edit gate, so unrelated and newly directed work is writable
 *   again. Gate state is revalidated
 *   after the UI prompt resolves, so a denial recorded by an overlapping
 *   approve call always wins over a later-completing approval prompt. Without
 *   an interactive UI the decision is denied.
 * - `conclude(sliceId)` records that the Documentation → Conclusion
 *   continuation has returned. Only then does the spike become `approved`,
 *   lifting the direct write/edit gate so the Developer handoff can proceed.
 *
 * The latest gate decision is persisted with `pi.appendEntry` and replayed on
 * session start/branch/tree, so a resumed session keeps its gate state. The
 * project artifacts under `spikes/prototypes/` remain the source of truth;
 * this log is a minimal session record, not an immutable audit trail.
 *
 * Deliberate limits (this is a workflow guard, NOT a security sandbox):
 * - Only direct OMP `write`/`edit` tool calls are intercepted. For `edit`
 *   calls in hashline form, every `[PATH#TAG]` source header and every `MV`
 *   destination in the patch is validated; malformed or unverifiable targets
 *   are rejected. Bash, Eval, apply_patch, LSP writes, and nested helpers
 *   (subagents, eval `agent()`) are NOT covered and can write anywhere —
 *   human review stays authoritative.
 * - The guard trusts the gate state, not the content of any write.
 */

const CUSTOM_TYPE = "dev.teddy.spike-gate";

/** Lowercase slug: alphanumerics separated by single `.`/`_`/`-`; no `..`, no slashes. */
const SCOPE_SLUG_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/;

type GateStatus = "active" | "denied" | "continuation" | "approved";

interface GateRecord {
	sliceId: string;
	scopeSlug: string;
	status: GateStatus;
	artifactPath?: string;
	summary?: string;
	decidedAt: string;
}

interface GateSessionState {
	current?: GateRecord;
	/** Slice IDs terminally denied this session; a denial cannot be reset. */
	deniedSliceIds: string[];
}

/** Per-session gate state. Subagent sessions never record state, so they stay ungated. */
const sessions = new Map<string, GateSessionState>();

function prototypeDir(cwd: string, scopeSlug: string): string {
	return path.resolve(cwd, "spikes", "prototypes", scopeSlug);
}

/**
 * Line normalization mirrors the upstream OMP hashline tokenizer: CR from
 * CRLF rows is stripped and leading/trailing whitespace is trimmed before a
 * line is classified, so section headers and `MV` operations are recognized
 * regardless of surrounding whitespace or line endings.
 *
 * OMP's tokenizer is Rust and trims with `char::is_whitespace`, i.e. the
 * Unicode White_Space property. JavaScript's `String.prototype.trim()` and
 * `\s` omit U+0085 (NEXT LINE), which Rust treats as whitespace, so the gate
 * uses `\p{White_Space}` throughout: a destination like `MV\u0085../x` or a
 * line like `\u0085MV ../x` must be extracted and verified, not smuggled
 * past the tokenizer's own whitespace handling.
 */
const RUST_WHITESPACE = /\p{White_Space}/u;

/** Trim exactly the code points Rust's `char::is_whitespace` treats as whitespace. */
function rustTrim(value: string): string {
	return value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, "");
}

/** Rust `str::trim_start`: strip leading Unicode White_Space only. */
function rustTrimStart(value: string): string {
	return value.replace(/^\p{White_Space}+/u, "");
}

/** Hashline header tag: exactly four ASCII hex digits after the final `#`, either case. */
const HASHLINE_TAG_PATTERN = /^[0-9A-Fa-f]{4}$/;

/**
 * Apply-patch framing that OMP removes from a header path: up to three
 * leading `*` characters plus an optional case-insensitive operation label
 * with flexible non-alphanumeric separators.
 */
const APPLY_PATCH_LABEL_PATTERN = /^(?:update|add|delete|move)[^A-Za-z0-9]*(?:file|to)?[^A-Za-z0-9]*:/i;

/** Strip up to three leading stars and following Rust whitespace. */
function stripPathStars(value: string): string {
	let result = rustTrimStart(value);
	for (let stars = 0; stars < 3 && result.startsWith("*"); stars += 1) {
		result = result.slice(1);
	}
	return rustTrimStart(result);
}

/** Strip OMP's optional operation label, then its second star prefix. */
function stripApplyPatchPathNoise(value: string): string {
	let result = stripPathStars(value);
	const label = result.match(APPLY_PATCH_LABEL_PATTERN);
	if (label) {
		result = rustTrimStart(result.slice(label[0].length));
	}
	return stripPathStars(result);
}

/**
 * OMP's `unquote_path`: remove matching outer single or double quotes.
 * Returns undefined when the value is not matching-quoted (including a
 * mismatched or unterminated quote); a matching empty pair unquotes to "".
 */
function unquotePath(value: string): string | undefined {
	const quote = value[0];
	if ((quote === '"' || quote === "'") && value.length >= 2 && value.endsWith(quote)) {
		return value.slice(1, -1);
	}
	return undefined;
}

/**
 * Normalize a hashline header path like OMP v19.4's `normalize_hashline_path`
 * after `split_header_tag` has split off the final `#TAG`:
 * `strip_apply_patch_path_noise(unquote(raw.trim()))` — trim the original
 * text, remove matching outer quotes (unmatched or mismatched quotes stay
 * unchanged), then strip apply-patch noise exactly once. Noise stripping
 * trim-starts only: trailing whitespace inside matching quotes is preserved,
 * so a quoted path with a trailing space stays a distinct target.
 */
function normalizeHashlinePath(value: string): string {
	const trimmed = rustTrim(value);
	return stripApplyPatchPathNoise(unquotePath(trimmed) ?? trimmed);
}

/**
 * OMP permits unmatched opening brackets in paths but rejects a path
 * containing an orphan closing bracket (a `]` with no preceding unmatched
 * `[`).
 */
function hasOrphanClosingBracket(value: string): boolean {
	let depth = 0;
	for (const char of value) {
		if (char === "[") depth += 1;
		else if (char === "]") {
			if (depth === 0) return true;
			depth -= 1;
		}
	}
	return false;
}

/**
 * An `MV` operation is recognized when `MV` is followed by end of line, any
 * Unicode White_Space code point (matching Rust's `char::is_whitespace`,
 * including U+0085, which JS `\s` omits), or a colon — the tokenizer's
 * `keyword_tail`.
 */
function isMoveLine(line: string): boolean {
	return line.startsWith("MV") && (line.length === 2 || RUST_WHITESPACE.test(line[2]) || line[2] === ":");
}

/**
 * Extract every write target from a hashline edit patch, mirroring OMP
 * v19.4's tokenizer: each `[PATH#TAG]` source header and each `MV`
 * destination. A header's path runs up to the LAST `#`, whose suffix must be
 * the four-hex-digit tag (uppercase or lowercase), so paths may contain `#`;
 * the path is then normalized like OMP (`normalize_hashline_path`:
 * apply-patch star/label noise stripped, matching outer quotes removed)
 * before validation, and it is rejected only when it contains an orphan
 * closing bracket — unmatched opening brackets are permitted.
 *
 * An `MV` destination is whatever follows the keyword tail (end of line,
 * Unicode White_Space, or a colon), with a separator colon retained as OMP
 * does. Matching outer quotes are unquoted, then the destination is
 * normalized with OMP's `normalize_hashline_path` (apply-patch stars/labels
 * removed). Bare destination text — including spaces — remains accepted.
 * `MV:spikes/x` therefore has destination `:spikes/x`, which resolves outside
 * the allowed root and blocks. Forms OMP treats as raw body tokens rather
 * than moves — a missing destination, an empty quoted destination, or a
 * mismatched or unterminated quote — are ignored, not rejected.
 *
 * A line that starts with `[` but is not a complete valid header — no tag, a
 * tag that is not exactly four hex digits, a missing closing `]`, trailing
 * text after the closing bracket, an empty normalized path, or an orphan
 * closing bracket in the path — is malformed rather than silently ignored.
 * OMP strips exactly one BOM from the whole patch input, never per row, so a
 * later BOM-prefixed `[...]` or `MV`-looking line is not a header or move at
 * all: it is ignored as raw body content.
 */
function parseHashlineTargets(patch: string): { targets: string[]; malformed: string[] } {
	const targets: string[] = [];
	const malformed: string[] = [];
	// OMP strips one leading U+FEFF BOM from the whole patch input, not from
	// each row. U+FEFF is not Unicode White_Space, so neither Rust's trim nor
	// rustTrim removes it.
	const body = patch.startsWith("\uFEFF") ? patch.slice(1) : patch;
	for (const rawLine of body.split("\n")) {
		const line = rustTrim(rawLine);
		if (line.startsWith("[")) {
			if (line.endsWith("]")) {
				const inner = line.slice(1, -1);
				const tagStart = inner.lastIndexOf("#");
				const tag = tagStart === -1 ? "" : inner.slice(tagStart + 1);
				const target = tagStart === -1 ? "" : normalizeHashlinePath(inner.slice(0, tagStart));
				if (target && HASHLINE_TAG_PATTERN.test(tag) && !hasOrphanClosingBracket(target)) {
					targets.push(target);
				} else {
					malformed.push(line);
				}
			} else {
				// Any other `[`-starting line is an attempted header that does
				// not parse as a complete valid tagged header (no tag, a short
				// or otherwise invalid tag, a missing closing `]`, or trailing
				// garbage): block it instead of letting it pass unverified.
				malformed.push(line);
			}
			continue;
		}
		if (isMoveLine(line)) {
			// Consume the keyword tail like OMP: trailing text is trimmed of
			// whitespace, but a separator colon is NOT removed — OMP's
			// tokenizer returns the remainder including the colon, so
			// `MV:dest` yields the destination `:dest`.
			const rest = rustTrim(line.slice(2));
			if (rest === "") continue;
			const quote = rest[0];
			if (quote === '"' || quote === "'") {
				const unquoted = unquotePath(rest);
				// Mismatched/unterminated quoting or an empty destination is a
				// raw body token for OMP, not a move: ignore it.
				if (unquoted === undefined || unquoted === "") continue;
				targets.push(normalizeHashlinePath(unquoted));
			} else {
				targets.push(normalizeHashlinePath(rest));
			}
			continue;
		}
	}
	return { targets, malformed };
}

function persist(pi: ExtensionAPI, sessionId: string, state: GateSessionState): void {
	pi.appendEntry(CUSTOM_TYPE, state);
	sessions.set(sessionId, state);
}

function isGateRecord(value: unknown): value is GateRecord {
	if (typeof value !== "object" || value === null) return false;
	const record = value as Record<string, unknown>;
	return (
		typeof record.sliceId === "string" &&
		typeof record.scopeSlug === "string" &&
		(record.status === "active" ||
			record.status === "denied" ||
			record.status === "continuation" ||
			record.status === "approved") &&
		typeof record.decidedAt === "string"
	);
}

/** Rebuild gate state from the newest persisted entry on this session's branch. */
function replay(ctx: ExtensionContext): void {
	const sessionId = ctx.sessionManager.getSessionId();
	let latest: GateSessionState | undefined;
	for (const entry of ctx.sessionManager.getBranch()) {
		if (entry.type !== "custom" || entry.customType !== CUSTOM_TYPE) continue;
		const data = entry.data as Partial<GateSessionState> | undefined;
		if (typeof data !== "object" || data === null) continue;
		latest = {
			current: isGateRecord(data.current) ? data.current : undefined,
			deniedSliceIds: Array.isArray(data.deniedSliceIds)
				? data.deniedSliceIds.filter((id): id is string => typeof id === "string")
				: [],
		};
	}
	if (latest) {
		sessions.set(sessionId, latest);
	} else {
		sessions.delete(sessionId);
	}
}

function textResult(text: string, details: Record<string, unknown>, isError = false) {
	return { content: [{ type: "text" as const, text }], details, isError };
}

export default function teddySpikeGate(pi: ExtensionAPI) {
	pi.setLabel("TeDDy Spike Gate");

	// Rebuild gate state whenever the visible branch can change.
	pi.on("session_start", async (_event, ctx) => {
		replay(ctx);
	});
	pi.on("session_branch", async (_event, ctx) => {
		replay(ctx);
	});
	pi.on("session_tree", async (_event, ctx) => {
		replay(ctx);
	});

	pi.on("session_shutdown", async (_event, ctx) => {
		sessions.delete(ctx.sessionManager.getSessionId());
	});

	pi.on("tool_call", async (event, ctx) => {
		if (event.toolName !== "write" && event.toolName !== "edit") return;

		const state = sessions.get(ctx.sessionManager.getSessionId());
		const current = state?.current;
		// "approved" lifts the gate for the Developer handoff. "denied" is
		// terminal for the slice — begin/approve refuse to restart it — but the
		// write gate is released so unrelated and newly directed work proceeds.
		if (!current || current.status === "approved" || current.status === "denied") return;

		const input = event.input as Record<string, unknown>;
		const candidates: string[] = [];
		if (typeof input.path === "string") candidates.push(input.path);
		if (Array.isArray(input.paths)) {
			for (const value of input.paths) {
				if (typeof value === "string") candidates.push(value);
			}
		}
		// Hashline edit form: the patch in `input.input` carries one or more
		// `[PATH#TAG]` source headers plus optional `MV` destinations; every one
		// of them is a write target that must stay inside the prototype dir.
		const malformed: string[] = [];
		if (typeof input.input === "string") {
			const parsed = parseHashlineTargets(input.input);
			candidates.push(...parsed.targets);
			malformed.push(...parsed.malformed);
		}

		const allowedRoot = prototypeDir(ctx.cwd, current.scopeSlug);
		const isAllowed = (target: string): boolean => {
			const resolved = path.resolve(ctx.cwd, target);
			return resolved === allowedRoot || resolved.startsWith(allowedRoot + path.sep);
		};

		const spikeState =
			current.status === "active"
				? `TeDDy spike "${current.sliceId}" is active`
				: `TeDDy spike "${current.sliceId}" was approved but its Prototyper Documentation → Conclusion continuation has not been reported complete`;
		const guidance =
			current.status === "active"
				? "Keep spike work inside the prototype directory, or finish the spike and call teddy_spike_gate approve before writing implementation files."
				: "Keep continuation work inside the prototype directory. Once the Documentation → Conclusion continuation returns, call teddy_spike_gate conclude before writing implementation files.";

		if (candidates.length === 0 && malformed.length === 0) {
			return {
				block: true,
				reason: `${spikeState}; blocked a ${event.toolName} call with no verifiable target path. ${guidance}`,
			};
		}
		if (malformed.length > 0) {
			return {
				block: true,
				reason: `${spikeState}; blocked a ${event.toolName} call with malformed or unverifiable target(s): ${malformed.join(", ")}. ${guidance}`,
			};
		}
		const outside = candidates.filter(target => !isAllowed(target));
		if (outside.length > 0) {
			return {
				block: true,
				reason: `${spikeState}; direct ${event.toolName} writes are limited to ${allowedRoot}${path.sep}. Blocked target(s): ${outside.join(", ")}. ${guidance}`,
			};
		}
	});

	const z = pi.zod;

	pi.registerTool({
		name: "teddy_spike_gate",
		label: "TeDDy Spike Gate",
		description:
			"TeDDy Prototyper spike lifecycle gate. 'begin' starts one active spike and limits direct write/edit calls to spikes/prototypes/<scopeSlug>/ until approval. 'approve' presents the spike artifact and summary to the user for an explicit go/no-go; approval lets the main session dispatch the Prototyper Documentation → Conclusion continuation while direct writes stay scoped to the prototype directory. 'conclude' reports that continuation has returned and lifts the write gate for the Developer handoff. A denial is terminal for that spike — it cannot be restarted — but lifts the direct write/edit gate for unrelated and newly directed work. Direct writes only — Bash/Eval/subagent writes are not covered by this gate.",
		loadMode: "essential",
		approval: "read",
		parameters: z.object({
			action: z
				.union([z.literal("begin"), z.literal("approve"), z.literal("conclude")])
				.describe(
					"begin: start a spike. approve: ask the user to approve the spike artifact. conclude: report that the approved spike's Documentation → Conclusion continuation has returned.",
				),
			sliceId: z.string().min(1).describe("Identifier of the vertical slice this spike de-risks."),
			scopeSlug: z
				.string()
				.regex(SCOPE_SLUG_PATTERN)
				.optional()
				.describe("Required for begin. Lowercase slug naming the spike scope; work is scoped to spikes/prototypes/<scopeSlug>/."),
			artifactPath: z
				.string()
				.min(1)
				.optional()
				.describe("Required for approve. Path (relative to the project or absolute) of the real spike artifact the user reviews."),
			summary: z
				.string()
				.min(1)
				.optional()
				.describe("Required for approve. Short evidence summary: what was tried, measured, and concluded."),
		}),
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const sessionId = ctx.sessionManager.getSessionId();
			const state: GateSessionState = sessions.get(sessionId) ?? { deniedSliceIds: [] };
			const current = state.current;

			if (params.action === "begin") {
				const scopeSlug = params.scopeSlug;
				if (!scopeSlug) {
					return textResult("begin requires scopeSlug.", { action: "begin", sliceId: params.sliceId }, true);
				}
				if (state.deniedSliceIds.includes(params.sliceId)) {
					return textResult(
						`Spike "${params.sliceId}" was denied by the user and its denial is terminal. Do not restart it; wait for new user direction.`,
						{ action: "begin", sliceId: params.sliceId, status: "denied" },
						true,
					);
				}
				if (current && (current.status === "active" || current.status === "continuation")) {
					if (current.sliceId === params.sliceId) {
						return textResult(
							current.status === "active"
								? `Spike "${params.sliceId}" is already active; direct writes are limited to ${prototypeDir(ctx.cwd, current.scopeSlug)}${path.sep}.`
								: `Spike "${params.sliceId}" is approved and its Prototyper Documentation → Conclusion continuation is pending; direct writes are limited to ${prototypeDir(ctx.cwd, current.scopeSlug)}${path.sep} until teddy_spike_gate conclude reports the continuation returned.`,
							{ action: "begin", ...current },
						);
					}
					return textResult(
						current.status === "active"
							? `Spike "${current.sliceId}" is still active. Only one spike may be active at a time: finish it with teddy_spike_gate approve, or wait for user direction before starting "${params.sliceId}".`
							: `Spike "${current.sliceId}" is still in its Documentation → Conclusion continuation. Report it with teddy_spike_gate conclude before starting "${params.sliceId}".`,
						{ action: "begin", sliceId: params.sliceId, activeSliceId: current.sliceId },
						true,
					);
				}
				if (current?.status === "approved" && current.sliceId === params.sliceId) {
					return textResult(
						`Spike "${params.sliceId}" is approved and its Documentation → Conclusion continuation has returned; the Developer handoff may proceed. No new begin is needed.`,
						{ action: "begin", ...current },
					);
				}
				const record: GateRecord = {
					sliceId: params.sliceId,
					scopeSlug,
					status: "active",
					decidedAt: new Date().toISOString(),
				};
				persist(pi, sessionId, { ...state, current: record });
				return textResult(
					`Spike "${params.sliceId}" is now active. Direct write/edit calls are limited to ${prototypeDir(ctx.cwd, scopeSlug)}${path.sep} until the user approves the spike via teddy_spike_gate approve.`,
					{ action: "begin", ...record },
				);
			}

			if (params.action === "conclude") {
				if (!current || current.sliceId !== params.sliceId || current.status !== "continuation") {
					return textResult(
						`No spike "${params.sliceId}" is waiting for continuation completion. 'conclude' is valid only after the user approved the spike and before the Developer handoff; check the current gate state.`,
						{ action: "conclude", sliceId: params.sliceId },
						true,
					);
				}
				const record: GateRecord = {
					...current,
					status: "approved",
					decidedAt: new Date().toISOString(),
				};
				persist(pi, sessionId, { ...state, current: record });
				return textResult(
					`Documentation → Conclusion continuation for spike "${params.sliceId}" reported complete. Direct write/edit gating is lifted; the Developer handoff may proceed.`,
					{ action: "conclude", ...record },
				);
			}

			// params.action === "approve"
			const artifactPath = params.artifactPath;
			const summary = params.summary;
			if (!artifactPath || !summary) {
				return textResult(
					"approve requires artifactPath and summary.",
					{ action: "approve", sliceId: params.sliceId },
					true,
				);
			}
			if (state.deniedSliceIds.includes(params.sliceId)) {
				return textResult(
					`Spike "${params.sliceId}" was already denied by the user; that decision is terminal and cannot be re-asked. Stop and wait for new user direction.`,
					{ action: "approve", sliceId: params.sliceId, status: "denied" },
					true,
				);
			}
			if (!current || current.sliceId !== params.sliceId || current.status !== "active") {
				return textResult(
					current?.sliceId === params.sliceId && current.status === "continuation"
						? `Spike "${params.sliceId}" is already approved and its Documentation → Conclusion continuation is pending; call teddy_spike_gate conclude once it returns instead of re-approving.`
						: `No active spike "${params.sliceId}" to approve. Call teddy_spike_gate begin first and produce the spike artifact before requesting approval.`,
					{ action: "approve", sliceId: params.sliceId },
					true,
				);
			}
			const resolvedArtifact = path.resolve(ctx.cwd, artifactPath);
			const allowedRoot = prototypeDir(ctx.cwd, current.scopeSlug);
			if (!resolvedArtifact.startsWith(allowedRoot + path.sep)) {
				return textResult(
					`Artifact must be a file inside ${allowedRoot}${path.sep}; got ${resolvedArtifact}.`,
					{ action: "approve", sliceId: params.sliceId, artifactPath: resolvedArtifact },
					true,
				);
			}
			if (!fs.existsSync(resolvedArtifact) || !fs.statSync(resolvedArtifact).isFile()) {
				return textResult(
					`Spike artifact at ${resolvedArtifact} is missing or not a regular file. Produce a real file inside the prototype directory before requesting approval.`,
					{ action: "approve", sliceId: params.sliceId, artifactPath: resolvedArtifact },
					true,
				);
			}

			const decidedAt = new Date().toISOString();
			const approved = ctx.hasUI
				? await ctx.ui.confirm(
						`TeDDy spike approval: ${current.sliceId}`,
						[
							`Scope: spikes/prototypes/${current.scopeSlug}/`,
							`Artifact: ${resolvedArtifact}`,
							"",
							"Summary:",
							summary,
							"",
							"Approve this spike so the main session may dispatch the Prototyper Documentation → Conclusion continuation? The Developer handoff follows only after that continuation returns. Denial is terminal for this spike.",
						].join("\n"),
					)
				: false;

			// Revalidate after the prompt: an overlapping approve call may have
			// resolved while this prompt was open. A recorded denial is terminal
			// and must never be replaced by a later completion of an overlapping
			// approval prompt.
			const latest = sessions.get(sessionId) ?? state;
			const latestCurrent = latest.current;
			if (latest.deniedSliceIds.includes(params.sliceId)) {
				return textResult(
					`Spike "${params.sliceId}" was already denied by the user; that decision is terminal and cannot be replaced by this overlapping approval prompt. Stop and wait for new user direction.`,
					{ action: "approve", sliceId: params.sliceId, status: "denied" },
					true,
				);
			}

			if (!approved) {
				// Denial wins even if an overlapping prompt was approved meanwhile:
				// record it so a denial can never be overwritten by an approval.
				const record: GateRecord = {
					...(latestCurrent?.sliceId === params.sliceId ? latestCurrent : current),
					status: "denied",
					artifactPath: resolvedArtifact,
					summary,
					decidedAt,
				};
				persist(pi, sessionId, {
					current: record,
					deniedSliceIds: [...latest.deniedSliceIds, params.sliceId],
				});
				const reason = ctx.hasUI
					? "The user denied this spike."
					: "No interactive UI is available, so the spike is denied.";
				return textResult(
					`${reason} The denial of "${params.sliceId}" is terminal: do not retry, re-approve, or restart this spike. Stop and wait for new user direction.`,
					{ action: "approve", ...record },
				);
			}

			if (
				!latestCurrent ||
				latestCurrent.sliceId !== params.sliceId ||
				latestCurrent.status !== "active"
			) {
				return textResult(
					`Gate state for "${params.sliceId}" changed while the approval prompt was open (an overlapping approve already resolved); this approval was not applied. Check the current gate state before continuing.`,
					{ action: "approve", sliceId: params.sliceId },
					true,
				);
			}
			const record: GateRecord = {
				...latestCurrent,
				status: "continuation",
				artifactPath: resolvedArtifact,
				summary,
				decidedAt,
			};
			persist(pi, sessionId, { current: record, deniedSliceIds: latest.deniedSliceIds });
			return textResult(
				`Spike "${params.sliceId}" approved by the user. The main session may now dispatch the Prototyper Documentation → Conclusion continuation for slice "${params.sliceId}". Direct write/edit calls remain limited to the prototype directory until the continuation returns and is reported via teddy_spike_gate conclude; hand off to the Developer only after that.`,
				{ action: "approve", ...record },
			);
		},
	});
}
