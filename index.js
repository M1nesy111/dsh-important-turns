/**
 * Host half of dsh-turn-stars.
 *
 * The turn marks are a browser-side feature: the rail decoration, the reply
 * star, the review panel and the settings section are all Client
 * registrations. This module stays empty so the Loader row has a module to
 * activate.
 */

/** Plugin name, as the Loader reports it. */
export const name = 'turn-stars'

/** No Host-side behavior. */
export function apply() {}