import { useState } from "react";
import { applyTheme, getTheme } from "../utils/theme";

function ThemeToggle() {
    const [theme, setTheme] = useState(getTheme);

    const toggle = () => {
        const next = theme === "dark" ? "light" : "dark";
        applyTheme(next);
        setTheme(next);
    };

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={toggle}
            title="Switch theme"
            aria-label="Switch between light and dark theme"
        >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>
    );
}

export default ThemeToggle;
