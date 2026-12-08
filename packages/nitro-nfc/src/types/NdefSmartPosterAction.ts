import type { NdefSmartPoster } from './NdefSmartPoster'

/**
 * The recommended action of an {@linkcode NdefSmartPoster}. Values match the action record
 * of the NFC Forum Smart Poster spec.
 */
export enum NdefSmartPosterAction {
  /** Open or run the content. */
  Execute = 0,
  /** Save the content for later. */
  Save = 1,
  /** Open the content for editing. */
  Edit = 2,
}
