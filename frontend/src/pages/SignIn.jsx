import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { saveSession } from "../utils/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignIn() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
        setErrors({ ...errors, [name]: "" });
        setServerError("");
    };

    const validate = () => {
        const found = {};
        if (!EMAIL_REGEX.test(form.email.trim())) {
            found.email = "Enter a valid email address.";
        }
        if (!form.password) {
            found.password = "Enter your password.";
        }
        return found;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const found = validate();
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        setIsSubmitting(true);
        setServerError("");
        try {
            const { token, user } = await api.auth.login({
                email: form.email.trim(),
                password: form.password,
            });
            saveSession({ token, user });
            navigate("/boards");
        } catch (err) {
            setServerError(err.message); // "Invalid email or password"
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit} noValidate>
                <h1>Sign in</h1>
                <p className="auth-subtitle">
                    Open your board and pick up where you left off.
                </p>

                {serverError && <div className="api-error">{serverError}</div>}

                <label className="auth-field">
                    <span>Email</span>
                    <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        autoComplete="email"
                    />
                    {errors.email && <span className="auth-error">{errors.email}</span>}
                </label>

                <label className="auth-field">
                    <span>Password</span>
                    <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                    />
                    {errors.password && (
                        <span className="auth-error">{errors.password}</span>
                    )}
                </label>

                <button className="auth-btn" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Sign in"}
                </button>

                <p className="auth-switch">
                    No account yet? <Link to="/signup">Create one</Link>
                </p>
            </form>
        </main>
    );
}

export default SignIn;