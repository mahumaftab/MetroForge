# Mariam — Easy Frontend (Help & Info / UI Polish)

Simple front-end only — **no backend and no 3D maths**. This part makes the app
easier to understand and nicer to use. Build it **from scratch in this folder**.
The pieces will be merged into the main app (`../Rafay`) later.

## What to build

- A **Help / About** pop-up explaining what MetroForge is and what each tool does
- A short **"how to use" card** shown the first time the app opens
- A **light / dark theme toggle** button
- A **controls list** (orbit · pan · zoom)
- **Credits + map-data attribution** (© OpenStreetMap)

## Recommended stack

**React + CSS** — the same as the main app (React + TypeScript + Vite). You can
prototype each piece in a small Vite app here, then move the components into the
main app.

## How to do it — step by step

1. **Scaffold a small app** (optional, for practice):
   `npm create vite@latest . -- --template react-ts`, then `npm install`.
2. **Help modal:** a button that opens an overlay with text. Use `useState` for
   open/close and an overlay `<div>` with a close button.
3. **"How to use" card:** show it on first load, then save a flag in
   `localStorage` so it only appears once.
4. **Theme toggle:** keep light + dark colours as CSS variables; the button
   switches a `data-theme` attribute (or a class) on `<html>`.
5. **Controls list:** a simple static list of mouse/keyboard controls.
6. **Credits / attribution:** a small footer line with the OpenStreetMap credit.

## Suggested structure

```
Mariam/
  src/
    HelpModal.tsx       # the Help / About pop-up
    HowToCard.tsx       # first-time "how to use" card
    ThemeToggle.tsx     # light / dark switch
    ControlsList.tsx    # orbit / pan / zoom list
    Credits.tsx         # attribution footer
  README.md
```

## How it connects to the app

Each piece becomes a small component dropped into the main app's UI — for
example a **Help** button in the toolbar, a **theme** switch in the header, and a
credits line in the footer.

## Tips

- Keep it simple and match the app's existing dark theme colours.
- Every piece of text should be clear, short and in plain English.
