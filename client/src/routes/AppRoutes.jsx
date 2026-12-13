import { Route, Routes } from "react-router-dom";
import AppShell from "../layouts/AppShell.jsx";
import PublicLayout from "../layouts/PublicLayout.jsx";
import IssueDetailPage from "../features/issues/IssueDetailPage.jsx";
import IssueFormPage from "../features/issues/IssueFormPage.jsx";
import IssueListPage from "../features/issues/IssueListPage.jsx";
import ProjectDetailPage from "../features/projects/ProjectDetailPage.jsx";
import ProjectDiscoveryPage from "../features/projects/ProjectDiscoveryPage.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import OverviewPage from "../pages/OverviewPage.jsx";
import PlaceholderPage from "../pages/PlaceholderPage.jsx";
import RegisterPage from "../pages/RegisterPage.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import PublicOnlyRoute from "./PublicOnlyRoute.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route element={<PublicLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
      </Route>
      <Route element={<AppShell />}>
        <Route path="projects" element={<ProjectDiscoveryPage />} />
        <Route path="projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="issues" element={<IssueListPage />} />
        <Route path="issues/:issueId" element={<IssueDetailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route index element={<OverviewPage />} />
          <Route path="my-projects" element={<PlaceholderPage title="My projects" />} />
          <Route path="contributions" element={<PlaceholderPage title="Contributions" />} />
          <Route path="issues/new" element={<IssueFormPage />} />
          <Route path="issues/:issueId/edit" element={<IssueFormPage mode="edit" />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}