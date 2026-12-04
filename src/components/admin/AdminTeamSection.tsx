import React, { useState } from 'react';
import {
  AdminSessionUser,
  TeamMemberInfo,
  inviteTeamMember,
  updateTeamMember,
  deleteTeamMember,
  updateOwnerCredentials,
} from '../../utils/adminAuthApi';
import {
  createTeamMemberInFirebaseOptional,
  listTeamMembersFromFirestore,
  updateAdminMemberRoleInFirestore,
  deleteAdminMemberInFirestore,
  sendAdminPasswordResetEmail,
} from '../../firebase';
import {
  AlertCircle,
  UserPlus,
  Eye,
  EyeOff,
  Shield,
  Users,
  Crown,
  Trash2,
  KeyRound,
  Mail,
} from 'lucide-react';

interface AdminTeamSectionProps {
  adminToken: string;
  adminEmail: string;
  teamMembers: TeamMemberInfo[];
  setTeamMembers: React.Dispatch<React.SetStateAction<TeamMemberInfo[]>>;
  teamOwnerInfo: { email: string; name: string; envLocked: boolean } | null;
  teamLoading: boolean;
  teamError: string;
  setTeamError: (msg: string) => void;
  onUpdateOwnerSession?: (token: string, user: AdminSessionUser) => void;
  showToast: (msg: string) => void;
}

