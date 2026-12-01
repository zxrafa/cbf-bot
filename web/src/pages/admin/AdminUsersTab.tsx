import React, { useState } from 'react';
import { Check, KeyRound, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useWfcl } from '../../context/WfclContext';
import { useI18n } from '../../i18n';
import type { AdminPermissions, AdminRole, PublicAdminAccount } from '../../types/wfcl';

const DEFAULT_CUSTOM_PERMISSIONS: AdminPermissions = {
  manageTheme: false,
  manageNews: true,
  manageClubs: true,
  managePlayers: true,
  manageStats: true,
  manageLinks: false,
  manageAdmins: false,
};

interface AdminFormState {
  id?: string;
  username: string;
  displayName: string;
  password: string;
  role: AdminRole;
  active: boolean;
  permissions: AdminPermissions;
}

export function AdminUsersTab() {
  const {
    admins,
    currentAdmin,
    hasPermission,
    createAdmin,
    updateAdmin,
    changeOwnPassword,
    deleteAdmin,
  } = useWfcl();
  const { t } = useI18n();

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdStatus, setPwdStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const emptyForm = (): AdminFormState => ({
    username: '',
    displayName: '',
    password: '',
    role: 'admin',
    active: true,
    permissions: { ...DEFAULT_CUSTOM_PERMISSIONS },
  });

  const [form, setForm] = useState<AdminFormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PublicAdminAccount | null>(null);

  const canManageAdmins = hasPermission('manageAdmins');

  const mapAdminError = (err: unknown): string => {
    const code = err instanceof Error ? err.message : '';
    switch (code) {
      case 'USERNAME_TOO_SHORT':
        return t.admin.admins.usernameTooShort;
      case 'USERNAME_EXISTS':
        return t.admin.admins.usernameExists;
      case 'PASSWORD_TOO_SHORT':
        return t.admin.admins.passwordTooShort;
      case 'INVALID_CURRENT_PASSWORD':
        return t.admin.admins.invalidCurrentPassword;
      case 'LAST_SUPER_ADMIN_PROTECTED':
        return t.admin.admins.lastSuperAdminProtected;
      default:
        return t.admin.invalidCredentials;
    }
  };

  const handleOwnPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);
    if (newPwd !== confirmPwd) {
      setPwdStatus({ type: 'error', text: t.admin.admins.passwordMismatch });
      return;
    }
    try {
      await changeOwnPassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdStatus({ type: 'success', text: t.admin.admins.passwordUpdated });
    } catch (err) {
      setPwdStatus({ type: 'error', text: mapAdminError(err) });
    }
  };

  const startCreate = () => {
    setForm(emptyForm());
    setFormError(null);
    setShowForm(true);
  };

  const startEdit = (account: PublicAdminAccount) => {
    setForm({
      id: account.id,
      username: account.username,
      displayName: account.displayName,
      password: '',
      role: account.role,
      active: account.active,
      permissions: { ...account.permissions },
    });
    setFormError(null);
    setShowForm(true);
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (form.id) {
        await updateAdmin(form.id, {
          displayName: form.displayName,
          role: form.role,
          active: form.active,
          permissions: form.permissions,
          newPassword: form.password.trim() || undefined,
        });
      } else {
        await createAdmin({
          username: form.username,
          displayName: form.displayName,
          password: form.password,
          role: form.role,
          permissions: form.permissions,
        });
      }
      setShowForm(false);
      setForm(emptyForm());
    } catch (err) {
      setFormError(mapAdminError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setFormError(null);
    try {
      await deleteAdmin(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setFormError(mapAdminError(err));
      setDeleteTarget(null);
    }
  };

  const permissionItems: Array<{ key: keyof AdminPermissions; label: string }> = [
    { key: 'manageTheme', label: t.admin.admins.permTheme },
    { key: 'manageNews', label: t.admin.admins.permNews },
    { key: 'manageClubs', label: t.admin.admins.permClubs },
    { key: 'managePlayers', label: t.admin.admins.permPlayers },
    { key: 'manageStats', label: t.admin.admins.permStats },
    { key: 'manageLinks', label: t.admin.admins.permLinks },
    { key: 'manageAdmins', label: t.admin.admins.permAdmins },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-[#F8FAFC]">
            {t.admin.admins.title}
          </h2>
          <p className="text-sm text-[#B4C0D4]">{t.admin.admins.subtitle}</p>
        </div>

        {canManageAdmins && (
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.admin.admins.newAdmin}</span>
          </button>
        )}
      </header>

      {/* Change Own Password Card */}
      <form onSubmit={handleOwnPasswordSubmit} className="wfcl-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {t.admin.admins.changeOwnPasswordTitle}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="own-current-pwd" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.admins.currentPassword}
            </label>
            <input
              id="own-current-pwd"
              type="password"
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="own-new-pwd" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.admins.newPassword}
            </label>
            <input
              id="own-new-pwd"
              type="password"
              required
              minLength={6}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="own-confirm-pwd" className="block text-xs font-medium text-[#B4C0D4]">
              {t.admin.admins.confirmPassword}
            </label>
            <input
              id="own-confirm-pwd"
              type="password"
              required
              minLength={6}
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/15 text-sm font-semibold text-[#F8FAFC] hover:border-[#FACC15]/60 transition-colors min-h-[44px]"
          >
            {t.admin.admins.updatePasswordBtn}
          </button>

          {pwdStatus && (
            <span
              role="status"
              className={`text-sm font-medium inline-flex items-center gap-1.5 ${
                pwdStatus.type === 'success' ? 'text-[#FACC15]' : 'text-rose-400'
              }`}
            >
              {pwdStatus.type === 'success' && <Check className="w-4 h-4" aria-hidden="true" />}
              {pwdStatus.text}
            </span>
          )}
        </div>
      </form>

      {formError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-sm text-rose-200 flex items-center gap-2.5"
        >
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* Create / Edit Admin Form */}
      {canManageAdmins && showForm && (
        <form onSubmit={handleAdminSubmit} className="wfcl-surface rounded-2xl p-6 space-y-5">
          <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
            {form.id ? t.admin.admins.editAdmin : t.admin.admins.newAdmin}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="adm-username" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.admins.fieldUsername} *
              </label>
              <input
                id="adm-username"
                type="text"
                required
                disabled={Boolean(form.id)}
                value={form.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] disabled:opacity-50 min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-display" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.admins.fieldDisplayName} *
              </label>
              <input
                id="adm-display"
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-password" className="block text-xs font-medium text-[#B4C0D4]">
                {form.id
                  ? t.admin.admins.fieldNewPasswordOptional
                  : `${t.admin.admins.fieldPassword} *`}
              </label>
              <input
                id="adm-password"
                type="password"
                required={!form.id}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adm-role" className="block text-xs font-medium text-[#B4C0D4]">
                {t.admin.admins.fieldRole}
              </label>
              <select
                id="adm-role"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as AdminRole }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] min-h-[44px]"
              >
                <option value="super_admin">{t.admin.admins.roleSuperAdmin}</option>
                <option value="admin">{t.admin.admins.roleAdmin}</option>
              </select>
            </div>
          </div>

          {form.id && (
            <label className="inline-flex items-center gap-2.5 text-sm text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                className="w-4 h-4 accent-[var(--wfcl-accent)]"
              />
              <span>{t.admin.admins.fieldActive}</span>
            </label>
          )}

          {form.role === 'admin' && (
            <div className="space-y-3 pt-2 border-t border-[#F8FAFC]/[0.08]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#7A89A3]">
                {t.admin.admins.permissionsTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {permissionItems.map((perm) => (
                  <label
                    key={perm.key}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-[#111B2E] border border-[#F8FAFC]/10 text-sm text-[#F8FAFC] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.permissions[perm.key]}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          permissions: { ...p.permissions, [perm.key]: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--wfcl-accent)]"
                    />
                    <span>{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 border-t border-[#F8FAFC]/[0.08]">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#F8FAFC] text-[#060A12] font-bold text-sm hover:bg-[#FEF08A] transition-colors min-h-[44px]"
            >
              {saving ? t.common.saving : t.common.save}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-sm font-semibold text-[#B4C0D4] hover:text-[#F8FAFC] min-h-[44px]"
            >
              {t.common.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Admin Accounts List */}
      {canManageAdmins && (
        <div className="wfcl-surface rounded-2xl divide-y divide-[#F8FAFC]/[0.08]">
          {admins.map((account) => (
            <div
              key={account.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#F8FAFC]">
                    {account.displayName}
                  </span>
                  <span className="font-mono-tabular text-xs text-[#7A89A3]">
                    @{account.username}
                  </span>
                  {currentAdmin?.id === account.id && (
                    <span className="text-xs font-semibold text-[#FACC15]">(Você)</span>
                  )}
                </div>
                <div className="text-xs text-[#7A89A3] flex flex-wrap items-center gap-2">
                  <span
                    className={
                      account.role === 'super_admin'
                        ? 'font-semibold text-[var(--wfcl-accent)]'
                        : 'text-[#B4C0D4]'
                    }
                  >
                    {account.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={account.active ? 'text-[#FACC15]' : 'text-rose-400'}>
                    {account.active ? t.common.active : t.common.inactive}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(account)}
                  aria-label={`${t.common.edit} ${account.username}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-[#F8FAFC] hover:border-[#FACC15]/50 min-h-[40px]"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.edit}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(account)}
                  aria-label={`${t.common.delete} ${account.username}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#111B2E] border border-[#F8FAFC]/10 text-xs font-semibold text-rose-400 hover:border-rose-400/50 min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.common.delete}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={t.admin.admins.confirmDeleteTitle}
        description={t.admin.admins.confirmDeleteDesc}
        confirmLabel={t.common.delete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
