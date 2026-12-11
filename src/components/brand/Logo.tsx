import type { SVGProps } from "react";

/** The A-monogram, as two paths so it can be drawn line by line. */
export const MARK_PATHS = [
  { transform: "matrix(1,0,0,-1,83.7432,417.5775)", d: "M0 0V-231.439H16.637L128.642 0Z" },
  {
    transform: "matrix(1,0,0,-1,240.4683,417.5775)",
    d: "M0 0-112.004-231.439H30.005L-26.427-114.754-12.433-85.757 58.089-231.439H74.715V0Z",
  },
];

export function Mark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="83.7432 417.5775 231.44 231.44" fill="currentColor" aria-hidden {...props}>
      {MARK_PATHS.map((p) => (
        <path key={p.d} {...p} />
      ))}
    </svg>
  );
}

/** Horizontal lock-up from the brand file (Aronix LOGO.ai, artboard 1). */
export function Logo({ title = "Aronix", ...props }: SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg viewBox="82 416 921 235" fill="currentColor" role="img" aria-label={title} {...props}>
      {MARK_PATHS.map((p) => (
        <path key={p.d} {...p} />
      ))}
      <path
        transform="matrix(1,0,0,-1,387.7326,474.32789)"
        fillRule="evenodd"
        d="M0 0-51.548-116.431H-31.884L-19.886-88.518H36.97L48.979-116.431H68.664L17.285 0ZM8.547-21.914 29.941-72.093H-13.027Z"
      />
      <path
        transform="matrix(1,0,0,-1,492.6759,534.4437)"
        fillRule="evenodd"
        d="M0 0C18.039-.032 55.689-4.173 54.978 21.575 55.721 47.28 18.039 43.202 0 43.149ZM26.894-16.946H0V-56.315H-18.485V60.116H28.264C75.958 63.142 90.557 1.061 47.089-14.037L79.631-56.315H57.038Z"
      />
      <path
        transform="matrix(1,0,0,-1,0,1080)"
        fillRule="evenodd"
        d="M582.394 547.667C582.394 547.59 582.394 547.513 582.394 547.436 582.564 468.547 703.465 468.547 703.635 547.436 703.57 577.793 685.631 596.47 663.572 603.467 656.966 605.562 649.99 606.61 643.014 606.61 612.806 606.61 582.597 586.962 582.394 547.667M601.091 547.436C601.569 604.239 684.46 604.239 684.97 547.436 684.757 519.151 663.902 505.008 643.042 505.008 622.183 505.008 601.319 519.151 601.091 547.436"
      />
      <path transform="matrix(1,0,0,-1,0,1080)" d="M810.977 605.672V521.784L741.635 605.672H727.439V489.241H745.924V571.42L814.609 489.241H829.325V605.672Z" />
      <path transform="matrix(1,0,0,-1,0,1080)" d="M857.038 489.241H875.52706V605.677H857.038Z" />
      <path
        transform="matrix(1,0,0,-1,0,1080)"
        d="M977.269 605.641 946.616 561.642 915.953 605.641H893.529L934.268 546.926 892.499 489.241H913.904L946.754 533.07 979.478 489.241H1000.883L958.933 546.926 999.704 605.641Z"
      />
    </svg>
  );
}
