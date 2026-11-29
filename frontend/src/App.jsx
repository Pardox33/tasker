import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Boards from "./pages/Boards";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Board from "./components/Board.jsx";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
    return (
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />

            {/* pages that need a logged-in user */}
            <Route element={<ProtectedRoute />}>
                <Route path="/boards" element={<Boards />} />
                <Route path="/board/:id" element={<Board />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
            </Route>

            <Route path="/board" element={<Navigate to="/boards" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
