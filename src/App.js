import { lazy, Suspense } from "react";
import { App as AntApp, ConfigProvider, Spin } from "antd";
import { Navigate, Route, Routes } from "react-router-dom";
import { getToken } from "./api";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import { theme } from "./theme";

const Overview = lazy(() => import("./pages/Overview"));
const Members = lazy(() => import("./pages/Members"));
const Member = lazy(() => import("./pages/Member"));
const MemberEdit = lazy(() => import("./pages/MemberEdit"));
const Verification = lazy(() => import("./pages/Verification"));
const GoldBadge = lazy(() => import("./pages/GoldBadge"));
const Photos = lazy(() => import("./pages/Photos"));
const Interests = lazy(() => import("./pages/Interests"));
const DeletedMembers = lazy(() => import("./pages/DeletedMembers"));
const Plans = lazy(() => import("./pages/Plans"));
const AddonPacks = lazy(() => import("./pages/AddonPacks"));
const Payments = lazy(() => import("./pages/Payments"));
const Reviews = lazy(() => import("./pages/Reviews"));
const SuccessStories = lazy(() => import("./pages/SuccessStories"));
const EmailTemplates = lazy(() => import("./pages/EmailTemplates"));
const Notifications = lazy(() => import("./pages/Notifications"));
const LegalPages = lazy(() => import("./pages/LegalPages"));
const Dropdowns = lazy(() => import("./pages/Dropdowns"));
const Reports = lazy(() => import("./pages/Reports"));
const Settings = lazy(() => import("./pages/Settings"));

/** The server checks every call; this only avoids showing an empty page. */
const SignedIn = ({ children }) => (getToken() ? children : <Navigate to="/login" replace />);

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <AntApp>
        <Suspense fallback={<Spin size="large" style={{ display: "block", margin: "30vh auto" }} />}>
          <Routes>
            <Route path="/login" element={getToken() ? <Navigate to="/" replace /> : <Login />} />
            <Route
              element={
                <SignedIn>
                  <Layout />
                </SignedIn>
              }
            >
              <Route path="/" element={<Overview />} />
              <Route path="/members" element={<Members />} />
              <Route path="/members/:id" element={<Member />} />
              <Route path="/members/:id/edit" element={<MemberEdit />} />
              <Route path="/verification" element={<Verification />} />
              <Route path="/gold-badge" element={<GoldBadge />} />
              <Route path="/photos" element={<Photos />} />
              <Route path="/interests" element={<Interests />} />
              <Route path="/deleted-members" element={<DeletedMembers />} />
              <Route path="/plans" element={<Plans />} />
              <Route path="/addon-packs" element={<AddonPacks />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/feedback" element={<Reviews />} />
              <Route path="/success-stories" element={<SuccessStories />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/email-templates" element={<EmailTemplates />} />
              <Route path="/policies" element={<LegalPages />} />
              <Route path="/dropdowns" element={<Dropdowns />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AntApp>
    </ConfigProvider>
  );
}
