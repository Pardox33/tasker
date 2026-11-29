import { Navigate, Outlet } from "react-router-dom";
import { isLoggedIn } from "../utils/auth";

// Pages inside this route need a token; without it, go to the sign in page.
function ProtectedRoute() {
    return isLoggedIn() ? <Outlet /> : <Navigate to="/signin" replace />;
}

export default ProtectedRoute;
