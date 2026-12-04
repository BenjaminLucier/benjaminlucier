// Setup for the browser-mode component tests (`vitest.browser.config.ts`): the site's styles, so
// layers are laid out, hidden and animated as on the site, and a clean body after each test.
import "~/styles/app.css";
import { afterEach } from "vitest";
import { cleanup } from "./browser";

afterEach(cleanup);
