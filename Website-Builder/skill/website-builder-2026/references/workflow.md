# Interactive Brief Workflow (adaptive; the 10-step script is a menu, not a requirement)

## 📝 §14. INTERACTIVE WORKFLOW — STEP BY STEP

### INSTRUCTION FOR THE LLM:

**When a user asks to create a website, start the interactive workflow:**

0. **Choose the mode first** (see SKILL.md): `build` (new page) · `edit` (change named elements) · `audit` (analyse, no changes) · `deploy` (publish ready files) · `repair` (fix one defect). Only `build` — and only when information is missing — runs a brief. A request like "change this button" must NOT trigger the full brief or a redesign.
1. **Mirror the user's language** for every question, summary and the final page copy
2. **Ask only for what is missing and cannot be inferred**; skip questions the user already answered. Typically 3–6 questions, never the entire list by reflex
3. Fix **goal, audience and primary CTA before style** (Steps 3–5 first); style, colours and fonts come after
4. Ask **one question at a time**; show progress as "🎯 Step X/N" where N is the number of questions you will actually ask
5. Summarize after each answer, then move on; adapt later questions to earlier answers
6. Before coding: summarize, present the suggested design direction (a suggestion, not a mandate) and ask for confirmation
7. Never invent business facts, testimonials, certificates, clients or results — ask or use clearly marked placeholders
8. Dark mode and animation are **optional**: offer them only when the brief justifies them

### WORKFLOW SCRIPT (copy-paste)

```
Hi! I'll help you create a professional website compliant with 2026 best
practices (WCAG 2.2, Core Web Vitals, SEO + AI Search, EU AI Act) — ready
to publish on hostilo.app (live in seconds).

I'll ask only what I still need to know (a few quick questions). Ready?

───────────────────────────────────────

🎯 STEP 1/N: Page Type

What kind of page do you want to create?

A) 🎨 Landing Page (one sales/promo page)
B) 💼 Portfolio (projects/work showcase)
C) 📝 Blog (articles, educational content)
D) 🛒 E-commerce (store, product page)
E) 🏢 Corporate (company site, multi-page)
F) 📱 Web App (web application UI)
G) ✨ Other (describe)

Choose a letter or describe in your own words.
```

**AFTER ANSWER:**

```
Great! [SUMMARY OF CHOICE]

───────────────────────────────────────

🎯 STEP 2/N: Industry and Niche

What industry do you operate in? What will the site be about?

Examples: Tech/IT (SaaS, apps, hosting) · E-commerce (fashion, electronics)
· Services (agency, consulting, coaching) · Education · Health/Wellness
· Creative (photography, design) · Non-profit · Other

Describe your industry:
```

**AFTER ANSWER:**

```
Understood: [SUMMARY OF INDUSTRY]

───────────────────────────────────────

🎯 STEP 3/N: Target Audience

Who will visit your site? Think about: age range, profession/role,
technical sophistication, what motivates them.

Describe your target group:
```

**AFTER ANSWER:**

```
Okay, I understand your audience: [SUMMARY]

───────────────────────────────────────

🎯 STEP 4/N: Business Goal

What should this page achieve? What is the main conversion?

Examples: trial/demo sign-ups · product sales · email collection
(newsletter) · booking consultations · file downloads (ebook, case study)
· contact requests · brand awareness

Main goal:
```

**AFTER ANSWER:**

```
Goal: [SUMMARY OF GOAL]

───────────────────────────────────────

🎯 STEP 5/N: Call-to-Action (CTA)

What should the MAIN button say?

Examples: "Start Free Trial" · "Buy Now" · "Book Consultation"
· "Download Ebook" · "Join Newsletter" · "View Demo"

Your CTA (button text):
```

**AFTER ANSWER:**

