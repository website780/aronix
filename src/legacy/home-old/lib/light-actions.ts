import { useLight } from "./light-store";
import { heroApi } from "./hero-runtime";

/**
 * One handler for every light switch on the page (hero, header, dock).
 * Before the room has ignited, "on" plays the ignition by scrolling to it —
 * so scroll and switch always tell the same story.
 */
export function flipLights() {
  const s = useLight.getState();
  const lit = s.power && s.ignited;
  if (lit) {
    s.setPower(false);
    return;
  }
  s.setPower(true);
  if (!s.ignited) heroApi.goLit?.();
}
