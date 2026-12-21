/**
 * Real stock media used by the mock platforms (Pexels License — free to use,
 * no attribution required; credited here anyway: https://www.pexels.com/license/).
 *
 * `generate-media.mjs` downloads these once into a local cache and processes
 * them into the committed assets under `apps/mock-video/public` and
 * `apps/mock-property-portal/public/listings`.
 */

/** Real apartment / house photos, grouped by what they show. */
export const PHOTO_IDS = {
  living: [
    1571453, 1571458, 1571460, 1571463, 5998040, 6238679, 7031206, 7060819, 7147291, 11884118, 19277901, 28389059,
    31837904, 37252547, 5997967, 6316055, 6489121, 8089086, 8089189,
  ],
  bedroom: [
    5998039, 6316052, 6316053, 6316057, 6489082, 6527036, 6758514, 6920444, 7018390, 7031218, 7060825, 7060826, 7167067,
    7167070, 7214167, 7214174, 7545787, 7545788, 34961506,
  ],
  kitchen: [
    6207945, 6312077, 6312078, 6316059, 6489109, 7214336, 7214338, 8089192, 8146326, 37108938, 37108939, 7031209,
    7005460,
  ],
  exterior: [28354506, 32203722, 34360410, 34604972, 34643922, 36355688],
};

/**
 * Real apartment-tour footage per video slug. `startSec` skips slow intros;
 * clips shorter than 8s are looped to fill the tour.
 */
export const VIDEO_CLIPS = {
  "midrand-2-bed": { pexelsId: 35308496, startSec: 0 },
  "rosebank-1-bed": { pexelsId: 34208847, startSec: 0 },
  "umhlanga-2-bed": { pexelsId: 34991492, startSec: 0 },
  "claremont-2-bed": { pexelsId: 37674129, startSec: 0 },
  "observatory-studio": { pexelsId: 40807351, startSec: 0 },
  "hatfield-1-bed": { pexelsId: 40664821, startSec: 1 },
  "durban-north-2-bed": { pexelsId: 40664796, startSec: 1 },
  "sandton-2-bed-luxury": { pexelsId: 7578552, startSec: 2 },
  "centurion-3-bed-townhouse": { pexelsId: 39969516, startSec: 0 },
  "cape-town-cbd-1-bed": { pexelsId: 15783116, startSec: 2 },
  "summerstrand-2-bed": { pexelsId: 12298114, startSec: 1 },
  "morningside-1-bed": { pexelsId: 39121978, startSec: 3 },
  "parkhurst-2-bed": { pexelsId: 3555398, startSec: 4 },
  "sea-point-studio": { pexelsId: 29459385, startSec: 2 },
};

export function photoUrl(id) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1600`;
}

export function photoPageUrl(id) {
  return `https://www.pexels.com/photo/${id}/`;
}

export function videoDownloadUrl(id) {
  return `https://www.pexels.com/download/video/${id}/`;
}

export function videoPageUrl(id) {
  return `https://www.pexels.com/video/${id}/`;
}
