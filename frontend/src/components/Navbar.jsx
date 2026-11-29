import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import { clearSession, getUser, isLoggedIn } from "../utils/auth";

function Navbar() {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const loggedIn = isLoggedIn();
    const user = getUser();

    const logout = () => {
        clearSession();
        setOpen(false);
        navigate("/signin");
    };

    return (
        <header className="site-nav">
            <Link to="/" className="site-nav-logo">
                tasker
            </Link>
            <button
                type="button"
                className="nav-burger"
                aria-label="Menu"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                ☰
            </button>
            <nav
                className={`site-nav-links ${open ? "open" : ""}`}
                onClick={(e) => e.target.tagName === "A" && setOpen(false)}
            >
                {loggedIn ? (
                    <>
                        <Link to="/boards">My boards</Link>
                        <Link to="/dashboard">Dashboard</Link>
                        <Link to="/profile">{user?.name || "Profile"}</Link>
                        <button type="button" className="nav-logout" onClick={logout}>
                            Log out
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/signin">Sign in</Link>
                        <Link to="/signup" className="site-nav-cta">
                            Sign up
                        </Link>
                    </>
                )}
                <ThemeToggle />
            </nav>
        </header>
    );
}

export default Navbar;
