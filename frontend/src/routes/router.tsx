import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { Accounts } from "../pages/Accounts";
import { ChangePassword } from "../pages/ChangePassword";
import { Classes } from "../pages/Classes";
import { Courses } from "../pages/Courses";
import { Dashboard } from "../pages/Dashboard";
import { GradeEntry } from "../pages/GradeEntry";
import { Login } from "../pages/Login";
import { NotFound } from "../pages/NotFound";
import { StudentDetail } from "../pages/StudentDetail";
import { Students } from "../pages/Students";
import { Transcript } from "../pages/Transcript";
import { Warnings } from "../pages/Warnings";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";

export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <Dashboard /> },
          { path: "/change-password", element: <ChangePassword /> },
          { path: "/transcript/:code", element: <Transcript /> },
          {
            element: <RoleRoute roles={["ADMIN", "LECTURER"]} />,
            children: [
              { path: "/students", element: <Students /> },
              { path: "/students/:id", element: <StudentDetail /> },
              { path: "/courses", element: <Courses /> },
              { path: "/classes", element: <Classes /> },
              { path: "/classes/:id/grades", element: <GradeEntry /> },
            ],
          },
          {
            element: <RoleRoute roles={["ADMIN"]} />,
            children: [
              { path: "/warnings", element: <Warnings /> },
              { path: "/accounts", element: <Accounts /> },
            ],
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
