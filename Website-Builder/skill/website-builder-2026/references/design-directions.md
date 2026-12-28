# Design Directions & Industry Mapping (Anti-AI-Slop)

## 🎨 §12. DESIGN GUIDELINES — ANTI-AI-SLOP (v2.0)

### CRITICAL RULES

❌ **NEVER USE:**
- Inter, Roboto, Arial, system-font stacks as the design voice (fine for UI/body only when the brief calls for neutrality)
- Purple gradients on white backgrounds
- Stock Tailwind colors (#3B82F6, #8B5CF6, #EC4899) as brand colors
- Centered-everything layouts; uniform border-radius on every element
- Predictable card grids with no point of view
- **The 2026 AI-default looks** (they scream "generated" regardless of subject):
  1. Warm cream background (~#F4F1EA) + high-contrast serif + terracotta accent
  2. Near-black background + one acid-green or vermilion accent
  3. Broadsheet layout: hairline rules, zero radius, dense newspaper columns

✅ **ALWAYS USE:**
- **Characterful fonts**: DM Serif Display, Playfair Display, Fraunces, Space Grotesk, Space Mono, JetBrains Mono, Crimson Pro, Libre Baskerville, Syne, Clash Display, Bricolage Grotesque…
- **A palette derived from the subject's world** — the industry's materials, instruments and vernacular, not a generic "pretty" scheme
- **One signature element** — the single memorable thing (a hero device, an interaction, a typographic move). Spend your boldness there; keep everything around it disciplined.
- **Asymmetric layouts**: diagonal flows, overlapping elements, intentional density OR generous whitespace (never the timid middle)
- **Structure that encodes meaning**: numbered markers only for real sequences; eyebrows/dividers only when they say something true about the content
- **One orchestrated motion moment** (page-load sequence or scroll reveal) over scattered micro-effects

### 12.1 The 12 tells of an unedited generated site (source: scanaislop.com, "AI Slop Website Examples: 12 Tells", 2026-10-14)
One tell proves little; several together mean nobody edited the output. `scripts/check_site.py` reports the detectable ones as **C15-\*** (WARN) and **C15-unedited** when ≥ 4 distinct tells appear.

| # | Tell | Detected | Fix |
|---|---|---|---|
| 1 | Hero that could sell anything ("Unlock the power of seamless…", "Elevate your…"; PL: "kompleksowe rozwiązania szyte na miarę", "na wyższy poziom") | `C15-generic-copy` | Say what it does and for whom, with one concrete outcome |
| 2 | Filler openers/closers ("In today's fast-paced digital landscape", "Whether you're a… or a…", "In conclusion"; PL: "W dzisiejszym dynamicznym świecie") | `C15-generic-copy` | Delete the first sentence of each section; restate nothing at the end |
| 3 | Shipped placeholders (lorem, `[Your Headline]`, "Your Company Name", `[Nazwa firmy]`, `example.com`) | `C01-placeholder` (FAIL) | Real copy or a marked open item |
| 4 | Stock purple→blue gradient (`from-purple-600 to-blue-500`, #667eea→#764ba2) | `C15-default-gradient` | A colour derived from the subject's world (above) |
| 5 | Emoji feature cards (🚀 Lightning Fast · 🔒 Secure) | `C15-emoji-cards` (≥ 2 emoji headings) | Show the feature: screenshot, command, number with source |
| 6 | Every surface is the same glass/shadow card | `C15-same-card` (≥ 6) | Decide what matters most; only that is prominent |
| 7 | Generated imagery that falls apart up close | manual | Check at full size; real photos or honest illustration |
| 8 | Testimonials from nobody ("Sarah J., CEO at TechCorp") | `C15-anonymous-testimonial` | Real, findable people — or no testimonials (rule 12) |
| 9 | Numbers without a source ("10x faster", "10,000+ teams", "99.9%") | `C15-unsourced-stat` | One real number with its method, or no stats section |
| 10 | Links/buttons to nowhere (`href="#"`, `javascript:void(0)`, button without handler) | `C15-dead-link`; buttons → `smoke_test.mjs` | Real URL, or remove; legal pages must exist |
| 11 | Form that pretends to submit (`console.log` + "Thanks!") | `C15-fake-submit`, `C02-inert-form` | Hostilo endpoint (`hostilo-deployment.md` §5) or no form |
| 12 | Div soup, no alt, dead code (clickable `<div>`, `<img>` w/o `alt`, empty `catch {}` around a save/fetch — storage guards are fine —, stale `© 2024`) | `C15-clickable-div`, `C15-img-no-alt`, `C15-empty-catch`, `C15-stale-year` | `<button>`/`<a>`, real `alt` (or `alt=""` if decorative), handle errors visibly, current year |

**Plain facts are not slop:** prices, opening hours, years in business, the number of rooms — state them; the scanner does not flag them. A WARN is a question to answer, not an order: keep a flagged phrase only when it is true and specific in context.

### AESTHETIC DIRECTIONS (choose exactly 1 per project)

1. **Brutalist/Raw** — stark type, exposed grid, high contrast B/W
2. **Neo-Brutalism** — thick borders, hard shadows, bright colors, playful
3. **Glassmorphism** — blur, transparency, depth, frosted layers
4. **Neumorphism** — soft shadows, subtle depth, monochromatic
5. **Swiss/Modernist** — grid precision, grotesque type, extreme whitespace
6. **Editorial/Magazine** — huge typography, photo-forward, dynamic columns
7. **Retro-Futuristic** — synthwave hues, geometry, neon accents
8. **Organic/Natural** — earthy tones, flowing shapes, texture
9. **Minimal Luxury** — refined, serif-led, premium restraint
10. **Maximalist** — layered, colorful, experimental, decorative

### 🗺️ INDUSTRY → AESTHETIC MAPPING (v2.2 — a SUGGESTION, not a mandate)

When the user picks *"match to industry"* (or gives no style preference), use this map as a starting point and justify the choice in one sentence. The user's brief, brand and content always win over the map. Vary palette temperature, radius scale and layout asymmetry so two sites from the same industry still differ; two industries sharing a direction is acceptable when the brief supports it.

| Industry / niche | Primary direction | Alternative | Typography flavor |
|---|---|---|---|
| Finance / fintech / insurance | Swiss/Modernist | Editorial | Neo-grotesque + tabular numerals |
| Law firm / notary | Editorial + Minimal Luxury | Swiss | High-contrast serif |
| Hosting / dev tools / infra SaaS | Neo-Brutalism | Brutalist/Raw + dark | Grotesque + mono accents |
| AI startup | Retro-Futuristic | Glassmorphism (dark) | Wide grotesque + mono |
| Creative agency / studio | Maximalist | Minimal Luxury | Statement display face |
| Fashion e-commerce | Editorial/Magazine | Minimal Luxury | Didone serif |
| Food / restaurant / café | Organic/Natural | Editorial | Warm serif + script accent |
| Health / wellness / medical | Organic + Minimal | Glassmorphism (light) | Humanist sans |
| Education / online courses | Swiss | Neo-Brutalism (playful) | Friendly geometric sans |
| Real estate / architecture | Minimal Luxury | Swiss | Elegant serif + light sans |
| Non-profit / NGO | Organic | Editorial | Humanist |
| Music / events / nightlife | Maximalist | Retro-Futuristic | Experimental display |
| B2B SaaS (general) | Swiss + one bold accent | Neo-Brutalism | Grotesque |
| Industrial / manufacturing | Brutalist/Raw | Swiss | Condensed grotesque |
| Beauty / cosmetics | Minimal Luxury | Organic | Refined serif |

**Document the decision** at the top of every generated file:

```html
<!-- DESIGN DIRECTION: Neo-Brutalism
     Palette: ink #101014 / signal #D7FF3E / paper #F2F0E9 / alert #FF4D2E
     Type: Space Grotesk (display) + JetBrains Mono (accents)
     Signature: draggable terminal-style deploy card in the hero -->
```

---

### ✍️ CONTENT & TYPE RULES (v2.2)
- **Max 2 font families per project** (a mono face counts as one of the two). Variable woff2, `font-display: swap`, latin-ext for Polish.
- Animation and dark mode are **optional**; add them only when the brief justifies them. `prefers-reduced-motion` is always respected.
- **Never invent** testimonials, client names/logos, certificates, awards, statistics, prices or business results. Use visible placeholders (`[Opinia klienta — do uzupełnienia]`) and list them as open items.
