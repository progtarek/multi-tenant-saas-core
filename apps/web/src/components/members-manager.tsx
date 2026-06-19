'use client';

import { useRouter } from '@sword/i18n';
import { Button, Input } from '@sword/ui';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState, useTransition } from 'react';
import {
  cancelInvitationAction,
  inviteMemberAction,
  removeMemberAction,
  updateMemberRoleAction,
} from '@/lib/org-admin-actions';

type Member = { id: string; role: string; name: string; email: string };
type Invitation = { id: string; email: string; role: string };
type Result = { ok?: boolean; error?: string };

function RoleSelect({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string;
  options: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <select
      className="border-input bg-background rounded-md border px-2 py-1 text-sm"
      value={options.includes(value) ? value : value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {!options.includes(value) ? <option value={value}>{value}</option> : null}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function MembersManager({
  members,
  invitations,
  roleOptions,
  canManageMembers,
  canInvite,
  canCancel,
}: {
  members: Member[];
  invitations: Invitation[];
  roleOptions: string[];
  canManageMembers: boolean;
  canInvite: boolean;
  canCancel: boolean;
}) {
  const t = useTranslations('members');
  const tc = useTranslations('common');
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');

  function run(fn: () => Promise<Result>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function onInvite(e: FormEvent) {
    e.preventDefault();
    const value = email;
    setEmail('');
    run(() => inviteMemberAction(value, inviteRole));
  }

  return (
    <div className="space-y-8">
      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      {canInvite ? (
        <form onSubmit={onInvite} className="flex flex-wrap items-end gap-2">
          <Input
            type="email"
            required
            placeholder={tc('email')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="max-w-xs"
          />
          <RoleSelect value={inviteRole} options={roleOptions} onChange={setInviteRole} disabled={pending} />
          <Button type="submit" disabled={pending}>
            {t('invite')}
          </Button>
        </form>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-muted-foreground text-sm font-medium">{t('membersHeading')}</h2>
        <ul className="divide-y rounded-md border text-sm">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div>
                <div className="font-medium">{m.name || m.email}</div>
                <div className="text-muted-foreground text-xs">{m.email}</div>
              </div>
              <div className="flex items-center gap-2">
                {canManageMembers ? (
                  <RoleSelect
                    value={m.role}
                    options={roleOptions}
                    disabled={pending}
                    onChange={(role) => run(() => updateMemberRoleAction(m.id, role))}
                  />
                ) : (
                  <span className="text-muted-foreground">{m.role}</span>
                )}
                {canManageMembers ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => removeMemberAction(m.id))}
                  >
                    {t('remove')}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {invitations.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-muted-foreground text-sm font-medium">{t('pendingHeading')}</h2>
          <ul className="divide-y rounded-md border text-sm">
            {invitations.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <span>
                  {i.email} · <span className="text-muted-foreground">{i.role}</span>
                </span>
                {canCancel ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => cancelInvitationAction(i.id))}
                  >
                    {t('cancel')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
