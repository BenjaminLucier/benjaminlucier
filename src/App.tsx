import { pageRoutes } from "virtual:file-routes";
import { createRouter, useLocation } from "@solidjs/router";
import { fileRoutes } from "@solidjs/router/fs";
import type { JSX } from "@solidjs/web";
import { onSettled, Show } from "solid-js";
import OpenToBanner from "~/components/OpenToBanner";
import "~/styles/app.css";

const Router = createRouter({ routes: fileRoutes(pageRoutes) });

export default function App() {
	// Enables colour transitions only after first paint + hydration.
	onSettled(() => {
		document.documentElement.dataset.ready = "";
	});

	return <Router>{(props) => <Shell>{props.children}</Shell>}</Router>;
}

/** Pages that take the whole viewport, without the header, footer or page column. */
const FULL_SCREEN = new Set(["/pathfinding"]);

function Shell(props: { children?: JSX.Element }) {
	const location = useLocation();
	const fullScreen = () =>
		FULL_SCREEN.has(location.pathname.replace(/(.)\/$/, "$1"));

	return (
		<Show when={!fullScreen()} fallback={<main>{props.children}</main>}>
			<div class="page-shell mx-auto flex min-h-dvh flex-col">
				<OpenToBanner />
				{/* A flex column so a page can centre itself vertically with my-auto. */}
				<main class="flex flex-1 flex-col pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-8">
					<div class="mx-auto w-full max-w-[56rem] rounded-none border-0 bg-paper px-3 py-4 sm:rounded-lg sm:border sm:border-rule sm:px-8 sm:py-8">
						{props.children}
					</div>
				</main>
			</div>
		</Show>
	);
}
