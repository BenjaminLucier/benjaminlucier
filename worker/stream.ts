/**
 * Workers AI streams server-sent events, and the shape of each event depends on
 * the model: older ones send `{"response": "…"}`, chat-completions ones send
 * `{"choices": [{"delta": {"content": "…"}}]}`. This turns either into plain
 * text, so the browser just appends what it reads and doesn't care which model
 * is behind it. Reasoning deltas are dropped.
 */

type Chunk = {
	response?: unknown;
	choices?: { delta?: { content?: unknown } }[];
};

/** The visible text in one SSE `data:` payload, or "" for anything else. */
function textOf(data: string): string {
	if (data === "[DONE]") return "";
	try {
		const chunk = JSON.parse(data) as Chunk;
		const text = chunk.choices?.[0]?.delta?.content ?? chunk.response;
		return typeof text === "string" ? text : "";
	} catch {
		return "";
	}
}

export function sseToText(
	source: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> {
	const decoder = new TextDecoder();
	const encoder = new TextEncoder();
	let buffer = "";

	const emit = (
		lines: string[],
		controller: TransformStreamDefaultController<Uint8Array>,
	) => {
		for (const line of lines) {
			if (!line.startsWith("data:")) continue;
			const text = textOf(line.slice(5).trim());
			if (text) controller.enqueue(encoder.encode(text));
		}
	};

	return source.pipeThrough(
		new TransformStream<Uint8Array, Uint8Array>({
			transform(bytes, controller) {
				buffer += decoder.decode(bytes, { stream: true });
				const lines = buffer.split("\n");
				// The last piece may be half an event; keep it for the next chunk.
				buffer = lines.pop() ?? "";
				emit(lines, controller);
			},
			flush(controller) {
				emit([buffer + decoder.decode()], controller);
			},
		}),
	);
}