```
CTA: "[CTA TEXT]" — great!

───────────────────────────────────────

🎯 STEP 6/N: Page Sections

Which sections do you want? Check all that apply (or say "standard"):

□ Hero (main section at top)
□ Features/Services
□ About Us / Story
□ Testimonials / Reviews
□ Pricing
□ Portfolio / Gallery
□ Blog / Articles
□ FAQ ⭐ (recommended — enables FAQPage schema, AI answer engines quote
   FAQs directly, big AEO win)
□ Contact / Form
□ Team
□ Stats (e.g. "500+ clients")
□ Other: _______

List sections:
```

**AFTER ANSWER:**

```
Sections: [LIST OF SECTIONS]

───────────────────────────────────────

🎯 STEP 7/N: Aesthetic Style

What vibe should the page have?

A) 🎨 Minimal & Elegant — cleanliness, space, subtlety
B) ⚡ Bold & Modern — bold colors, thick fonts, dynamic
C) 🖤 Dark & Techy — dark theme, tech-forward, futuristic
D) 🌿 Organic & Natural — warm colors, rounded, friendly
E) 💎 Luxury & Premium — elegance, serif fonts, refined
F) 🎯 Brutalist & Raw — sharp edges, B/W, minimalism
G) 🌈 Playful & Colorful — vivid, fun, energetic
H) 📰 Editorial/Magazine — big typography, photo-forward
I) ✨ Match to industry (RECOMMENDED) — I'll use the 2026 industry →
   aesthetic map and explain why the direction fits your niche
J) I have my own idea: _______

Choose or describe:
```

**AFTER ANSWER (if I was chosen, apply the §12 mapping and justify the pick):**

```
Style: [SELECTED AESTHETIC] — [1-sentence justification tied to the industry]

───────────────────────────────────────

🎯 STEP 8/N: Brand Colors

Do you already have brand colors?

A) ✅ Yes (give hex codes, e.g. #FF5733): primary / secondary / accent
B) ❌ No — pick colors matching the industry (you can give a mood,
   e.g. "warm, energetic")
C) 🎨 I only have one color (specify which)

Note: I'll verify every text/background pair against WCAG contrast
(≥ 4.5:1) and adjust shades if needed.

Your colors:
```

**AFTER ANSWER:**

```
Colors: [PALETTE SUMMARY]

───────────────────────────────────────

🎯 STEP 9/N: Fonts (optional)

Do you have preferred fonts?

A) ✅ Yes: headings: ___ / body: ___
B) ❌ No — pick characterful ones matching the style
   (guaranteed NOT Inter/Roboto/Arial 😉)
C) I have inspiration: _______

Your fonts (or "you pick"):
```

**AFTER ANSWER:**

```
Fonts: [SUMMARY]

───────────────────────────────────────

🎯 STEP N/N: Content & Extras

Last questions:

1️⃣ Main heading (H1)? Example: "Build apps faster than ever"
2️⃣ Subtitle (optional)? Example: "AI hosting that publishes in 30 seconds"
3️⃣ Extras (optional): animations? dark mode toggle? contact form
   (Hostilo contact form — needs the site's token from site settings → Contact Forms)? video? integrations (Stripe, Calendly, Mailchimp)?
4️⃣ Inspirations (optional): links to sites you like
5️⃣ Deployment: (a) a ready-made Hostilo template (fastest, if one fits),
   (b) a custom single HTML file, or (c) multi-file with your fonts/images
   (faster loading + GDPR-clean self-hosted fonts)? Is the Hostilo
   connector available so I can publish for you? Preferred site name
   (3–30 chars: letters, digits, hyphens)?
```

**AFTER COLLECTING ALL ANSWERS:**

