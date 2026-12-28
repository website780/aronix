/**
 * The About page. The words are Aronix's own: the story, vision, mission and
 * values from the brand book (ARONIX Brand Guideline Book, pp. 3-5), the
 * approved website copy (2026-12-28, p. 6), and the Indoor catalogue's opening
 * pages for the line under each value. No year, head count or number of
 * projects: none of the client's documents gives one.
 * \u2060 (word joiner) after a hyphen keeps the word from splitting at the line's end.
 */
export const ABOUT = {
  // not "about": that is the homepage section, which stays in the document, hidden
  id: "about-page",
  title: "About Aronix",
  line: "Defined by design. Refined by engineering.",

  story: {
    title: "Our story",
    lead: "Aronix began in Mumbai as a founder-\u2060led design house with one conviction: India could make architectural lighting equal to the world’s best.",
    body: [
      "Today we design, engineer, test and assemble architectural lighting in Mumbai. Our range includes indoor and outdoor fixtures, linear lighting and LED strips.",
      "Our work serves architects, interior designers, distributors and retailers across India.",
    ],
  },

  making: {
    title: "Designed, engineered, tested and assembled in Mumbai.",
    steps: [
      // approved copy, p. 6
      { id: "design", title: "Design", body: "Careful attention to light distribution, materiality and integration within architecture." },
      // Indoor p. 6
      { id: "engineer", title: "Engineer", body: "Precision optics, clean cut-\u2060offs and calibrated brightness." },
      // Indoor p. 14
      { id: "test", title: "Test", body: "For reliable drivers and consistent colour." },
      // brand book, p. 3
      { id: "assemble", title: "Assemble", body: "Light made closer to home and specified with confidence." },
    ],
  },

  values: {
    title: "Five words behind every fixture we make.",
    items: [
      { title: "Precision", body: "Precise beams and controlled cut-\u2060off." }, // Indoor p. 14
      { title: "Craft", body: "Quiet housings, flawless finishes." }, // Indoor p. 6
      { title: "Honesty", body: "High CRI is not a luxury. It is honesty." }, // Indoor p. 9
      { title: "Warmth", body: "Good lighting isn’t noticed. It’s felt." }, // Indoor p. 4
      { title: "Reliability", body: "Reliable drivers, consistent colour, durable finishes." }, // Indoor p. 14
    ],
  },

  direction: [
    { title: "Our vision", body: "To be recognised as India’s leading design-\u2060led architectural lighting brand, one that specifiers trust across the world." },
    {
      title: "Our mission",
      body: "To advance the craft of architectural lighting in India, engineering light that elevates every space, while building an organisation our people and partners are proud of.",
    },
  ],

  visit: { title: "Find us in Mumbai." },
} as const;
