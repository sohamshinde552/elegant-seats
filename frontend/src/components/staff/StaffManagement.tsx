import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listUsers, inviteStaff, updateUser, StaffMember, InviteStaffResponse } from '../../api/users';

export const StaffManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'waiter'>('waiter');
  const [lastInvite, setLastInvite] = useState<InviteStaffResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const { data: users = [], isLoading } = useQuery<StaffMember[]>({
    queryKey: ['staff_users'],
    queryFn: listUsers,
  });

  const showFeedback = (type: 'success' | 'error', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const inviteMutation = useMutation({
    mutationFn: inviteStaff,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['staff_users'] });
      setLastInvite(data);
      setInviteEmail('');
      setInviteName('');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to invite staff.');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateUser(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff_users'] });
      showFeedback('success', 'Staff status updated.');
    },
    onError: (err: any) => {
      showFeedback('error', err.message || 'Failed to update staff.');
    },
  });

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    inviteMutation.mutate({ email: inviteEmail.trim(), full_name: inviteName.trim(), role: inviteRole });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const managers = users.filter((u) => u.role === 'manager');
  const waiters = users.filter((u) => u.role === 'waiter');

  const roleBadge = (role: string) => {
    const styles: Record<string, string> = {
      owner: 'bg-gold-500/15 text-gold-400 border-gold-500/30',
      manager: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
      waiter: 'bg-olive-500/15 text-olive-400 border-olive-500/30',
    };
    return styles[role] || 'bg-stone-800 text-stone-300 border-stone-700';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-800 pb-5">
        <div>
          <h2 className="text-lg font-bold text-cream-100">Staff Management</h2>
          <p className="text-xs text-stone-400">
            Invite managers and waiters. Share their generated credentials securely.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/30 text-teal-400 font-semibold">
            {managers.length}/3 Managers
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-olive-500/10 border border-olive-500/30 text-olive-400 font-semibold">
            {waiters.length} Waiters
          </span>
          <button
            onClick={() => { setIsInviteOpen(true); setLastInvite(null); }}
            className="px-4 py-2 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-gold-600/20 min-h-[40px]"
          >
            Invite Staff
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`p-3 rounded-xl text-xs font-semibold ${
          feedback.type === 'success'
            ? 'bg-olive-600/20 border border-olive-500/40 text-stone-200'
            : 'bg-red-900/20 border border-red-800/40 text-red-200'
        }`}>
          {feedback.msg}
        </div>
      )}

      {/* Staff List */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-stone-500">Loading staff...</div>
      ) : users.length === 0 ? (
        <div className="py-12 text-center text-stone-500 text-sm">No staff members found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {users.map((u) => (
            <div
              key={u.id}
              className={`bg-stone-900/80 border rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                u.is_active ? 'border-stone-800' : 'border-red-950/40 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-cream-100 truncate">{u.full_name}</h4>
                  <p className="text-[11px] text-stone-400 truncate">{u.email}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${roleBadge(u.role)}`}>
                  {u.role}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-800/60">
                <span className={`text-[11px] font-medium ${u.is_active ? 'text-olive-400' : 'text-red-400'}`}>
                  {u.is_active ? 'Active' : 'Deactivated'}
                </span>
                {u.role !== 'owner' && (
                  <button
                    onClick={() => toggleMutation.mutate({ id: u.id, is_active: !u.is_active })}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-all min-h-[32px] ${
                      u.is_active
                        ? 'text-stone-400 border-stone-700 hover:text-red-300 hover:border-red-800/50'
                        : 'text-olive-400 border-olive-600/40 hover:bg-olive-600/10'
                    }`}
                  >
                    {u.is_active ? 'Deactivate' : 'Reactivate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Invite Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/80 backdrop-blur-sm">
          <div className="bg-stone-900 border border-stone-700 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <h3 className="text-base font-bold text-cream-100">
                {lastInvite ? 'Staff Invited Successfully' : 'Invite New Staff'}
              </h3>
              <button
                onClick={() => { setIsInviteOpen(false); setLastInvite(null); }}
                className="text-stone-400 hover:text-cream-100 text-sm p-1"
              >
                ✕
              </button>
            </div>

            {lastInvite ? (
              <div className="space-y-4">
                <p className="text-xs text-stone-300">
                  Share the credentials below with <strong className="text-cream-100">{lastInvite.full_name}</strong>.
                  The password is shown only once.
                </p>
                <div className="bg-charcoal-900 border border-stone-700 rounded-xl p-4 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-500 block mb-1">Email</span>
                    <span className="text-sm text-cream-100 font-medium">{lastInvite.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-500 block mb-1">Generated Password</span>
                    <div className="flex items-center gap-2">
                      <code className="text-sm text-gold-400 font-mono font-bold bg-gold-600/10 px-3 py-1.5 rounded-lg border border-gold-500/30 select-all">
                        {lastInvite.generated_password}
                      </code>
                      <button
                        onClick={() => handleCopy(lastInvite.generated_password)}
                        className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-300 rounded-lg text-xs font-semibold transition-all min-h-[36px]"
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-stone-500 block mb-1">Role</span>
                    <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-md border ${roleBadge(lastInvite.role)}`}>
                      {lastInvite.role}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-stone-500 leading-relaxed">
                  The staff member can log in at the Sign In page with the email and password above.
                  You can deactivate their account anytime from Staff Management.
                </p>
                <button
                  onClick={() => { setIsInviteOpen(false); setLastInvite(null); }}
                  className="w-full py-2.5 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs transition-all min-h-[44px]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pooja Sharma"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'manager' | 'waiter')}
                    className="w-full px-3.5 py-2.5 bg-charcoal-900 border border-stone-700 rounded-xl text-cream-100 text-sm focus:border-gold-500 focus:outline-none min-h-[44px]"
                  >
                    <option value="waiter">Waiter</option>
                    <option value="manager">Manager (max 3)</option>
                  </select>
                </div>
                <p className="text-[11px] text-stone-500">
                  A secure password will be auto-generated. You will see it once after inviting to share with the staff member.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsInviteOpen(false)}
                    className="w-1/2 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviteMutation.isPending}
                    className="w-1/2 py-2.5 bg-gold-600 hover:bg-gold-500 text-charcoal-950 font-bold rounded-xl text-xs transition-all min-h-[44px]"
                  >
                    {inviteMutation.isPending ? 'Inviting...' : 'Invite'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
