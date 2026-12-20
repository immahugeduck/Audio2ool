# Premium UI Design System (AI Build Rules)

Follow these rules on every UI task unless the project's own design file overrides them.

## 1. Principles
- Calm, confident and focused: one clear primary action per screen.
- Depth through layering (surfaces, blur, soft shadows), not clutter.
- Motion explains change; it never decorates for its own sake.
- Mobile first: design for 375px wide, then scale up.
- Every state is designed: loading, empty, error, success, disabled.

## 2. Color
Use semantic tokens (CSS variables / Tailwind theme), never raw hex values in components.

| Token | Dark (default) | Light | Use |
|---|---|---|---|
| `--bg` | #0B0D12 | #F7F8FA | App background |
| `--surface` | #12151C | #FFFFFF | Cards, panels |
| `--surface-2` | #1A1E27 | #F0F2F5 | Raised and hover |
| `--border` | rgba(255,255,255,0.08) | rgba(0,0,0,0.08) | Hairlines |
| `--text` | #E8EAF0 | #0F1115 | Primary text |
| `--text-muted` | #8A91A3 | #5B6272 | Secondary text |
| `--accent` | #6E8BFF | #4B67F0 | Primary actions, focus |
| `--success` | #3DD68C | #1FA968 | Positive |
| `--warning` | #F5B544 | #C98A12 | Caution |
| `--danger` | #FF5D6C | #E03445 | Destructive and errors |

- Use one accent color. Gradients only on hero or brand moments, subtle (2 stops, at most 20° of hue shift).
- Text contrast is at least WCAG AA (4.5:1 body, 3:1 large text).
- Support dark and light via `prefers-color-scheme`, plus a manual toggle if there is a settings page.

## 3. Typography
- UI font: **Inter** (or Geist / Manrope). Numbers and data: **JetBrains Mono** or Inter with `font-variant-numeric: tabular-nums`.
- Scale (px): 12, 14, 16 (body), 18, 20, 24, 32, 40, 56.
- Weights: 400 body, 500 labels, 600 headings. Avoid 700+ except display text.
- Line height: 1.5 body, 1.2 headings. Letter spacing: -0.02em on headings 24px+.
- At most two typefaces per project.

## 4. Spacing and layout
- 4px base grid. Allowed: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Content max width about 1200px; readable text 60–75 characters.
- Card padding 16 (mobile) / 24 (desktop). Gap between sections 32–64.
- Touch targets at least 44×44px.
- Respect safe areas (`env(safe-area-inset-*)`) on mobile.

## 5. Shape and depth
- Radius: 8 (inputs, small), 12 (buttons, cards), 20 (sheets, modals), full (pills, avatars).
- Shadows are soft and layered, e.g. `0 1px 2px rgba(0,0,0,.2), 0 8px 24px rgba(0,0,0,.25)`.
- Glass panels: `backdrop-filter: blur(16px)` on a semi-transparent surface with a 1px hairline border. Use sparingly (nav, drawers, overlays).

## 6. Motion
- Library: **Motion** (formerly Framer Motion) for React; CSS transitions for simple hovers.
- Durations: 120ms (hover/press), 200ms (small UI), 300ms (drawers, modals), 500ms max.
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out) for entering; ease-in for leaving.
- Prefer transform and opacity only; never animate layout-heavy properties in loops.
- Stagger lists by 30–50ms. Press feedback: scale 0.97.
- Always honor `prefers-reduced-motion`.

## 7. Components
- Base library: **shadcn/ui** + Radix primitives + Tailwind. Icons: **Lucide** (1.5px stroke, 16/20/24 sizes).
- Buttons: primary (accent fill), secondary (surface + border), ghost, destructive. One primary per view.
- Inputs: 40–44px tall, visible label, clear focus ring (`2px` accent at 40% opacity, offset 2px).
- Drawers and sheets for navigation and settings on mobile; dialogs only for confirmation.
- Loading: skeletons that match final layout, not spinners, for content.
- Empty states: icon, one-line explanation, one action.
- Toasts for background results; inline errors next to the field that caused them.

## 8. Data and charts
- Tabular numbers, explicit units (mi, ft, mph, Hz, dB).
- Charts: thin lines, muted gridlines (`--border`), accent for the main series, at most 5 series colors.
- Live data animates smoothly (interpolate), never jumps or flickers.

## 9. Accessibility
- Full keyboard navigation and visible focus.
- Semantic HTML first; ARIA only when needed.
- Never use color alone to convey meaning.
- Alt text on meaningful images; `aria-label` on icon-only buttons.

## 10. AI workflow rules
1. Read this file and the project's AGENTS.md / CLAUDE.md before UI work.
2. Use existing tokens and components before creating new ones.
3. No placeholder lorem ipsum or fake data in shipped UI.
4. After changes, run the app and take screenshots at 375px and 1280px (Playwright MCP if available). Fix spacing, alignment, overflow and contrast before finishing.
5. Check every state: loading, empty, error, long text, many items.
6. Run typecheck, lint, tests and build before calling it done.
7. Summarize what changed visually and show screenshots.

## Recommended AI tools
- Playwright MCP: browser screenshots and visual self-checks.
- shadcn MCP: install and browse components.
- 21st.dev Magic MCP: generate modern components.
- Figma Dev Mode MCP: read real design specs.
- Context7 MCP: current library docs.
