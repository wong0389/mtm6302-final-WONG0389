# Milestone 3 Progress Note — Lo-Fi Study App

**Developer:** Lianna Wong  
**Repository:** https://github.com/wong0389/mtm6302-final-WONG0389  
**Assigned application:** Lo-Fi Study App  
**Planning source:** `Milestone-2-Application-Plan-and-Architecture-WONG0389.pdf`

## Completed for this prototype

- Created the semantic single-page structure for the header, playlist selector, Pomodoro timer, session to-do list, docked music player, first-visit welcome dialog, and welcome-back notice.
- Added labelled inputs, real buttons, descriptive accessible names, live status regions, task empty-state markup, and inline error areas.
- Added responsive styling for the approved three-column desktop layout and the narrow-screen order: Timer, To-do, Playlists, then compact music player.
- Added visible keyboard focus, reduced-motion support, touch-friendly controls, and a dark hazel / warm muted accent palette.
- Added `app.js` with section-by-section JavaScript pseudocode covering state, DOM references, startup, Local Storage, rendering, F1–F5, event listeners, and API loading/error handling.

## Plan decisions and assumptions

- The page follows the page 5 Milestone 2 wireframe: playlists left, timer centre, to-do right, and player docked at the bottom on wide screens.
- The narrow layout follows the documented Timer then To-do then Playlists order.
- The timer Reset control remains separate from the header Reset All control.
- Playlist titles are the five names in the plan. Playlist embed IDs and thumbnail artwork are placeholders until the client supplies/approves the actual playlist URLs and assets.
- The YouTube IFrame Player API is the planned integration, but playback is not implemented in this Milestone 3 interface/pseudocode package.
- Optional +1 minute, completion chime, and ambient theme switch are not included in the core prototype.

## Remaining JavaScript tasks for the final submission (build order)

1. Implement the state object, safe Local Storage load/save, defaults, and startup rendering.
2. Implement playlist selection and YouTube IFrame API loading, playback, looping, volume, mute, and error states (after client-approved URLs are available).
3. Implement timer validation, Study/Break switching, countdown interval, pause, reset, and completion notices.
4. Implement task add, complete, remove, clear, counts, and persistence.
5. Implement Page Visibility API pause/title/return behaviour and the reminder preference.
6. Implement global reset and verify that timer Reset does not erase tasks or settings.
7. Run the complete acceptance tests in the Milestone 2 plan, fix issues, and verify the published Pages site.


## Client communication and decisions

A bit lacking in terms of client communication.

The plan records the outstanding questions: exact playlist URLs/platform confirmation and confirmation that the timer Reset and global Reset All controls remain separate. If no response has arrived, record the date/time checked and follow the instructor escalation rule in the plan.
