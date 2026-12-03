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
  signInOwnerWithGooglePopup,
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
        ? 'یہ ای میل پہلے سے رجسٹرڈ ہے۔ نیچے "ای میل پر ری سیٹ لنک بھیجیں" پر کلک کر کے اپنا نیا ایڈمن پاسورڈ سیٹ کریں، یا اوپر "Owner Gmail" بٹن سے فوراً لاگ ان کریں۔'
        : 'This email is already registered. Click "Send Reset Email" below to set a password, or use the "Sign in with Owner Gmail" button above.';
    }
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return isUrdu
        ? 'پاسورڈ میچ نہیں ہوا۔ اگر آپ اپنا Gmail پاسورڈ استعمال کر رہے ہیں تو اوپر "Owner Gmail" بٹن دبائیں، یا نیچے "پاسورڈ ری سیٹ لنک" / "نیا ایڈمن پاسورڈ بنائیں" استعمال کریں۔'
        : 'Email or password could not be verified. To sign in with your Gmail account directly, click "Sign in with Owner Gmail" above — or use "Create Admin Password" / "Send Reset Email" below.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return isUrdu
        ? 'گوگل لاگ ان ونڈو بند ہو گئی۔ براہ کرم دوبارہ کوشش کریں۔'
        : 'Google sign-in popup was closed. Please try again.';
    }
    if (code === 'auth/popup-blocked') {
      return isUrdu
        ? 'براؤزر نے پاپ اپ ونڈو بلاک کر دی ہے۔ براہ کرم پاپ اپ کی اجازت دیں یا نیچے ای میل اور پاسورڈ سے لاگ ان کریں۔'
        : 'Browser blocked the Google popup. Please allow popups for this site or sign in with Email & Password below.';
    }
    if (code === 'auth/operation-not-allowed') {
      return isUrdu
        ? 'فائر بیس کنسول میں Email/Password لاگ ان فعال نہیں ہے۔ اوپر "Owner Gmail" بٹن استعمال کریں یا فائر بیس میں Email/Password آن کریں۔'
        : 'Email/Password sign-in is disabled in Firebase Console. Use "Sign in with Owner Gmail" above or enable Email/Password in Firebase.';
    }
    if (code === 'auth/invalid-email') {
      return isUrdu
        ? 'براہ کرم درست ای میل ایڈریس درج کریں۔'
        : 'Please enter a valid email address.';
    }
    if (code === 'auth/too-many-requests') {
      return isUrdu
        ? 'بہت زیادہ کوششیں۔ براہ کرم اوپر "Owner Gmail" بٹن استعمال کریں یا چند منٹ بعد کوشش کریں۔'
        : 'Too many failed attempts. Use "Sign in with Owner Gmail" above or wait a few minutes.';
    }
    if (code === 'auth/weak-password') {
      return isUrdu
        ? 'پاسورڈ کم از کم 6 حروف کا ہونا ضروری ہے۔'
        : 'Password must be at least 6 characters.';
    }
    return err?.message || (isUrdu ? 'لاگ ان میں مسئلہ پیش آیا۔' : 'Could not sign in.');
  };

  const handleOwnerGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setShowStaticRecovery(false);
    setIsLoading(true);
    try {
      const fbUser = await signInOwnerWithGooglePopup();
      const signedEmail = (fbUser.email || '').trim().toLowerCase();
      if (!fbUser.emailVerified || signedEmail !== AUTHORIZED_ADMIN_EMAIL) {
        await signOutFirebaseUser().catch(() => {});
        setErrorMsg(
          isUrdu
            ? `صرف مجاز اونر Gmail (${AUTHORIZED_ADMIN_EMAIL}) سے ایڈمن پینل کھل سکتا ہے۔ آپ نے "${signedEmail || 'unknown'}" منتخب کیا۔`
            : `Only the authorized owner Gmail (${AUTHORIZED_ADMIN_EMAIL}) can unlock Admin Panel. You selected "${signedEmail || 'unknown'}".`
        );
        return;
      }
      await completeFirebaseAdminLogin(fbUser);
    } catch (err: any) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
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
          ? `پاسورڈ سیٹ/ری سیٹ لنک ${cleanEmail} پر بھیج دیا گیا ہے! اپنا Gmail ان باکس (اور Spam فولڈر) کھولیں، لنک پر کلک کر کے نیا پاسورڈ سیٹ کریں، یا اوپر "Owner Gmail" بٹن سے فوراً لاگ ان کریں۔`
          : `Password reset link sent to ${cleanEmail}! Check your Gmail inbox (and Spam folder), open the link to set your password, or use "Sign in with Owner Gmail" above.`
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
              ? `یہ ای میل (${trimmedEmail}) پہلے سے موجود ہے۔ آپ کے لیے پاسورڈ سیٹ/ری سیٹ لنک Gmail پر بھیج دیا گیا ہے — یا اوپر "Owner Gmail" بٹن سے فوراً لاگ ان کریں!`
              : `This email (${trimmedEmail}) already exists in Firebase. A password reset link has been sent to your Gmail — or click "Sign in with Owner Gmail" above to sign in immediately!`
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
                ? `مجاز اونر Gmail (${AUTHORIZED_ADMIN_EMAIL}) یا ای میل و پاسورڈ سے لاگ ان کریں`
                : `Sign in with Owner Gmail (${AUTHORIZED_ADMIN_EMAIL}) or Admin Password`}
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Primary Instant Owner Gmail Sign-In Button */}
          <button
            type="button"
            disabled={isLoading || statusLoading}
            onClick={handleOwnerGoogleSignIn}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#2A1208] hover:bg-[#3B190B] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 border border-orange-400/30 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
              />
            </svg>
            <span>
              {isUrdu
                ? `اپنے Gmail (${AUTHORIZED_ADMIN_EMAIL}) سے لاگ ان کریں`
                : `Sign in with Owner Gmail (${AUTHORIZED_ADMIN_EMAIL})`}
            </span>
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#F0D6C4] w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9A7563] whitespace-nowrap">
              {isUrdu ? 'یا ای میل اور پاسورڈ' : 'OR EMAIL & PASSWORD'}
            </span>
            <div className="border-t border-[#F0D6C4] w-full" />
          </div>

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
                  ? 'پہلی بار ایڈمن ای میل اور پاسورڈ سیٹ کریں، یا اوپر اپنے مجاز Gmail بٹن سے فوراً لاگ ان کریں۔'
                  : 'First-time setup: Create your Admin password below, or sign in instantly with your Owner Gmail above.'}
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

          <div className="pt-3 border-t border-[#FFF1E6] flex items-center justify-center gap-2 text-xs text-[#7D5A4A] text-center">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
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
