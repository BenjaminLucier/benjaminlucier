import { createSignal } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { expectNoAxeViolations, mount } from "~/lib/test-support/browser";
import Button from "./Button";
import Checkbox from "./Checkbox";

describe("Button", () => {
	it("is a native button that never submits by accident, unless asked", async () => {
		const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
		const onClick = vi.fn();
		const host = mount(() => (
			<form onSubmit={onSubmit}>
				<Button onClick={onClick}>Reset</Button>
				<Button type="submit" variant="primary">
					Find path
				</Button>
				<Button disabled onClick={onClick}>
					Generate maze
				</Button>
			</form>
		));
		const [reset, submit, off] = [...host.querySelectorAll("button")];
		expect(reset?.type).toBe("button");
		await userEvent.click(reset as HTMLElement);
		expect(onClick).toHaveBeenCalledOnce();
		expect(onSubmit).not.toHaveBeenCalled();
		await userEvent.click(submit as HTMLElement);
		expect(onSubmit).toHaveBeenCalledOnce();
		await userEvent.click(off as HTMLElement, { force: true });
		expect(onClick).toHaveBeenCalledOnce();
		await expectNoAxeViolations();
	});
});

describe("Checkbox", () => {
	it("toggles with a click on its text and with Space, and stays controlled", async () => {
		const onLocked = vi.fn();
		const host = mount(() => {
			const [on, setOn] = createSignal(false);
			return (
				<>
					<Checkbox checked={on()} onChange={setOn}>
						Show grid
					</Checkbox>
					<Checkbox checked={true} onChange={onLocked}>
						Locked on
					</Checkbox>
				</>
			);
		});
		const box = host.querySelector("input");
		const [, locked] = [...host.querySelectorAll("label")];
		const tick = () => host.querySelector("label span svg");
		expect(box?.checked).toBe(false);
		await userEvent.click(
			host.querySelector("label span:last-child") as HTMLElement,
		);
		expect(box?.checked).toBe(true);
		expect(tick()).not.toBeNull();
		box?.focus();
		await userEvent.keyboard(" ");
		expect(box?.checked).toBe(false);
		await userEvent.click(locked as HTMLElement);
		expect(onLocked).toHaveBeenCalledWith(false);
		await expectNoAxeViolations();
	});

	it("is named by its text, and does nothing while disabled", async () => {
		const onChange = vi.fn();
		const host = mount(() => (
			<Checkbox checked={false} onChange={onChange} disabled>
				Show grid
			</Checkbox>
		));
		const box = host.querySelector("input") as HTMLInputElement;
		expect(box.labels?.[0]?.textContent).toBe("Show grid");
		// forced: Playwright counts the label of a disabled input as disabled and would wait
		await userEvent.click(host.querySelector("label") as HTMLElement, {
			force: true,
		});
		expect(onChange).not.toHaveBeenCalled();
	});
});