export const AdminTeamSection: React.FC<AdminTeamSectionProps> = ({
  adminToken,
  adminEmail,
  teamMembers,
  setTeamMembers,
  teamOwnerInfo,
  teamLoading,
  teamError,
  setTeamError,
  onUpdateOwnerSession,
  showToast,
}) => {
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteShowPass, setInviteShowPass] = useState(false);
  const [inviteRole, setInviteRole] = useState<'manager' | 'viewer'>('manager');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editingMemberPassword, setEditingMemberPassword] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const [ownerCurrentPass, setOwnerCurrentPass] = useState('');
  const [ownerNewEmail, setOwnerNewEmail] = useState(adminEmail);
  const [ownerNewPass, setOwnerNewPass] = useState('');
  const [ownerUpdateLoading, setOwnerUpdateLoading] = useState(false);

  React.useEffect(() => {
    setOwnerNewEmail(adminEmail);
  }, [adminEmail]);

  return (
    <div className="space-y-6">
      {teamError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-xs font-semibold flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{teamError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Invite Manager or Viewer */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#F5E2D4]">
            <div className="w-10 h-10 rounded-xl bg-[#2A1208] text-orange-300 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#231109]">
                نیا ممبر انوائٹ کریں (Invite Team)
              </h2>
              <p className="text-xs text-[#5C3D2E]">
                ای میل اور پاسورڈ درج کر کے مینیجر یا ویور بنائیں
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setTeamError('');
              const trimmedEmail = inviteEmail.trim().toLowerCase();
              if (!trimmedEmail || invitePassword.length < 6) {
                setTeamError('براہ کرم درست ای میل اور کم از کم 6 حروف کا پاسورڈ درج کریں۔');
                return;
              }
              setInviteSubmitting(true);
              try {
                if (adminToken === 'firebase-static') {
                  const fbRes = await createTeamMemberInFirebaseOptional(trimmedEmail, invitePassword, inviteRole, {
                    strict: true,
                  });
                  if (!fbRes.created) {
                    throw new Error(fbRes.errorMessage || 'ممبر اکاؤنٹ بنانے میں مسئلہ آیا۔');
                  }
                  const refreshed = await listTeamMembersFromFirestore();
                  setTeamMembers(refreshed.members);
                  setInviteName('');
                  setInviteEmail('');
                  setInvitePassword('');
                  showToast(
                    fbRes.passwordResetSent
                      ? `${trimmedEmail} کو "${inviteRole === 'manager' ? 'Manager' : 'Viewer'}" بنا کر پاسورڈ سیٹ لنک ای میل کر دیا گیا ہے!`
                      : fbRes.linkedExisting
                      ? `${trimmedEmail} کو "${inviteRole === 'manager' ? 'Manager' : 'Viewer'}" کے طور پر فعال کر دیا گیا ہے!`
                      : `${trimmedEmail} کو "${inviteRole === 'manager' ? 'Manager' : 'Viewer'}" بنا کر تصدیقی ای میل بھیج دی گئی ہے!`
                  );
                } else {
                  const res = await inviteTeamMember(adminToken, {
                    name: inviteName.trim() || trimmedEmail.split('@')[0],
                    email: trimmedEmail,
                    password: invitePassword,
                    role: inviteRole,
                  });
                  await createTeamMemberInFirebaseOptional(trimmedEmail, invitePassword, inviteRole);
                  setTeamMembers((prev) => [res.member, ...prev]);
                  setInviteName('');
                  setInviteEmail('');
                  setInvitePassword('');
                  showToast(
                    `${res.member.email} کو "${res.member.role === 'manager' ? 'Manager' : 'Viewer'}" کے طور پر شامل کر لیا گیا!`
                  );
                }
              } catch (err: any) {
                setTeamError(err?.message || 'Failed to invite team member.');
              } finally {
                setInviteSubmitting(false);
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                Name (اختیاری)
              </label>
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g. Ali Manager"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] focus:outline-none focus:border-[#C2410C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="manager@example.com"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] font-mono focus:outline-none focus:border-[#C2410C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                Password (min 6 chars)
              </label>
              <div className="relative">
                <input
                  type={inviteShowPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[42px] px-3.5 pr-10 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs text-[#231109] focus:outline-none focus:border-[#C2410C]"
                />
                <button
                  type="button"
                  onClick={() => setInviteShowPass((p) => !p)}
                  aria-label={inviteShowPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-[#5C3D2E] hover:text-[#231109] flex items-center justify-center cursor-pointer"
                >
                  {inviteShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C3D2E] mb-1.5">
                Access Role (اختیارات منتخب کریں)
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setInviteRole('manager')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    inviteRole === 'manager'
                      ? 'bg-[#2A1208] border-[#2A1208] text-white'
                      : 'bg-[#FFF9F5] border-[#F0D6C4] text-[#5C3D2E] hover:border-[#C2410C]/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Shield className={`w-4 h-4 ${inviteRole === 'manager' ? 'text-orange-300' : 'text-[#C2410C]'}`} />
                    <span>Manager (مینیجر)</span>
                  </div>
                  <p className={`text-[11px] mt-1 ${inviteRole === 'manager' ? 'text-orange-100/80' : 'text-[#5C3D2E]'}`}>
                    Orders, Products & Site CMS
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setInviteRole('viewer')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    inviteRole === 'viewer'
                      ? 'bg-[#2A1208] border-[#2A1208] text-white'
                      : 'bg-[#FFF9F5] border-[#F0D6C4] text-[#5C3D2E] hover:border-[#C2410C]/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Eye className={`w-4 h-4 ${inviteRole === 'viewer' ? 'text-orange-300' : 'text-amber-600'}`} />
                    <span>Viewer (ویور)</span>
                  </div>
                  <p className={`text-[11px] mt-1 ${inviteRole === 'viewer' ? 'text-orange-100/80' : 'text-[#5C3D2E]'}`}>
                    Read-Only Orders & Sales
                  </p>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={inviteSubmitting}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {inviteSubmitting
                  ? 'شامل کیا جا رہا ہے...'
                  : 'Create Member Account'}
              </span>
            </button>
          </form>
        </div>

        {/* Right: Active Team & Owner Credentials */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F5E2D4]">
              <div>
                <h3 className="font-display text-base font-bold text-[#231109] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#C2410C]" />
                  <span>ٹیم اور رسائی (Active Accounts · <span className="font-mono tabular-nums">{teamMembers.length + 1}</span>)</span>
                </h3>
                <p className="text-xs text-[#5C3D2E] mt-0.5">
                  تمام اکاؤنٹس صرف ای میل اور پاسورڈ کے ذریعے لاگ ان ہوں گے
                </p>
              </div>
            </div>

            {/* Owner Row */}
            <div className="p-3.5 rounded-xl bg-[#2A1208] text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#EA580C]/20 border border-orange-400/40 text-orange-300 flex items-center justify-center">
                  <Crown className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {teamOwnerInfo?.name || 'Store Owner'} ·{' '}
                    <span className="font-mono text-orange-300">{teamOwnerInfo?.email || adminEmail}</span>
                  </p>
                  <p className="text-[11px] text-orange-100/80">Master Owner · Full Admin Control</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-orange-300 font-mono text-[10px] font-bold uppercase">
                OWNER
              </span>
            </div>

            {teamLoading ? (
              <p className="text-xs text-[#5C3D2E] py-6 text-center">Loading team members...</p>
            ) : teamMembers.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FFF9F5] border border-dashed border-[#E6C4AE] text-center text-xs text-[#5C3D2E]">
                ابھی تک کسی مینیجر یا ویور کو انوائٹ نہیں کیا گیا۔ بائیں طرف فارم سے نیا ممبر شامل کریں۔
              </div>
            ) : (
              <div className="space-y-3">
                {teamMembers.map((member) => (
                  <div
                    key={member.id}
                    className="p-3.5 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#231109]">
                          {member.name} ·{' '}
                          <span className="font-mono text-[#C2410C]">{member.email}</span>
                        </p>
                        <p className="text-[11px] font-mono text-[#5C3D2E] tabular-nums mt-0.5">
                          Added {new Date(member.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={member.role}
                          onChange={async (e) => {
                            const nextRole = e.target.value as 'manager' | 'viewer';
                            try {
                              if (adminToken === 'firebase-static') {
                                await updateAdminMemberRoleInFirestore(member.id, nextRole);
                                setTeamMembers((prev) =>
                                  prev.map((m) => (m.id === member.id ? { ...m, role: nextRole } : m))
                                );
                              } else {
                                const res = await updateTeamMember(adminToken, member.id, { role: nextRole });
                                setTeamMembers((prev) =>
                                  prev.map((m) => (m.id === member.id ? res.member : m))
                                );
                              }
                              showToast(`${member.email} کا رول "${nextRole}" کر دیا گیا`);
                            } catch (err: any) {
                              setTeamError(err?.message || 'Failed to update role.');
                            }
                          }}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#F0D6C4] bg-white text-xs font-semibold text-[#231109] cursor-pointer"
                        >
                          <option value="manager">Manager</option>
                          <option value="viewer">Viewer</option>
                        </select>

                        {adminToken === 'firebase-static' ? (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await sendAdminPasswordResetEmail(member.email);
                                showToast(`${member.email} کو پاسورڈ ری سیٹ لنک ای میل کر دیا گیا`);
                              } catch (err: any) {
                                setTeamError(err?.message || 'Could not send reset email.');
                              }
                            }}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#F0D6C4] text-[#5C3D2E] hover:bg-[#FFF1E6] text-xs font-semibold cursor-pointer"
                          >
                            Send Reset Email
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemberId(editingMemberId === member.id ? null : member.id);
                              setEditingMemberPassword('');
                            }}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#F0D6C4] text-[#5C3D2E] hover:bg-[#FFF1E6] text-xs font-semibold cursor-pointer"
                          >
                            Reset Password
                          </button>
                        )}

                        {confirmRemoveId === member.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  if (adminToken === 'firebase-static') {
                                    await deleteAdminMemberInFirestore(member.id);
                                  } else {
                                    await deleteTeamMember(adminToken, member.id);
                                  }
                                  setTeamMembers((prev) => prev.filter((m) => m.id !== member.id));
                                  setConfirmRemoveId(null);
                                  showToast(`${member.email} کی رسائی ختم کر دی گئی`);
                                } catch (err: any) {
                                  setTeamError(err?.message || 'Failed to remove member.');
                                }
                              }}
                              className="min-h-[36px] px-2.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              className="min-h-[36px] px-2 rounded-lg border border-[#F0D6C4] bg-white text-[#5C3D2E] text-xs cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(member.id)}
                            aria-label={`Remove team member ${member.email}`}
                            className="w-9 h-9 rounded-lg border border-[#F0D6C4] hover:border-rose-200 hover:bg-rose-50 text-[#5C3D2E] hover:text-rose-700 flex items-center justify-center cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {editingMemberId === member.id && adminToken !== 'firebase-static' && (
                      <div className="flex items-center gap-2 pt-2 border-t border-[#F0D6C4]">
                        <input
                          type="password"
                          value={editingMemberPassword}
                          onChange={(e) => setEditingMemberPassword(e.target.value)}
                          placeholder="New password (min 6 chars)..."
                          className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (editingMemberPassword.length < 6) {
                              setTeamError('نیا پاسورڈ کم از کم 6 حروف کا ہونا چاہیے۔');
                              return;
                            }
                            try {
                              await updateTeamMember(adminToken, member.id, {
                                password: editingMemberPassword,
                              });
                              setEditingMemberId(null);
                              setEditingMemberPassword('');
                              showToast(`${member.email} کا پاسورڈ اپڈیٹ ہو گیا`);
                            } catch (err: any) {
                              setTeamError(err?.message || 'Failed to update password.');
                            }
                          }}
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#2A1208] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {adminToken === 'firebase-static' ? (
            <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#231109] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#C2410C]" />
                <span>Master Owner Security (Firebase Cloud Auth)</span>
              </h3>
              <p className="text-xs text-[#5C3D2E] leading-relaxed">
                آپ کا ایڈمن پینل Firebase Cloud Auth پر محفوظ ہے۔ اپنا پاسورڈ تبدیل کرنے کے لیے نیچے بٹن پر کلک کریں، آپ کو{' '}
                <strong className="font-mono text-[#C2410C]">{adminEmail}</strong> پر پاسورڈ ری سیٹ لنک مل جائے گا۔
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendAdminPasswordResetEmail(adminEmail);
                    showToast(`${adminEmail} پر پاسورڈ ری سیٹ لنک بھیج دیا گیا!`);
                  } catch (err: any) {
                    setTeamError(err?.message || 'Could not send password reset email.');
                  }
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2A1208] hover:bg-[#9A3412] text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Mail className="w-4 h-4 text-orange-300" />
                <span>Send Password Reset Email</span>
              </button>
            </div>
          ) : (
            !teamOwnerInfo?.envLocked && (
              <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
                <h3 className="font-display text-sm font-bold text-[#231109] flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#C2410C]" />
                  <span>Master Owner Credentials (ای میل اور پاسورڈ تبدیلی)</span>
                </h3>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setTeamError('');
                    setOwnerUpdateLoading(true);
                    try {
                      const res = await updateOwnerCredentials(adminToken, {
                        currentPassword: ownerCurrentPass,
                        newEmail: ownerNewEmail.trim().toLowerCase(),
                        newPassword: ownerNewPass || undefined,
                      });
                      setOwnerCurrentPass('');
                      setOwnerNewPass('');
                      if (onUpdateOwnerSession) {
                        onUpdateOwnerSession(res.token, res.user);
                      }
                      showToast('ماسٹر ایڈمن ای میل اور پاسورڈ اپڈیٹ ہو گئے!');
                    } catch (err: any) {
                      setTeamError(err?.message || 'Could not update credentials.');
                    } finally {
                      setOwnerUpdateLoading(false);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <input
                    type="email"
                    required
                    value={ownerNewEmail}
                    onChange={(e) => setOwnerNewEmail(e.target.value)}
                    placeholder="Owner Email"
                    className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-mono"
                  />
                  <input
                    type="password"
                    required
                    value={ownerCurrentPass}
                    onChange={(e) => setOwnerCurrentPass(e.target.value)}
                    placeholder="Current Password *"
                    className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                  />
                  <input
                    type="password"
                    minLength={6}
                    value={ownerNewPass}
                    onChange={(e) => setOwnerNewPass(e.target.value)}
                    placeholder="New Password (optional)"
                    className="min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                  />
                  <button
                    type="submit"
                    disabled={ownerUpdateLoading}
                    className="sm:col-span-3 min-h-[42px] rounded-xl bg-[#2A1208] hover:bg-[#9A3412] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
                  >
                    {ownerUpdateLoading ? 'Updating...' : 'Update Master Admin Credentials'}
                  </button>
                </form>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
