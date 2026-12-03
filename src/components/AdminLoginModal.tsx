import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  KeyRound,
  X,
  ShieldCheck,
  AlertCircle,
  UserCheck,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  AUTHORIZED_ADMIN_EMAIL,
  createAdminWithEmailPassword,
  getAdminRoleFromFirestore,
  sendAdminPasswordResetEmail,
  sendAdminVerificationEmail,
  signInAdminWithEmailPassword,
  signOutFirebaseUser,
  verifyAdminAccess,
} from '../firebase';
import {
  AdminSessionUser,
  claimMasterAdmin,
  exchangeFirebaseTokenForAdminSession,
  getAdminAuthStatus,
  isBackendUnavailableError,
  loginAdminWithCredentials,
} from '../utils/adminAuthApi';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (session: { token: string; user: AdminSessionUser }) => void;
  langMode?: 'ur' | 'en' | 'bi';
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
  langMode = 'en',
}) => {
  const [email, setEmail] = useState(AUTHORIZED_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showStaticRecovery, setShowStaticRecovery] = useState(false);
  const [pendingVerifyUser, setPendingVerifyUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg('');
    setInfoMsg('');
    setShowStaticRecovery(false);
    setPendingVerifyUser(null);
    setPassword('');
    setConfirmPassword('');
    setStatusLoading(true);
    getAdminAuthStatus()
      .then((status) => {
        if (!active) return;
        setStaticMode(Boolean(status.staticMode));
        setIsSetupMode(!status.claimed);
        if (status.defaultEmail && !email) {
          setEmail(status.defaultEmail);
        } else if (!email) {
          setEmail(AUTHORIZED_ADMIN_EMAIL);
        }
      })
      .catch(() => {
        if (active) {
          setStaticMode(true);
          setIsSetupMode(false);
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isUrdu = langMode === 'ur';

  const completeFirebaseAdminLogin = async (fbUser: FirebaseUser) => {
    await fbUser.reload().catch(() => {});
    if (!fbUser.emailVerified) {
      await sendAdminVerificationEmail(fbUser).catch(() => {});
      setPendingVerifyUser(fbUser);
      setShowStaticRecovery(false);
      setInfoMsg(
        isUrdu
          ? 'آپ کے ای میل پر تصدیقی لنک بھیج دیا گیا ہے۔ براہ کرم اپنا ان باکس کھول کر لنک پر کلک کریں اور نیچے "تصدیق مکمل ہو گئی" بٹن دبائیں۔'
          : 'A verification link has been sent to your email inbox. Please verify your email address, then click "I Verified My Email — Continue" below.'
      );
      return;
    }

    const idToken = await fbUser.getIdToken(true);
    const isAuthorized = await verifyAdminAccess(fbUser);
    if (!isAuthorized) {
      await signOutFirebaseUser().catch(() => {});
      throw new Error(
        isUrdu
          ? `رسائی مسترد: صرف مجاز ایڈمن ای میل (${AUTHORIZED_ADMIN_EMAIL}) یا مدعو کردہ ٹیم ممبرز لاگ ان کر سکتے ہیں۔`
          : `Access denied: only authorized admin (${AUTHORIZED_ADMIN_EMAIL}) or invited team accounts may sign in.`
      );
    }

    const userEmail = (fbUser.email || email).trim().toLowerCase();
    const fallbackRole = await getAdminRoleFromFirestore(fbUser.uid, userEmail);
    let sessionPayload: { token: string; user: AdminSessionUser } = {
      token: 'firebase-static',
      user: {
        id: fbUser.uid,
        email: userEmail,
        name: fbUser.displayName || (fallbackRole === 'owner' ? 'Store Owner' : 'Team Member'),
        role: fallbackRole,
      },
    };

    if (!staticMode) {
      try {
        sessionPayload = await exchangeFirebaseTokenForAdminSession(idToken);
      } catch (err: any) {
        if (isBackendUnavailableError(err)) {
          setStaticMode(true);
        } else {
          throw err;
        }
      }
    }

    setPassword('');
    setConfirmPassword('');
    setShowStaticRecovery(false);
    setPendingVerifyUser(null);
    onAuthenticated(sessionPayload);
  };

  const formatFirebaseAuthError = (err: any): string => {
    const code = String(err?.code || '');
    if (code === 'auth/email-already-in-use') {
      return isUrdu
        ? 'یہ ای میل پہلے سے رجسٹرڈ ہے۔ نیچے "ای میل پر ری سیٹ لنک بھیجیں" پر کلک کر کے اپنا نیا ایڈمن پاسورڈ سیٹ کریں۔'
        : 'This email is already registered. Click "Send Reset Email" below to set your Admin password.';
    }
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return isUrdu
        ? 'ای میل یا پاسورڈ غلط ہے۔ اگر آپ نیا پاسورڈ بنانا چاہتے ہیں تو نیچے "ای میل پر ری سیٹ لنک بھیجیں" یا "پہلی بار پاسورڈ بنائیں" استعمال کریں۔'
        : 'Invalid email or password. Use "Send Reset Email" or "Create Admin Password" below if you need to set up your password.';
    }
    if (code === 'auth/operation-not-allowed') {
      return isUrdu
        ? 'فائر بیس کنسول میں Email/Password لاگ ان فعال نہیں ہے۔ براہ کرم فائر بیس میں Email/Password آن کریں۔'
        : 'Email/Password sign-in is disabled in Firebase Console. Please enable Email/Password in Firebase Authentication.';
    }
    if (code === 'auth/invalid-email') {
      return isUrdu
        ? 'براہ کرم درست ای میل ایڈریس درج کریں۔'
        : 'Please enter a valid email address.';
    }
    if (code === 'auth/too-many-requests') {
      return isUrdu
        ? 'بہت زیادہ ناکام کوششیں۔ براہ کرم چند منٹ بعد دوبارہ کوشش کریں یا پاسورڈ ری سیٹ کریں۔'
        : 'Too many failed attempts. Please wait a few minutes or reset your password.';
    }
    if (code === 'auth/weak-password') {
      return isUrdu
        ? 'پاسورڈ کم از کم 6 حروف کا ہونا ضروری ہے۔'
        : 'Password must be at least 6 characters.';
    }
    return err?.message || (isUrdu ? 'لاگ ان میں مسئلہ پیش آیا۔' : 'Could not sign in.');
  };

  const handleSendPasswordReset = async (targetEmail?: string) => {
    const cleanEmail = (targetEmail ?? email).trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg(
        isUrdu
          ? 'پاسورڈ ری سیٹ کرنے کے لیے براہ کرم درست ای میل درج کریں۔'
          : 'Please enter a valid email address to send the password reset link.'
      );
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await sendAdminPasswordResetEmail(cleanEmail);
      setIsSetupMode(false);
      setShowStaticRecovery(false);
      setInfoMsg(
        isUrdu
          ? `پاسورڈ سیٹ/ری سیٹ لنک ${cleanEmail} پر بھیج دیا گیا ہے! اپنا ان باکس (اور Spam فولڈر) کھولیں، لنک پر کلک کر کے نیا پاسورڈ سیٹ کریں اور پھر ای میل و پاسورڈ سے لاگ ان کریں۔`
          : `Password reset link sent to ${cleanEmail}! Check your inbox (and Spam folder), set your password via the link, then sign in with Email & Password below.`
      );
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateOrRecoverStaticAccount = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg(
        isUrdu ? 'براہ کرم درست ای میل ایڈریس درج کریں۔' : 'Please enter a valid email address.'
      );
      return;
    }
    if (password.length < 6) {
      setIsSetupMode(true);
      setShowStaticRecovery(false);
      setErrorMsg(
        isUrdu
          ? 'نیا ایڈمن پاسورڈ بنانے کے لیے کم از کم 6 حروف کا پاسورڈ درج کریں اور نیچے محفوظ کریں۔'
          : 'Enter a password of at least 6 characters and confirm it below to create your Admin password.'
      );
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const fbUser = await createAdminWithEmailPassword(trimmedEmail, password);
      await completeFirebaseAdminLogin(fbUser);
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/email-already-in-use') {
        try {
          await sendAdminPasswordResetEmail(trimmedEmail);
          setIsSetupMode(false);
          setShowStaticRecovery(false);
          setInfoMsg(
            isUrdu
              ? `یہ ای میل (${trimmedEmail}) پہلے سے موجود ہے۔ آپ کے لیے پاسورڈ سیٹ/ری سیٹ لنک ای میل پر بھیج دیا گیا ہے — لنک کے ذریعے پاسورڈ سیٹ کر کے لاگ ان کریں۔`
              : `This email (${trimmedEmail}) already exists. A password reset link has been sent to your email — set your password and sign in below.`
          );
        } catch (resetErr: any) {
          setShowStaticRecovery(true);
          setErrorMsg(formatFirebaseAuthError(resetErr));
        }
      } else {
        setErrorMsg(formatFirebaseAuthError(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setShowStaticRecovery(false);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMsg(
        isUrdu
          ? 'براہ کرم اپنا ای میل اور پاسورڈ درج کریں۔'
          : 'Please enter your email and password.'
      );
      return;
    }

    if (isSetupMode) {
      if (password.length < 6) {
        setErrorMsg(
          isUrdu
            ? 'پاسورڈ کم از کم 6 حروف کا ہونا ضروری ہے۔'
            : 'Password must be at least 6 characters.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(
          isUrdu
            ? 'دونوں پاسورڈ آپس میں میچ نہیں کر رہے۔'
            : 'Passwords do not match.'
        );
        return;
      }
    }

    setIsLoading(true);
    try {
      if (!staticMode) {
        try {
          const session = isSetupMode
            ? await claimMasterAdmin(trimmedEmail, password)
            : await loginAdminWithCredentials(trimmedEmail, password);

          // Also sign into Firebase quietly if same credentials work there, so Firestore stays synced
          signInAdminWithEmailPassword(trimmedEmail, password).catch(() => {});
          setPassword('');
          setConfirmPassword('');
          onAuthenticated(session);
          return;
        } catch (serverErr: any) {
          if (isBackendUnavailableError(serverErr)) {
            setStaticMode(true);
          } else if (isSetupMode) {
            throw serverErr;
          }
          // Even when Express rejects with 401 (e.g. ADMIN_PASSCODE differs from Firebase password), try Firebase Email/Password & token exchange!
        }
      }

      const fbUser = isSetupMode
        ? await createAdminWithEmailPassword(trimmedEmail, password)
        : await signInAdminWithEmailPassword(trimmedEmail, password);
      await completeFirebaseAdminLogin(fbUser);
    } catch (err: any) {
      setShowStaticRecovery(true);
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerifyUser) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      await sendAdminVerificationEmail(pendingVerifyUser);
      setInfoMsg(
        isUrdu
          ? 'تصدیقی ای میل دوبارہ بھیج دی گئی ہے! براہ کرم اپنا ان باکس یا اسپیم فولڈر چیک کریں۔'
          : 'Verification email resent! Please check your inbox and spam folder.'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not resend verification email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecheckVerification = async () => {
    if (!pendingVerifyUser) return;
    setIsLoading(true);
    setErrorMsg('');
    try {
      await completeFirebaseAdminLogin(pendingVerifyUser);
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C0D06]/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#F0D6C4] relative text-[#231109] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer z-10 transition-colors"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Deep Espresso & Saffron Orange Console Header */}
        <div className="bg-obsidian-glow text-white px-6 py-6 flex items-center gap-4 border-b border-orange-500/20">
          <div className="w-12 h-12 rounded-xl bg-orange-500/20 border border-orange-400/40 text-orange-300 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="pr-8">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-orange-300 block mb-0.5">
              SH Miracle Console
            </span>
            <h2 className="font-display text-lg font-bold text-white leading-tight">
              {isSetupMode
                ? isUrdu
                  ? 'ایڈمن اکاؤنٹ سیٹ اپ'
                  : 'Set Admin Credentials'
                : isUrdu
                ? 'ایڈمن پینل لاگ ان'
                : 'Admin & Team Sign In'}
            </h2>
            <p className="text-xs text-orange-100/80 mt-1">
              {isUrdu
                ? 'صرف ای میل اور پاسورڈ کے ذریعے لاگ ان کریں'
                : 'Sign in strictly with authorized Email & Password'}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs font-semibold space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>

              {(staticMode || showStaticRecovery) && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  {!isSetupMode && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleCreateOrRecoverStaticAccount}
                      className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#2A1208] hover:bg-[#3B190B] text-white font-bold text-xs cursor-pointer transition-colors"
                    >
                      {isUrdu ? 'پہلی بار پاسورڈ بنائیں' : 'Create Admin Password'}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSendPasswordReset()}
                    className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:border-[#EA580C] text-[#9A3412] font-bold text-xs cursor-pointer transition-colors"
                  >
                    {isUrdu ? 'ای میل پر ری سیٹ لنک بھیجیں' : 'Send Reset Email'}
                  </button>
                </div>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="bg-[#FFF1E6] border border-[#F0D6C4] text-[#9A3412] p-3.5 rounded-xl text-xs font-semibold space-y-2.5">
              <p className="leading-relaxed">{infoMsg}</p>
              {pendingVerifyUser && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRecheckVerification}
                    disabled={isLoading}
                    className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isUrdu ? 'تصدیق مکمل ہو گئی — آگے بڑھیں' : 'I Verified My Email — Continue'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={isLoading}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#F0D6C4] hover:border-[#EA580C] text-[#9A3412] font-bold text-xs cursor-pointer"
                  >
                    {isUrdu ? 'دوبارہ لنک بھیجیں' : 'Resend Email'}
                  </button>
                </div>
              )}
            </div>
          )}

          {isSetupMode && !statusLoading && (
            <div className="bg-[#FFF1E6] border border-[#F0D6C4] text-[#2A1208] p-3.5 rounded-xl text-xs font-medium flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 shrink-0 text-[#EA580C] mt-0.5" />
              <span>
                {isUrdu
                  ? 'پہلی بار ایڈمن ای میل اور پاسورڈ سیٹ کریں تاکہ صرف آپ پاسورڈ سے لاگ ان کر سکیں۔'
                  : 'First-time setup: Create your secure Email & Admin password below.'}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                {isUrdu ? 'ای میل (Email Address)' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A7563] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={AUTHORIZED_ADMIN_EMAIL}
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#5C3D2E]">
                  {isUrdu ? 'ایڈمن پاسورڈ (Admin Password)' : 'Admin Password'}
                </label>
                {!isSetupMode && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSendPasswordReset()}
                    className="text-[11px] font-bold text-[#C2410C] hover:text-[#9A3412] hover:underline cursor-pointer"
                  >
                    {isUrdu ? 'پاسورڈ بھول گئے / ری سیٹ کریں؟' : 'Forgot / Reset Password?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6E4735] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSetupMode ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#5C3D2E] hover:text-[#231109] hover:bg-[#FFF1E6] flex items-center justify-center cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                  {isUrdu ? 'پاسورڈ کی تصدیق کریں' : 'Confirm Password'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6E4735] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || statusLoading}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
            >
              <span>
                {isLoading || statusLoading
                  ? isUrdu
                    ? 'تصدیق ہو رہی ہے...'
                    : 'Verifying...'
                  : isSetupMode
                  ? isUrdu
                    ? 'پاسورڈ سیو کریں اور ایڈمن پینل کھولیں'
                    : 'Save & Open Console'
                  : isUrdu
                  ? 'ایڈمن پینل کھولیں'
                  : 'Sign In to Console'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {staticMode && (
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSetupMode((prev) => !prev);
                  setErrorMsg('');
                  setInfoMsg('');
                  setShowStaticRecovery(false);
                }}
                className="text-xs font-bold text-[#C2410C] hover:text-[#9A3412] hover:underline cursor-pointer"
              >
                {isSetupMode
                  ? isUrdu
                    ? 'پہلے سے اکاؤنٹ موجود ہے؟ لاگ ان کریں'
                    : 'Already set up? Sign In instead'
                  : isUrdu
                  ? 'پہلی بار سائن ان کر رہے ہیں؟ نیا ایڈمن پاسورڈ سیٹ کریں'
                  : 'First-time setup? Create Admin Password'}
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-[#FFF1E6] flex items-center justify-center gap-2 text-xs text-[#5C3D2E] text-center">
            <ShieldCheck className="w-4 h-4 text-[#C2410C] shrink-0" aria-hidden="true" />
            <span>
              {isUrdu
                ? `صرف تصدیق شدہ اونر (${AUTHORIZED_ADMIN_EMAIL}) اور مدعو ٹیم ممبرز کے لیے۔`
                : `Restricted to verified owner (${AUTHORIZED_ADMIN_EMAIL}) & invited team accounts.`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
