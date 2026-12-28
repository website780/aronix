"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/**
 * A link that works from every page. To a section of the page you are on it is
 * a plain anchor, so the smooth scroll glides there; to another page it is a
 * Next.js link. `/page?light=…#section` opens one kind of light in the range.
 */
export function SiteLink({ href, ...rest }: Props) {
  const path = usePathname();
  const [address, hash] = href.split("#");
  const page = address.split("?")[0] || "/";
  if (hash && page === path) return <a href={`#${hash}`} {...rest} />;
  return <Link href={href} aria-current={!hash && page === path ? "page" : undefined} {...rest} />;
}
