import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import {
  User,
  Lock,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Camera,
  Mail,
  FileCheck,
  Trash2,
  KeyRound,
  ArrowRight,
  QrCode,
  Copy,
  Check,
  Smartphone,
  ShieldAlert
} from 'lucide-react';

export default function ProfileSettings({ setCurrentView }) {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  // Email form
  const [email, setEmail] = useState(user?.email || '');
  const [emailMsg, setEmailMsg] = useState('');
  const [loadingEmail, setLoadingEmail] = useState(false);

  // Password form
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [passwordMsg, setPasswordMsg] = useState('');
  const [loadingPassword, setLoadingPassword] = useState(false);

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.two_factor_enabled));
  const [twoFactorSetupData, setTwoFactorSetupData] = useState(null); // { secret, qrCode, uri }
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [twoFactorPassword, setTwoFactorPassword] = useState('');
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [twoFactorMsg, setTwoFactorMsg] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Avatar upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarMsg, setAvatarMsg] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [loadingAvatar, setLoadingAvatar] = useState(false);

  // Global error
  const [errorMsg, setErrorMsg] = useState('');

  // Strictly compute First Name and Surname ONLY
  const firstName = user?.first_name || (user?.full_name ? user.full_name.split(' ')[0] : 'Student');
  const lastName = user?.last_name || (user?.full_name ? user.full_name.split(' ').slice(-1)[0] : '');
  const displayName = `${firstName} ${lastName}`.trim();

  // Initials for avatar placeholder
  const initials = `${firstName[0] || 'E'}${lastName[0] || 'S'}`.toUpperCase();

  // 1-Week (7 Days) Cooldown check
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  let isCooldownActive = false;
  let remainingDays = 0;
  let remainingHours = 0;
  let nextEligibleFormatted = '';

  if (user?.avatar_updated_at) {
    const lastUpdate = new Date(user.avatar_updated_at).getTime();
    const elapsed = Date.now() - lastUpdate;
    if (elapsed < ONE_WEEK_MS) {
      isCooldownActive = true;
      const remainingMs = ONE_WEEK_MS - elapsed;
      remainingDays = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
      remainingHours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      const nextDate = new Date(lastUpdate + ONE_WEEK_MS);
      nextEligibleFormatted = nextDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  }

  // Handle local file selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAvatarError('Please select an image file (JPG, PNG, or WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Image file exceeds 5MB limit.');
      return;
    }

    setAvatarError('');
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Upload & save avatar
  const handleUploadAvatar = async () => {
    if (!selectedFile) return;

    setLoadingAvatar(true);
    setAvatarMsg('');
    setAvatarError('');

    try {
      const formData = new FormData();
      formData.append('avatar', selectedFile);

      const res = await api.post('/auth/avatar', formData);
      updateUser(res.user);
      setAvatarMsg('Profile photo updated successfully!');
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      setAvatarError(err.message || 'Failed to update photo.');
    } finally {
      setLoadingAvatar(false);
    }
  };

  // Remove avatar photo
  const handleRemoveAvatar = async () => {
    if (!window.confirm('Remove profile photo and restore standard initials?')) return;
    setLoadingAvatar(true);
    setAvatarMsg('');
    setAvatarError('');

    try {
      const res = await api.delete('/auth/avatar');
      updateUser(res.user);
      setAvatarMsg('Profile photo removed.');
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      setAvatarError(err.message || 'Failed to remove photo.');
    } finally {
      setLoadingAvatar(false);
    }
  };

  // Update email address
  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    setLoadingEmail(true);
    setEmailMsg('');
    setErrorMsg('');
    try {
      const res = await api.put('/auth/profile', { email });
      updateUser(res.user);
      setEmailMsg('Contact email updated successfully!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update email address.');
    } finally {
      setLoadingEmail(false);
    }
  };

  // Change password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    setLoadingPassword(true);
    setPasswordMsg('');
    setErrorMsg('');
    try {
      const res = await api.put('/auth/change-password', {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password
      });
      setPasswordMsg(res.message);
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to change password.');
    } finally {
      setLoadingPassword(false);
    }
  };

  // Start 2FA setup (Fetch QR code & secret)
  const handleStart2FASetup = async () => {
    setTwoFactorLoading(true);
    setTwoFactorError('');
    setTwoFactorMsg('');
    try {
      const res = await api.post('/auth/2fa/setup');
      setTwoFactorSetupData(res);
    } catch (err) {
      setTwoFactorError(err.message || 'Failed to generate 2FA setup.');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Verify and activate 2FA
  const handleVerifyAndEnable2FA = async (e) => {
    e.preventDefault();
    if (!twoFactorToken || twoFactorToken.length < 6) {
      setTwoFactorError('Please enter the complete 6-digit code from your authenticator app.');
      return;
    }

    setTwoFactorLoading(true);
    setTwoFactorError('');
    setTwoFactorMsg('');
    try {
      const res = await api.post('/auth/2fa/verify-and-enable', { token: twoFactorToken });
      setTwoFactorEnabled(true);
      setTwoFactorSetupData(null);
      setTwoFactorToken('');
      setTwoFactorMsg(res.message);
      updateUser({ two_factor_enabled: 1 });
    } catch (err) {
      setTwoFactorError(err.message || 'Failed to activate 2FA.');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Disable 2FA
  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setTwoFactorLoading(true);
    setTwoFactorError('');
    setTwoFactorMsg('');
    try {
      const res = await api.post('/auth/2fa/disable', {
        password: twoFactorPassword,
        token: twoFactorToken
      });
      setTwoFactorEnabled(false);
      setShowDisable2FA(false);
      setTwoFactorPassword('');
      setTwoFactorToken('');
      setTwoFactorMsg(res.message);
      updateUser({ two_factor_enabled: 0 });
    } catch (err) {
      setTwoFactorError(err.message || 'Failed to disable 2FA.');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Copy secret to clipboard
  const handleCopySecret = () => {
    if (twoFactorSetupData?.secret) {
      navigator.clipboard.writeText(twoFactorSetupData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      
      {/* Page Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 border-t-4 border-t-brand-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono font-bold text-brand-700 uppercase tracking-wider flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-gold-600" />
            <span>Official Student Account & Credentials</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight font-heading mt-0.5">
            Account Profile & Academic Security
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage your verified institutional identity, contact information, and login credentials.
          </p>
        </div>

        {setCurrentView && user?.role === 'student' && (
          <button
            onClick={() => setCurrentView('cor-management')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-lg text-xs font-bold transition-all border border-brand-200 uppercase tracking-wide font-heading self-start sm:self-auto shadow-sm"
          >
            <FileCheck className="w-4 h-4 text-brand-700" />
            <span>Manage Academic COR</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Column: Solid (Non-Gradient) Student Profile Card */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5 text-center">
          
          {/* Avatar with Solid Flat Institutional Color (NO GRADIENTS) */}
          <div className="flex flex-col items-center">
            <div className="relative group">
              <div className="w-24 h-24 rounded-full overflow-hidden border-3 border-gold-400 ring-4 ring-slate-100 shadow-md flex items-center justify-center bg-[#7a0c0c] text-white font-heading font-black text-2xl tracking-wider">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : user?.avatar_url ? (
                  <img src={user.avatar_url} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              {!isCooldownActive && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loadingAvatar}
                  className="absolute bottom-0 right-0 p-2 bg-brand-700 hover:bg-brand-800 text-gold-300 rounded-full border-2 border-white shadow-md transition-transform hover:scale-110"
                  title="Upload New Profile Photo"
                >
                  <Camera className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={isCooldownActive || loadingAvatar}
            />

            {/* Photo Selection Action Buttons */}
            {selectedFile && (
              <div className="mt-3 space-y-1.5 w-full">
                <div className="text-[11px] text-slate-600 font-medium truncate max-w-[200px] mx-auto">
                  {selectedFile.name}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleUploadAvatar}
                    disabled={loadingAvatar}
                    className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-xs font-bold transition-all shadow-sm font-heading"
                  >
                    {loadingAvatar ? 'Saving...' : 'Save Photo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                    disabled={loadingAvatar}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Remove photo option (if photo exists and not in cooldown) */}
            {user?.avatar_url && !selectedFile && !isCooldownActive && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                disabled={loadingAvatar}
                className="mt-2 text-[11px] font-semibold text-rose-600 hover:text-rose-800 inline-flex items-center space-x-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove photo</span>
              </button>
            )}

            {avatarMsg && (
              <div className="mt-2 text-xs text-emerald-700 font-bold flex items-center justify-center space-x-1">
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{avatarMsg}</span>
              </div>
            )}

            {avatarError && (
              <div className="mt-2 text-xs text-rose-600 font-medium flex items-center justify-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{avatarError}</span>
              </div>
            )}
          </div>

          {/* Student Identity Display (First Name and Surname ONLY) */}
          <div className="space-y-1 pt-1 border-t border-slate-100">
            <h2 className="text-base font-black text-slate-900 font-heading">
              {displayName}
            </h2>
            <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-brand-50 text-brand-800 border border-brand-200">
              {user?.role === 'admin' ? 'Administrator' : 'Student • Enrolled'}
            </div>
            <div className="text-xs text-slate-500 font-mono pt-1">
              {user?.student_id || 'No Student ID'}
            </div>
            <div className="text-[11px] text-slate-600 font-medium">
              {user?.course_department || 'General Academic'}
            </div>
            <div className="text-[11px] text-gold-600 font-bold">
              {user?.year_level ? `Year ${user.year_level}` : '1st Year'}
            </div>
          </div>

          {/* Avatar Cooldown (Only displayed if cooldown is ACTIVE) */}
          {isCooldownActive && (
            <div className="pt-2">
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 text-left text-[11px] space-y-1">
                <div className="font-bold flex items-center space-x-1 text-amber-950 font-heading uppercase text-[10px]">
                  <Lock className="w-3 h-3 text-amber-600 flex-shrink-0" />
                  <span>Avatar 1-Week Cooldown Active</span>
                </div>
                <p className="text-[10px] text-amber-800 leading-tight">
                  Next photo change allowed on {nextEligibleFormatted} ({remainingDays}d {remainingHours}h remaining).
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Verified Credentials & Combined Security Settings */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card 1: Verified Academic Credentials & Contact */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-brand-700" />
                <h3 className="text-sm font-bold text-slate-900 font-heading">
                  Verified Academic Credentials
                </h3>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Registrar Verified
              </span>
            </div>

            {/* Institutional Security Notice */}
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
              <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-700" />
                <span>Identity Protection Policy</span>
              </div>
              <p>
                First Name, Surname, and Student ID are verified against official EARIST records and are locked from manual student edits. For updates, upload your official COR or contact the CCS Registrar.
              </p>
            </div>

            {emailMsg && (
              <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-1.5">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{emailMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* First Name (Read-Only) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">First Name</label>
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Locked</span>
                  </span>
                </div>
                <input
                  type="text"
                  disabled
                  value={firstName}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700 font-medium cursor-not-allowed select-none"
                />
              </div>

              {/* Surname (Read-Only) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Surname</label>
                  <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Locked</span>
                  </span>
                </div>
                <input
                  type="text"
                  disabled
                  value={lastName}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700 font-medium cursor-not-allowed select-none"
                />
              </div>
            </div>

            {/* Student ID (Read-Only) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">Student ID Number</label>
                <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Locked</span>
                </span>
              </div>
              <input
                type="text"
                disabled
                value={user?.student_id || 'Not Assigned'}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-md text-xs text-slate-700 font-mono font-bold cursor-not-allowed select-none"
              />
            </div>

            {/* Editable Email Address */}
            <form onSubmit={handleUpdateEmail} className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  EARIST Email Address (Editable Contact Detail)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingEmail}
                className="py-2 px-4 bg-brand-800 hover:bg-brand-900 text-white rounded-md text-xs font-bold transition-colors disabled:opacity-50 uppercase tracking-wide font-heading shadow-sm"
              >
                {loadingEmail ? 'Saving...' : 'Update Contact Email'}
              </button>
            </form>
          </div>

          {/* Card 2: Combined Password & Two-Factor Authentication (2FA) Security Section */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <KeyRound className="w-4 h-4 text-brand-700" />
                <h3 className="text-sm font-bold text-slate-900 font-heading">
                  Account Security (Password & 2FA)
                </h3>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                twoFactorEnabled
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}>
                {twoFactorEnabled ? '2FA Protected' : 'Standard Security'}
              </span>
            </div>

            {/* Section A: Change Account Password */}
            <div className="space-y-4">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider font-heading flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-700" />
                <span>Update Account Password</span>
              </div>

              {passwordMsg && (
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{passwordMsg}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwordForm.current_password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={passwordForm.new_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                      placeholder="Min. 6 characters"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={passwordForm.confirm_password}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loadingPassword}
                    className="py-2 px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-bold transition-colors disabled:opacity-50 uppercase tracking-wide font-heading shadow-sm"
                  >
                    {loadingPassword ? 'Updating...' : 'Save New Password'}
                  </button>
                </div>
              </form>
            </div>

            {/* Divider */}
            <div className="pt-2 border-t border-slate-200" />

            {/* Section B: Two-Factor Authentication (2FA) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 uppercase tracking-wider font-heading flex items-center space-x-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-brand-700" />
                    <span>Two-Factor Authentication (2FA)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Require a 6-digit security code from your authenticator app when logging in.
                  </p>
                </div>

                <div className="flex-shrink-0">
                  {twoFactorEnabled ? (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Active</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Disabled</span>
                    </span>
                  )}
                </div>
              </div>

              {twoFactorMsg && (
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-1.5">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{twoFactorMsg}</span>
                </div>
              )}

              {twoFactorError && (
                <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                  <span>{twoFactorError}</span>
                </div>
              )}

              {/* 2FA Status & Controls */}
              {!twoFactorEnabled && !twoFactorSetupData && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-slate-600 space-y-0.5">
                    <div className="font-bold text-slate-800">Add an extra layer of defense</div>
                    <p className="text-[11px] text-slate-500">
                      Compatible with Google Authenticator, Microsoft Authenticator, and Authy.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStart2FASetup}
                    disabled={twoFactorLoading}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition-all shadow-sm font-heading whitespace-nowrap self-start sm:self-auto"
                  >
                    <QrCode className="w-3.5 h-3.5 text-gold-300" />
                    <span>{twoFactorLoading ? 'Generating QR...' : 'Enable 2FA'}</span>
                  </button>
                </div>
              )}

              {/* Setup Flow (QR Code & Secret) */}
              {twoFactorSetupData && !twoFactorEnabled && (
                <div className="p-5 rounded-xl bg-slate-50 border border-brand-200/80 space-y-4">
                  <div className="text-xs font-bold text-brand-900 font-heading uppercase flex items-center space-x-1.5">
                    <QrCode className="w-4 h-4 text-brand-700" />
                    <span>Step 1: Scan QR Code with Authenticator</span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    {/* QR Code Graphic */}
                    <div className="p-2 bg-white rounded-lg border border-slate-300 shadow-sm flex-shrink-0">
                      <img
                        src={twoFactorSetupData.qrCode}
                        alt="2FA QR Code"
                        className="w-36 h-36 object-contain"
                      />
                    </div>

                    <div className="space-y-2.5 text-xs text-slate-700 flex-1">
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Scan the code using your mobile authenticator app. If your camera is unavailable, you can manually enter the secret key below:
                      </p>

                      <div className="flex items-center space-x-2">
                        <code className="px-2.5 py-1.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-xs font-bold tracking-wider select-all break-all">
                          {twoFactorSetupData.secret}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopySecret}
                          className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors"
                          title="Copy Key"
                        >
                          {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Verification Input */}
                  <form onSubmit={handleVerifyAndEnable2FA} className="pt-3 border-t border-slate-200 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider font-heading mb-1">
                        Step 2: Enter 6-Digit Code from App
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={twoFactorToken}
                        onChange={(e) => setTwoFactorToken(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        className="w-44 px-3 py-2 border border-slate-300 rounded-md text-center text-sm font-mono tracking-widest font-bold focus:ring-2 focus:ring-brand-700 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="submit"
                        disabled={twoFactorLoading || twoFactorToken.length < 6}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-md text-xs font-bold transition-all shadow-sm font-heading"
                      >
                        {twoFactorLoading ? 'Activating...' : 'Verify & Activate 2FA'}
                      </button>

                      <button
                        type="button"
                        onClick={() => { setTwoFactorSetupData(null); setTwoFactorToken(''); }}
                        className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Active 2FA Actions (Disable) */}
              {twoFactorEnabled && (
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-emerald-950 space-y-0.5">
                      <div className="font-bold flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Two-Factor Authentication is actively protecting your account</span>
                      </div>
                      <p className="text-[11px] text-emerald-800">
                        A verification code from your authenticator app is required on every sign-in.
                      </p>
                    </div>

                    {!showDisable2FA && (
                      <button
                        type="button"
                        onClick={() => setShowDisable2FA(true)}
                        className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-lg text-xs font-bold transition-colors shadow-sm whitespace-nowrap self-start sm:self-auto"
                      >
                        Disable 2FA
                      </button>
                    )}
                  </div>

                  {/* Disable Confirmation Form */}
                  {showDisable2FA && (
                    <form onSubmit={handleDisable2FA} className="pt-3 border-t border-emerald-200/80 space-y-3">
                      <div className="text-xs font-bold text-rose-800 flex items-center space-x-1">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                        <span>Confirm Disabling Two-Factor Authentication</span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Please enter your current account password or 6-digit code to turn off 2FA:
                      </p>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
                        <input
                          type="password"
                          required
                          value={twoFactorPassword}
                          onChange={(e) => setTwoFactorPassword(e.target.value)}
                          placeholder="Your account password"
                          className="flex-1 px-3 py-1.5 border border-slate-300 rounded-md text-xs focus:ring-2 focus:ring-brand-700 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={twoFactorLoading}
                          className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white rounded-md text-xs font-bold transition-colors font-heading"
                        >
                          {twoFactorLoading ? 'Disabling...' : 'Confirm Disable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowDisable2FA(false); setTwoFactorPassword(''); }}
                          className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
