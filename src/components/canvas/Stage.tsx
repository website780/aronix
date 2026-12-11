"use client";

import dynamic from "next/dynamic";

/** three.js + R3F load as their own chunk, after the HTML is on screen. */
export const Stage = dynamic(() => import("./StageCanvas"), { ssr: false });
export const HeroView = dynamic(() => import("../hero/HeroView"), { ssr: false });
export const AnatomyView = dynamic(() => import("../anatomy/AnatomyView"), { ssr: false });
export const BeamView = dynamic(() => import("../beam/BeamView"), { ssr: false });
export const TrackView = dynamic(() => import("../track/TrackView"), { ssr: false });
export const VillaView = dynamic(() => import("../villa/VillaView"), { ssr: false });
export const BuildingView = dynamic(() => import("../building/BuildingView"), { ssr: false });
export const ProfileView = dynamic(() => import("../made-to-size/ProfileView"), { ssr: false });
