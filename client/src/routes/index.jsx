import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestRoute, ProtectedRoute } from './guards.jsx';
import AppLayout from '../layouts/AppLayout.jsx';

const Landing = lazy(() => import('../pages/public/Landing.jsx'));
const Login = lazy(() => import('../pages/public/Login.jsx'));
const Register = lazy(() => import('../pages/public/Register.jsx'));
const VerifyOtp = lazy(() => import('../pages/public/VerifyOtp.jsx'));
const ForgotPassword = lazy(() => import('../pages/public/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('../pages/public/ResetPassword.jsx'));
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard.jsx'));
const Discover = lazy(() => import('../pages/dashboard/Discover.jsx'));
const Friends = lazy(() => import('../pages/dashboard/Friends.jsx'));
const FriendRequests = lazy(() => import('../pages/dashboard/FriendRequests.jsx'));
const Profile = lazy(() => import('../pages/dashboard/Profile.jsx'));
const EditProfile = lazy(() => import('../pages/dashboard/EditProfile.jsx'));
const PublicProfile = lazy(() => import('../pages/dashboard/PublicProfile.jsx'));
const Messages = lazy(() => import('../pages/dashboard/Messages.jsx'));
const Calls = lazy(() => import('../pages/dashboard/Calls.jsx'));
const CallRoom = lazy(() => import('../pages/dashboard/CallRoom.jsx'));
const Notifications = lazy(() => import('../pages/dashboard/Notifications.jsx'));
const Settings = lazy(() => import('../pages/dashboard/Settings.jsx'));

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>
      <Route path="/app" element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="discover" element={<Discover />} />
          <Route path="friends" element={<Friends />} />
          <Route path="requests" element={<FriendRequests />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:conversationId" element={<Messages />} />
          <Route path="calls" element={<Calls />} />
          <Route path="call" element={<CallRoom />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/edit" element={<EditProfile />} />
          <Route path="u/:username" element={<PublicProfile />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
