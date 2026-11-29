import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

function Home() {
    return (
        <>
            <Navbar />
            <main className="home-hero">
                <h1>Plan your tasks, follow their progress.</h1>
                <p>
                    tasker is a simple Kanban board: create columns, add task cards and
                    move them as your work moves forward.
                </p>
                <div className="home-actions">
                    <Link className="auth-btn" to="/signup">
                        Create an account
                    </Link>
                    <Link className="auth-btn auth-btn-outline" to="/signin">
                        Sign in
                    </Link>
                </div>
            </main>
        </>
    );
}

export default Home;