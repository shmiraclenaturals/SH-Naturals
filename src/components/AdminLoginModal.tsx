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
  sendAdminVerificationEmail,
  signInAdminWithEmailPassword,
  signOutFirebaseUser,
  verifyAdminAccess,
} from '../firebase';
import {
  AdminSessionUser,
  claimMasterAdmin,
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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [pendingVerifyUser, setPendingVerifyUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg('');
    setInfoMsg('');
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
      setInfoMsg(
        isUrdu
          ? 'آپ کے ای میل پر تصدیقی لنک بھیج دیا گیا ہے۔ براہ کرم اپنا ان باکس کھول کر لنک پر کلک کریں اور نیچے "تصدیق مکمل ہو گئی" بٹن دبائیں۔'
          : 'A verification link has been sent to your email inbox. Please verify your email address, then click "I Verified My Email — Continue" below.'
      );
      return;
    }

    const isAuthorized = await verifyAdminAccess(fbUser);
    if (!isAuthorized) {
      await signOutFirebaseUser().catch(() => {});
      throw new Error(
        isUrdu
          ? `رسائی مسترد: صرف مجاز ایڈمن ای میل (${AUTHORIZED_ADMIN_EMAIL}) یا مدعو کردہ ٹیم ممبرز لاگ ان کر سکتے ہیں۔`
          : `Access denied: only authorized admin (${AUTHORIZED_ADMIN_EMAIL}) or invited team accounts may sign in.`
      );
    }

    const userEmail = fbUser.email || email.trim().toLowerCase();
    const role = await getAdminRoleFromFirestore(fbUser.uid, userEmail);
    setPassword('');
    setConfirmPassword('');
    setPendingVerifyUser(null);
    onAuthenticated({
      token: 'firebase-static',
      user: {
        id: fbUser.uid,
        email: userEmail,
        name: fbUser.displayName || (role === 'owner' ? 'Store Owner' : 'Team Member'),
        role,
      },
    });
  };

  const formatFirebaseAuthError = (err: any): string => {
    const code = String(err?.code || '');
    if (code === 'auth/email-already-in-use') {
      return isUrdu
        ? 'یہ ای میل پہلے سے رجسٹرڈ ہے۔ براہ کرم سائن ان موڈ استعمال کریں۔'
        : 'This email is already registered. Please switch to Sign In mode.';
    }
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return isUrdu
        ? 'غلط ای میل یا پاسورڈ۔ اگر پہلی بار اس ہوسٹ پر لاگ ان کر رہے ہیں تو نیچے "پہلی بار اکاؤنٹ سیٹ اپ" استعمال کریں۔'
        : 'Invalid email or password. If this is your first login on static hosting, use "First-time setup? Create Admin Password" below.';
    }
    if (code === 'auth/too-many-requests') {
      return isUrdu
        ? 'بہت زیادہ کوششیں۔ براہ کرم چند منٹ بعد دوبارہ کوشش کریں۔'
        : 'Too many failed attempts. Please wait a few minutes and try again.';
    }
    if (code === 'auth/weak-password') {
      return isUrdu
        ? 'پاسورڈ کم از کم 6 حروف کا ہونا ضروری ہے۔'
        : 'Password must be at least 6 characters.';
    }
    return err?.message || (isUrdu ? 'لاگ ان میں مسئلہ پیش آیا۔' : 'Could not sign in.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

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

          signInAdminWithEmailPassword(trimmedEmail, password).catch(() => {});
          setPassword('');
          setConfirmPassword('');
          onAuthenticated(session);
          return;
        } catch (serverErr: any) {
          if (!isBackendUnavailableError(serverErr)) {
            throw serverErr;
          }
          setStaticMode(true);
        }
      }

      // Firebase Email/Password authentication fallback (for Netlify / static deploys without Express backend)
      const fbUser = isSetupMode
        ? await createAdminWithEmailPassword(trimmedEmail, password)
        : await signInAdminWithEmailPassword(trimmedEmail, password);
      await completeFirebaseAdminLogin(fbUser);
    } catch (err: any) {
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
      className="fixed inset-0 z-50 bg-[#1C0D06]/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-[#F0D6C4] relative text-[#231109]"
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
              {isSetupMode
                ? isUrdu
                  ? 'اپنا ایڈمن ای میل اور خفیہ پاسورڈ مقرر کریں'
                  : 'Create your protected Admin email & password'
                : isUrdu
                ? 'ایڈمن، مینیجر یا ویور صرف ای میل اور پاسورڈ سے لاگ ان کریں'
                : 'Email & Password only — Google login is disabled'}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs font-semibold flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="bg-[#FFF1E6] border border-[#F0D6C4] text-[#9A3412] p-3.5 rounded-xl text-xs font-semibold space-y-2.5">
              <p>{infoMsg}</p>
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
                  ? 'پہلی بار ایڈمن ای میل اور پاسورڈ سیٹ کریں۔ سیٹ ہونے کے بعد صرف یہی ای میل اور پاسورڈ ایڈمن پینل کھول سکیں گے۔'
                  : 'First-time setup: Set your Admin email and password. Once created, only authorized accounts can access this console.'}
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
                  placeholder="admin@example.com"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                {isUrdu ? 'پاسورڈ (Password)' : 'Password'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#9A7563] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSetupMode ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-[#9A7563] hover:text-[#231109] hover:bg-[#FFF1E6] flex items-center justify-center cursor-pointer"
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
                  <KeyRound className="w-4 h-4 text-[#9A7563] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm text-[#231109] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || statusLoading}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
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
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setIsSetupMode((prev) => !prev);
                  setErrorMsg('');
                  setInfoMsg('');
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

          <div className="pt-3 border-t border-[#FFF1E6] flex items-center justify-center gap-2 text-xs text-[#7D5A4A] text-center">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>
              {isUrdu
                ? 'گوگل لاگ ان کے ذریعے ایڈمن پینل تک رسائی مکمل طور پر بند ہے۔'
                : 'Google sign-in is disabled here. Email & Password authentication only.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
