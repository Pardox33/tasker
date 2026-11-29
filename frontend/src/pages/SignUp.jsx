import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { saveSession } from "../utils/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
};

function SignUp() {
    const navigate = useNavigate();
    const [form, setForm] = useState(EMPTY_FORM);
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
        if (form.name.trim().length < 2) {
            found.name = "Enter your name (2 characters minimum).";
        }
        if (!EMAIL_REGEX.test(form.email.trim())) {
            found.email = "Enter a valid email address.";
        }
        if (form.password.length < 6) {
            found.password = "Use at least 6 characters.";
        }
        if (form.confirmPassword !== form.password) {
            found.confirmPassword = "Passwords do not match.";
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
            const { token, user } = await api.auth.register({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
            });
            saveSession({ token, user }); // the new user is logged in
            navigate("/boards");
        } catch (err) {
            if (err.status === 409) {
                setErrors({ email: err.message }); // email already used
            } else if (err.status === 400 && Object.keys(err.errors).length > 0) {
                setErrors(err.errors);
            } else {
                setServerError(err.message);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit} noValidate>
                <h1>Create your account</h1>
                <p className="auth-subtitle">
                    Start organizing your tasks on your own board.
                </p>

                {serverError && <div className="api-error">{serverError}</div>}

                <label className="auth-field">
                    <span>Name</span>
                    <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        autoComplete="name"
                    />
                    {errors.name && <span className="auth-error">{errors.name}</span>}
                </label>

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
                        autoComplete="new-password"
                    />
                    {errors.password && (
                        <span className="auth-error">{errors.password}</span>
                    )}
                </label>

                <label className="auth-field">
                    <span>Confirm password</span>
                    <input
                        type="password"
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                    />
                    {errors.confirmPassword && (
                        <span className="auth-error">{errors.confirmPassword}</span>
                    )}
                </label>

                <button className="auth-btn" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating account..." : "Create account"}
                </button>

                <p className="auth-switch">
                    Already registered? <Link to="/signin">Sign in</Link>
                </p>
            </form>
        </main>
    );
}

export default SignUp;