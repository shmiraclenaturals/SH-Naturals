import React, { useState, useEffect } from 'react';
import { Lock, Mail, KeyRound, X, ShieldCheck, AlertCircle, UserCheck, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { signInAdminWithEmailPassword } from '../firebase';
import {
  AdminSessionUser,
  claimMasterAdmin,
  getAdminAuthStatus,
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
  const [statusLoading, setStatusLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg('');
    setPassword('');
    setConfirmPassword('');
    setStatusLoading(true);
    getAdminAuthStatus()
      .then((status) => {
        if (!active) return;
        setIsSetupMode(!status.claimed);
        if (!status.claimed && status.defaultEmail) {
          setEmail(status.defaultEmail);
        }
      })
      .catch(() => {
        if (active) setIsSetupMode(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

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
      const session = isSetupMode
        ? await claimMasterAdmin(trimmedEmail, password)
        : await loginAdminWithCredentials(trimmedEmail, password);

      signInAdminWithEmailPassword(trimmedEmail, password).catch(() => {});

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(session);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (isUrdu
            ? 'غلط ای میل یا پاسورڈ۔ براہ کرم درست تفصیلات درج کریں۔'
            : 'Invalid email or password.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1E25]/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 relative text-slate-900"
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

        {/* Netlify Midnight Header */}
        <div className="bg-[#0E1E25] bg-netlify-grid text-white px-6 py-6 flex items-center gap-4 border-b border-white/10">
          <div className="w-12 h-12 rounded-xl bg-[#00AD9F]/15 border border-[#00AD9F]/40 text-[#00AD9F] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="pr-8">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#00AD9F] block mb-0.5">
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
            <p className="text-xs text-slate-300 mt-1">
              {isSetupMode
                ? isUrdu
                  ? 'اپنا ایڈمن ای میل اور خفیہ پاسورڈ مقرر کریں'
                  : 'Create your protected Master Admin email & password'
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

          {isSetupMode && !statusLoading && (
            <div className="bg-[#00AD9F]/10 border border-[#00AD9F]/30 text-[#0E1E25] p-3.5 rounded-xl text-xs font-medium flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 shrink-0 text-[#00AD9F] mt-0.5" />
              <span>
                {isUrdu
                  ? 'پہلی بار ایڈمن ای میل اور پاسورڈ سیٹ کریں۔ سیٹ ہونے کے بعد صرف یہی ای میل اور پاسورڈ (یا آپ کے انوائٹ کردہ مینیجر/ویور) ایڈمن پینل کھول سکیں گے۔'
                  : 'First-time setup: Set your Master Admin email and password. Once claimed, only your credentials or invited team accounts can access this console.'}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isUrdu ? 'ای میل (Email Address)' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-[#00AD9F] focus:ring-2 focus:ring-[#00AD9F]/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isUrdu ? 'پاسورڈ (Password)' : 'Password'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSetupMode ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[44px] pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-[#00AD9F] focus:ring-2 focus:ring-[#00AD9F]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isUrdu ? 'پاسورڈ کی تصدیق کریں' : 'Confirm Password'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-[#00AD9F] focus:ring-2 focus:ring-[#00AD9F]/20 transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || statusLoading}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#00AD9F] hover:bg-[#059688] text-[#0E1E25] font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer shadow-xs"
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

          <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500 text-center">
            <ShieldCheck className="w-4 h-4 text-[#00AD9F] shrink-0" />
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
