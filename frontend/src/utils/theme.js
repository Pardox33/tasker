// "light" or "dark": the saved choice, otherwise the system preference
export function getTheme() {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// save = false : only display the theme (first load), do not store it
export function applyTheme(theme, save = true) {
    document.documentElement.dataset.theme = theme;
    if (save) localStorage.setItem("theme", theme);
}
