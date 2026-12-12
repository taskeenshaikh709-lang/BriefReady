import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Save, Trash2 } from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { PrimaryButton, SecondaryButton, SurfaceCard } from '../components/ui';

export default function SettingsPage({ showToast }) {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [role, setRole] = useState(user?.professional_role || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim()) {
      showToast?.('Full name and username are required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await briefReadyApi.updateMe({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        professional_role: role.trim(),
      });
      setUser(updated);
      showToast?.('Profile details saved.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast?.('Enter your current and new password.', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast?.('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast?.('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await briefReadyApi.updateMe({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast?.('Password updated successfully.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      const res = await briefReadyApi.clearAllProjects();
      setConfirmClearOpen(false);
      showToast?.(res.message || 'Project history cleared.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* User Profile Details */}
      <SurfaceCard className="p-6 sm:p-8">
        <form onSubmit={handleSaveProfile}>
          <h2 className="font-display text-lg font-semibold text-[#171717]">
            User Profile &amp; Account
          </h2>
          <p className="mt-1 text-xs text-[#777777]">
            Manage your BriefReady account identity.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#171717]">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#171717] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717]">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#171717] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717]">Email Address</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1 w-full rounded-xl border border-[#E8E8E8] bg-[#F3F3F1] px-3.5 py-2 text-sm text-[#777777]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#171717]">Professional Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Full-Stack Developer"
                className="mt-1 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm text-[#171717] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <PrimaryButton type="submit" disabled={savingProfile}>
              <Save className="h-3.5 w-3.5" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </PrimaryButton>

            <SecondaryButton onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </SecondaryButton>
          </div>
        </form>
      </SurfaceCard>

      {/* Change Password */}
      <SurfaceCard className="p-6 sm:p-8">
        <form onSubmit={handleChangePassword}>
          <h2 className="font-display text-lg font-semibold text-[#171717]">Change Password</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm focus:border-[#111111] focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm focus:border-[#111111] focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2 text-sm focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>
          <PrimaryButton type="submit" disabled={savingPassword} className="mt-4">
            <KeyRound className="h-3.5 w-3.5" />
            {savingPassword ? 'Updating...' : 'Update Password'}
          </PrimaryButton>
        </form>
      </SurfaceCard>

      {/* Data Management */}
      <SurfaceCard className="border-rose-200 p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold text-[#171717]">Data Management</h2>
        <p className="mt-1 text-xs text-[#777777]">
          Permanently remove all of your saved projects, analyses, and briefs.
        </p>
        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear All Project History
        </button>
      </SurfaceCard>

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Project History?"
        message="This will permanently delete all of your projects, analyses, and generated briefs."
        confirmLabel={clearing ? 'Clearing...' : 'Delete All Projects'}
        onConfirm={handleClearHistory}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