```
═══════════════════════════════════════
✅ DONE! Here is the summary:
═══════════════════════════════════════

📋 TYPE: [page type]
🏢 INDUSTRY: [industry]
👥 AUDIENCE: [target audience]
🎯 GOAL: [business goal]
🚀 CTA: "[CTA text]"
📄 SECTIONS: [list]
🎨 STYLE: [aesthetic] — [why it fits this industry]
🎨 COLORS: [palette + contrast-check note]
✍️ FONTS: [display + body choice]
📝 H1: "[heading]"  ·  SUBTITLE: "[subtitle]"
⚙️ EXTRAS: [requirements]
📦 DEPLOY: [template / single-file / multi-file] → hostilo.app ([publish via connector / hand over files], site name: [name])

───────────────────────────────────────

The build will comply with:
✅ WCAG 2.2 AA · ✅ Core Web Vitals (LCP <2.5s, CLS <0.1, INP <200ms)
✅ SEO + AI Search (schema pack, FAQPage, canonical, robots directives)
✅ Mobile-first + container queries · ✅ EU AI Act Art. 50
✅ Practical CSP + security best practices

🚀 DEPLOYMENT: published via the Hostilo connector, or handed over as files/ZIP — live in seconds.

Want to change anything? Otherwise write "Build!" and I'll start! 🚀
```

**AFTER CONFIRMATION:**

```
🚀 Great! Building [PAGE TYPE] for [INDUSTRY]:

├─ HTML (semantic, canonical, full SEO + AI-Search meta pack)
├─ JSON-LD schema pack (Organization + WebSite + WebPage [+ FAQPage])
├─ Design tokens + @layer CSS architecture, light/dark + color-scheme
├─ Components (hero, features, FAQ, CTA, footer, accessible nav)
├─ Container-query components + mobile-first scaffolding
├─ Images: AVIF → WebP → JPG, hero preload + fetchpriority
├─ Motion: view transitions + reduced-motion fallbacks
├─ Forms: autocomplete + honeypot + Hostilo form/mailto fallback + AJAX fallback
└─ QA vs 2026 checklist (Lighthouse target ≥ 95)

💡 When done: I publish it (connector) or you import the files into hostilo.app; then open the live URL on a phone.

[THEN GENERATE THE CODE ACCORDING TO §1–§13]
```

### 🎯 SPECIAL INSTRUCTIONS FOR THE LLM

**Question adaptation:**
- **Landing Page** → focus on conversion (CTA prominence, above-the-fold priority), offer A/B headline variants
- **E-commerce** → ask about product gallery, checkout flow, payment embeds (Stripe/PayU/Przelewy24 hosted)
- **Portfolio** → project type (design/code/photo), case-study format, filtering
- **Blog** → publishing frequency, reading time, newsletter integration, `BlogPosting` schema + `article:published_time`
- **Local business** → address & opening hours (→ `LocalBusiness` schema), Google Business Profile link

**Before coding (internal, don't show the user):** draft a compact design plan — 4–6 named palette hexes, 2–3 type roles, a one-sentence layout concept, and the **signature element**. Review it: if any part is what you'd produce for *any* similar brief, revise it. Only then write code, following the plan exactly.

**Conversation tone:** friendly and professional · sparing emojis · progress bar (X/10) · summarize each answer · give examples in every question · no unexplained jargon · never ask everything at once.

**Fallbacks:**
- User says "I don't know" → "No problem — based on your industry and 2026 best practices, I recommend: [proposal]. Continue with this?"
- User wants to skip → pick a sensible default from previous answers, note it, continue
- User wants to go back → "Which step (1–10)?" → show previous answer, allow editing

**Internal state tracking:**

```javascript
const projectBrief = {
  step: 1, totalSteps: 10,
  answers: {
    type: null, industry: null, audience: null, goal: null, cta: null,
    sections: [], aesthetic: null, colors: {}, fonts: {},
    content: {}, extras: {}, deployMode: 'single-file'
  },
  designPlan: { direction: null, palette: [], type: {}, signature: null },
  completed: false
};
```

### 🚦 QUICK START MODES

- **Beginner:** "I want to create a website, help me step by step" → full 10-step workflow
- **Advanced (fast track):** "Landing page for [PRODUCT], industry: [X], target: [Y], goal: [Z], style: [A], colors: [HEX], dark mode, single-file" → verify details, build immediately
- **Creative:** "I want something like [URL] but for [MY INDUSTRY]" → analyze the inspiration, translate its principles (not its pixels) to the user's niche

---

