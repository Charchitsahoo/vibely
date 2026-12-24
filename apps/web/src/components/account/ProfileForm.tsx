import { type SubmitEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { toApiError } from '../../services/api';
import { updateProfile } from '../../services/auth';
import type { Account, EditableProfile } from '../../types/account';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Notice } from '../ui/Notice';
import { Spinner } from '../ui/Spinner';

const DISPLAY_NAME_MAX_LENGTH = 40;
const USERNAME_MAX_LENGTH = 20;
const BIO_MAX_LENGTH = 160;

type Result =
  { kind: 'saved' } | { kind: 'problem'; message: string; fields: Record<string, string> };

function getEditable(user: Account): EditableProfile {
  const { username, displayName, bio } = user;
  return { username, displayName, bio };
}

/** Only the values that differ from the saved account. */
function getChanges(draft: EditableProfile, user: Account): Partial<EditableProfile> {
  return Object.fromEntries(
    Object.entries(draft).filter(([key, value]) => value !== user[key as keyof EditableProfile]),
  );
}

export function ProfileForm({ user }: { user: Account }) {
  const { updateAccount } = useAuth();
  const [draft, setDraft] = useState(() => getEditable(user));
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const changes = getChanges(draft, user);
  const hasChanges = Object.keys(changes).length > 0;
  const errors = result?.kind === 'problem' ? result.fields : {};

  useEffect(() => {
    // Take people straight to the first value that needs another look.
    if (result?.kind === 'problem') {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [result]);

  function edit(change: Partial<EditableProfile>) {
    setDraft((current) => ({ ...current, ...change }));
    setResult(null);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!hasChanges || saving) return;

    setSaving(true);
    try {
      setDraft(getEditable(await updateAccount(updateProfile(changes))));
      setResult({ kind: 'saved' });
    } catch (error) {
      const { message, fields } = toApiError(error);
      setResult({ kind: 'problem', message, fields });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form ref={formRef} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <div className="grid gap-7">
        <Field
          label="Display name"
          hint="The name friends see next to your avatar."
          error={errors.displayName}
        >
          {(control) => (
            <input
              {...control}
              type="text"
              autoComplete="nickname"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              value={draft.displayName}
              onChange={(event) => edit({ displayName: event.target.value })}
            />
          )}
        </Field>

        <Field
          label="Username"
          hint="3 to 20 letters, numbers or underscores, starting with a letter."
          error={errors.username}
        >
          {(control) => (
            <div className="relative">
              <span className="absolute inset-y-0 left-4 grid place-items-center text-ink-mute">
                @
              </span>
              <input
                {...control}
                className={cn(control.className, 'pl-9 lowercase')}
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={USERNAME_MAX_LENGTH}
                value={draft.username}
                onChange={(event) => edit({ username: event.target.value })}
              />
            </div>
          )}
        </Field>

        <Field
          label="Bio"
          hint="A line or two about you."
          error={errors.bio}
          aside={`${draft.bio.length}/${BIO_MAX_LENGTH}`}
        >
          {(control) => (
            <textarea
              {...control}
              rows={3}
              maxLength={BIO_MAX_LENGTH}
              value={draft.bio}
              onChange={(event) => edit({ bio: event.target.value })}
            />
          )}
        </Field>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={!hasChanges || saving}>
          {saving && <Spinner />}
          {saving ? 'Saving' : 'Save changes'}
        </Button>
        {hasChanges && !saving && (
          <Button
            variant="ghost"
            size="lg"
            onClick={() => {
              setDraft(getEditable(user));
              setResult(null);
            }}
          >
            Undo changes
          </Button>
        )}
      </div>
      <div className="mt-5 max-w-lg">
        {result?.kind === 'saved' && <Notice tone="success">Your profile is saved.</Notice>}
        {result?.kind === 'problem' && <Notice tone="problem">{result.message}</Notice>}
      </div>
    </form>
  );
}
