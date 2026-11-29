import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// after each test: remove the rendered page and the saved token
afterEach(() => {
    cleanup();
    localStorage.clear();
});
