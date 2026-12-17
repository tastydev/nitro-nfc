import { withTechnology, type NfcTag, type Ndef } from 'nitro-nfc'

export interface LockConfirmation {
  /** iOS scans after confirmation. Android must keep the original discovery instance. */
  target: NfcTag | undefined
  expiresAt: number
}

function requireLockTarget(confirmation: LockConfirmation, tag: NfcTag, isCurrent: (tag: NfcTag) => boolean) {
  if (confirmation.target !== undefined && (confirmation.target !== tag || !isCurrent(tag))) {
    throw new Error('Tag changed. Confirm the lock again.')
  }
}

export async function lockConfirmedTag(
  confirmation: LockConfirmation,
  tag: NfcTag,
  isCurrent: (tag: NfcTag) => boolean,
  requireNdef: (tag: NfcTag) => Ndef,
) {
  requireLockTarget(confirmation, tag, isCurrent)
  const ndef = requireNdef(tag)
  if (!ndef.canMakeReadOnly) throw new Error('This tag cannot be made read-only.')
  const locked = await withTechnology(ndef, (handle) => {
    requireLockTarget(confirmation, tag, isCurrent)
    return handle.makeReadOnly()
  })
  if (!locked) throw new Error('The tag refused to lock.')
  return locked
}
