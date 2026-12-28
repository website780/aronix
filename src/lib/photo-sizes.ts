/**
 * What next/image is told about the photos that are cropped to their frame.
 * It picks a file by width, but a photo wider than its frame is drawn far
 * wider than the frame: sized by the frame alone, the photos came out soft on
 * phones and tablets. Each value is the width the photo is really drawn at,
 * held to about twice the screen's own pixels on phones.
 */

/** a photo about twice as wide as high that fills the screen */
export const FULL_SCREEN = "(orientation: portrait) and (min-width: 600px) 130vh, (orientation: portrait) 80vh, (max-aspect-ratio: 19/10) 194vh, 100vw";

/** the same kind of photo in the band at the foot of Landscape and Architecture */
export const BAND = "(max-height: 520px) 100vw, (max-width: 767px) 680px, (max-width: 1349px) 1350px, 100vw";

/** an upright photo in one half of the two-photo banner */
export const HALF = "(min-width: 1485px) 50vw, (min-width: 768px) 742px, 100vw";

/** a space on the Applications page: its wide photo, and the upright one beside it */
export const SPACE_WIDE = "(max-height: 520px) 600px, (min-width: 768px) 1175px, 125vw";
export const SPACE_UPRIGHT = "(max-height: 520px) 280px, 530px";

/** the kinds of light: a large frame, or cards that swipe on phones and tablets */
export const KIND = "(min-width: 1024px) 55vw, (max-height: 520px) 300px, (min-width: 640px) 540px, 400px";
