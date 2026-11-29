// The session = the JWT sent by the backend + the user (name, email) to display.
// They are the only data of the application still kept in the browser.

export const getToken = () => localStorage.getItem("token");

export const isLoggedIn = () => Boolean(getToken());

export function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch {
        return null;
    }
}

export function saveSession({ token, user }) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
}

export function saveUser(user) {
    localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
}
