// ─────────────────────────────────────────────────────────────
//  Praneel & Prisha — birthday invitation · EDITABLE PROJECT
//  Change any wording / timing here, then run:  node render.mjs
//  (see README.md).  Every line below is a live text layer.
// ─────────────────────────────────────────────────────────────
window.PROJECT = {
  fps: 30,
  duration: 35,

  // Music grid (123 BPM, first beat at 0.455 s). Scene cuts are snapped to it.
  bpm: 123,
  beatOffset: 0.455,
  // scene boundaries, in beats (beat n = beatOffset + n * 60/bpm)
  cuts: { reveal: 9, memories: 21, invite: 42, closing: 63 },

  text: {
    // 0–5 s  · magical opening
    open1: "A little flutter, a little vroom…",
    open2: "A double celebration is coming soon!",

    // 5–11 s · twins' reveal   (digits inside "turning" are highlighted in gold)
    names: "Praneel & Prisha",
    turning: "Are turning 6!",

    // 11–21 s · rhyme, shown on two successive screens
    poem1: ["Two little smiles, a colourful cheer,", "Double the mischief, another sweet year!"],
    poem2: ["With butterfly wings and wheels that race,", "Come share the joy in our happy place!"],

    // 21–31 s · invitation card   (leave a field as "" to hide it)
    invite: "You’re invited to our twins’ birthday celebration!",
    date: "Thursday, October 01, 2026",
    time: "7 PM",
    venue: "1504, Samanthi, DAE Township, Anupuram",
    rsvp: "RSVP: Archna and Pankaj Watsya",

    // 31–35 s · closing
    close1: "Double the joy, double the fun!",
    close2: "We can’t wait to celebrate with you!",
    signature: "With love, Mumma & Papa",
  },

  // photo / clip files (relative to this folder)
  media: {
    hero: "media/photo1.jpg", // central hero portrait
    memory1: "media/photo2.jpg",
    memory2: "media/photo3.jpg",
    clipA: { dir: "clips/a", frames: 90 }, // dance clip, 3 s @ 30 fps
    clipB: { dir: "clips/b", frames: 90 },
  },
};
