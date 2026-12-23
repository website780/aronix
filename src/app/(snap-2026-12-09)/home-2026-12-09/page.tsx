import { Loader } from "@/legacy/home-2026-12-09/components/loader/Loader";
import { Hero } from "@/legacy/home-2026-12-09/components/hero/Hero";
import { Anatomy } from "@/legacy/home-2026-12-09/components/anatomy/Anatomy";
import { Beam } from "@/legacy/home-2026-12-09/components/beam/Beam";
import { Finder } from "@/legacy/home-2026-12-09/components/finder/Finder";
import { Track } from "@/legacy/home-2026-12-09/components/track/Track";
import { Villa } from "@/legacy/home-2026-12-09/components/villa/Villa";
import { Roadmap } from "@/legacy/home-2026-12-09/components/sections/Roadmap";
import { Footer } from "@/legacy/home-2026-12-09/components/layout/Footer";

export default function HomeOld() {
  return (
    <>
      <Loader />
      <main className="relative z-10">
        <Hero />
        <Anatomy />
        <Beam />
        <Finder />
        <Track />
        <Villa />
        <Roadmap />
      </main>
      <Footer />
    </>
  );
}
