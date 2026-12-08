import type { NfcTagTechnology } from '../specs/NfcTagTechnology.nitro'

/**
 * Connects a technology handle, runs `operation`, and closes the handle afterwards.
 *
 * When `operation` fails, its error is rethrown, even if closing fails too: a tag that left the
 * field cannot be closed cleanly, and that second failure says nothing new.
 */
export async function withTechnology<Technology extends NfcTagTechnology, Result>(
  technology: Technology,
  operation: (technology: Technology) => Promise<Result>,
): Promise<Result> {
  await technology.connect()
  let result: Result
  try {
    result = await operation(technology)
  } catch (error) {
    await technology.close().catch(() => undefined)
    throw error
  }
  await technology.close()
  return result
}
