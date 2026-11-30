# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Borja, its author, is the main user. He uses it **mostly on his phone**, during a trip or right after one, to log the places he visits along with visits and photos. He also reviews and edits past trips. He will show it to other people (family, friends, portfolio), and close friends and family may use it in the future (still undecided: there is no authentication yet).

## Product Purpose

A personal map-based "travel diary". It records places visited over time (including past trips where only the year or the month is remembered) and documents each visit with a date, rating, notes and photos. Success means opening the app and seeing your own travel history on the map, and being able to log a new place and its visit in a few taps from your phone.

## Positioning

It is not a travel social network or a trip planner: it is a private, self-hosted diary (on Borja's NUC) where the **map is the index of your memories**. It accepts imprecise dates (only the month or the year) as a normal case, not an exception.

## Operating Context

- The **map is the main surface** and covers the whole screen (OpenLayers + OpenStreetMap). Pins have their own states: favorite, wishlist, selected, and a provisional pin while creating a place.
- A side panel (on mobile, it will need to work over the map) shows the place card, its visits and the photo gallery of each visit, or the place/visit forms.
- Place search with Photon at the top-left; clicking the map opens the create form, with the city and country filled in automatically.
- Use on the street and on the move: one hand, varied light, touch targets.

## Capabilities and Constraints

- Create, edit and delete places (name, city, country code, favorite, wishlist, notes) and visits (date with DAY/MONTH/YEAR precision, rating 1-5, notes).
- Photos per visit: JPEG/PNG upload (up to 25 MB), thumbnails, cover. Still pending in the UI: full-screen viewer, choosing the cover, deleting photos.
- Upcoming features: year filter, and a "wrapped"-style yearly summary.
- Spanish UI. Stack: React 19 + TypeScript + CSS Modules (no UI library), OpenLayers.
- It will be installable as a PWA in the future.

## Brand Commitments

No name, logo or visual identity has been decided. The current orange accent (`#e4572e`) is a functional placeholder, not a commitment.

## Evidence on Hand

Real data: Borja's places, visits and photos in his database. There are no testimonials, metrics or assets; none must be made up.

## Product Principles

- The map leads: the UI accompanies the map, it never hides it more than necessary.
- Mobile first: everything must be comfortable with a thumb, standing up, while travelling.
- Personal and calm, not corporate: a diary, not an admin panel.
- Restraint: no decoration that distracts from the memories (places and photos).
- It must not look like a template: precise, specific details for its own sake.
