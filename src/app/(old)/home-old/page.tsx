import { Loader } from "@/legacy/home-old/components/loader/Loader";
import { Hero } from "@/legacy/home-old/components/hero/Hero";
import { Anatomy } from "@/legacy/home-old/components/anatomy/Anatomy";
import { Beam } from "@/legacy/home-old/components/beam/Beam";
import { Finder } from "@/legacy/home-old/components/finder/Finder";
import { Track } from "@/legacy/home-old/components/track/Track";
import { Villa } from "@/legacy/home-old/components/villa/Villa";
import { Roadmap } from "@/legacy/home-old/components/sections/Roadmap";
import { Footer } from "@/legacy/home-old/components/layout/Footer";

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
