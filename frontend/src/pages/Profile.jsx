import "./Profile.css";
import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { api } from "../api/api";
import { saveUser } from "../utils/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

function Profile() {
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    // ---------- Personal information ----------
    const [info, setInfo] = useState({ name: "", email: "" });
    const [infoErrors, setInfoErrors] = useState({});
    const [infoMessage, setInfoMessage] = useState("");
    const [infoServerError, setInfoServerError] = useState("");

    useEffect(() => {
        api.users
            .me()
            .then((user) => setInfo({ name: user.name, email: user.email }))
            .catch((err) => setLoadError(err.message))
            .finally(() => setLoading(false));
    }, []);

    const handleInfoChange = (e) => {
        const { name, value } = e.target;
        setInfo({ ...info, [name]: value });
        setInfoErrors({ ...infoErrors, [name]: "" });
        setInfoMessage("");
        setInfoServerError("");
    };

    const saveInfo = async (e) => {
        e.preventDefault();
        const found = {};
        if (info.name.trim().length < 2) {
            found.name = "Enter your name (2 characters minimum).";
        }
        if (!EMAIL_REGEX.test(info.email.trim())) {
            found.email = "Enter a valid email address.";
        }
        setInfoErrors(found);
        if (Object.keys(found).length > 0) return;

        try {
            const user = await api.users.update({
                name: info.name.trim(),
                email: info.email.trim(),
            });
            saveUser(user); // the name shown in the navigation bar
            setInfo({ name: user.name, email: user.email });
            setInfoMessage("Profile updated.");
        } catch (err) {
            if (err.status === 409) setInfoErrors({ email: err.message });
            else setInfoServerError(err.message);
        }
    };

    // ---------- Password ----------
    const [pwd, setPwd] = useState(EMPTY_PASSWORDS);
    const [pwdErrors, setPwdErrors] = useState({});
    const [pwdMessage, setPwdMessage] = useState("");
    const [pwdServerError, setPwdServerError] = useState("");

    const handlePwdChange = (e) => {
        const { name, value } = e.target;
        setPwd({ ...pwd, [name]: value });
        setPwdErrors({ ...pwdErrors, [name]: "" });
        setPwdMessage("");
        setPwdServerError("");
    };

    const savePassword = async (e) => {
        e.preventDefault();
        const found = {};
        if (!pwd.current) found.current = "Enter your current password.";
        if (pwd.next.length < 6) found.next = "Use at least 6 characters.";
        else if (pwd.next === pwd.current) {
            found.next = "The new password must be different.";
        }
        if (pwd.confirm !== pwd.next) found.confirm = "Passwords do not match.";
        setPwdErrors(found);
        if (Object.keys(found).length > 0) return;

        try {
            await api.users.changePassword({
                currentPassword: pwd.current,
                newPassword: pwd.next,
            });
            setPwd(EMPTY_PASSWORDS);
            setPwdMessage("Password changed.");
        } catch (err) {
            setPwdServerError(err.message); // for example: the current password is incorrect
        }
    };

    if (loading) {
        return (
            <>
                <Navbar />
                <p className="api-loading">Loading your profile...</p>
            </>
        );
    }

    return (
        <>
            <Navbar />
            <main className="auth-page">
                <div className="profile-wrap">
                    {loadError && <div className="api-error">{loadError}</div>}

                    <form className="auth-card" onSubmit={saveInfo} noValidate>
                        <h1>My profile</h1>
                        <p className="auth-subtitle">Your personal information.</p>

                        {infoMessage && <div className="auth-success">{infoMessage}</div>}
                        {infoServerError && <div className="api-error">{infoServerError}</div>}

                        <label className="auth-field">
                            <span>Name</span>
                            <input
                                type="text"
                                name="name"
                                value={info.name}
                                onChange={handleInfoChange}
                            />
                            {infoErrors.name && (
                                <span className="auth-error">{infoErrors.name}</span>
                            )}
                        </label>

                        <label className="auth-field">
                            <span>Email</span>
                            <input
                                type="email"
                                name="email"
                                value={info.email}
                                onChange={handleInfoChange}
                            />
                            {infoErrors.email && (
                                <span className="auth-error">{infoErrors.email}</span>
                            )}
                        </label>

                        <button className="auth-btn" type="submit">
                            Save changes
                        </button>
                    </form>

                    <form className="auth-card" onSubmit={savePassword} noValidate>
                        <h2>Change password</h2>

                        {pwdMessage && <div className="auth-success">{pwdMessage}</div>}
                        {pwdServerError && <div className="api-error">{pwdServerError}</div>}

                        <label className="auth-field">
                            <span>Current password</span>
                            <input
                                type="password"
                                name="current"
                                value={pwd.current}
                                onChange={handlePwdChange}
                                autoComplete="current-password"
                            />
                            {pwdErrors.current && (
                                <span className="auth-error">{pwdErrors.current}</span>
                            )}
                        </label>

                        <label className="auth-field">
                            <span>New password</span>
                            <input
                                type="password"
                                name="next"
                                value={pwd.next}
                                onChange={handlePwdChange}
                                autoComplete="new-password"
                            />
                            {pwdErrors.next && (
                                <span className="auth-error">{pwdErrors.next}</span>
                            )}
                        </label>

                        <label className="auth-field">
                            <span>Confirm the new password</span>
                            <input
                                type="password"
                                name="confirm"
                                value={pwd.confirm}
                                onChange={handlePwdChange}
                                autoComplete="new-password"
                            />
                            {pwdErrors.confirm && (
                                <span className="auth-error">{pwdErrors.confirm}</span>
                            )}
                        </label>

                        <button className="auth-btn" type="submit">
                            Change password
                        </button>
                    </form>
                </div>
            </main>
        </>
    );
}

export default Profile;
