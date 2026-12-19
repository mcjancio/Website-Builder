# JavaScript Utilities: Safe Init, Motion, Theme, Accessible Nav, Reveal, Anchors, Form Enhancements

### §11. JAVASCRIPT UTILITIES (v2.2)

Principles: **the page works without JavaScript** (content visible, nav reachable, forms submit natively); every module is initialised in isolation so one failure never disables another; `localStorage` may be unavailable; motion respects `prefers-reduced-motion` in JS as well as CSS.

```javascript
// ============================================
// INFRA: safe storage · safe init · motion helper
// ============================================
const safeStorage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode / blocked */ } },
};

// One failing module must not break the others (theme error ≠ dead form).
const safeInit = (name, fn) => {
  try { return fn(); } catch (err) { console.error(`[init:${name}]`, err); return null; }
};

const Motion = {
  reduced: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  scrollBehavior: () => (Motion.reduced() ? 'auto' : 'smooth'),
  _vtActive: false,
  // Single View Transition helper (CSS §9 refers to it). Never nests transitions.
  withTransition(updateFn) {
    if (!document.startViewTransition || Motion.reduced() || Motion._vtActive) { updateFn(); return; }
    Motion._vtActive = true;
    const vt = document.startViewTransition(updateFn);
    vt.finished.finally(() => { Motion._vtActive = false; });
  },
};

// ============================================
// THEME MANAGER — optional: add a toggle only when dark mode is justified by the brief
// ============================================
class ThemeManager {
  constructor() {
    this.mq = matchMedia('(prefers-color-scheme: dark)');
    this.theme = safeStorage.get('theme') || (this.mq.matches ? 'dark' : 'light');
    this.apply();
    this.mq.addEventListener('change', (e) => {          // follow OS until the user chooses
      if (!safeStorage.get('theme')) { this.theme = e.matches ? 'dark' : 'light'; this.apply(); }
    });
  }
  apply() { document.documentElement.setAttribute('data-theme', this.theme); } // also flips color-scheme (§3)
  toggle() {
    Motion.withTransition(() => {
      this.theme = this.theme === 'light' ? 'dark' : 'light';
      this.apply();
      safeStorage.set('theme', this.theme);
    });
  }
}

// ============================================
// ACCESSIBLE MOBILE MENU
// The menu is collapsed by CSS ONLY after this controller adds `js-nav` to <html>.
// Without JS (or if this fails) the links stay visible and usable.
// ============================================
class MobileMenu {
  constructor(toggleSel = '.nav-toggle', menuSel = '#primary-menu') {
    this.toggle = document.querySelector(toggleSel);
    this.menu = document.querySelector(menuSel);
    if (!this.toggle || !this.menu) return;                // leave the static menu alone
    this.desktop = matchMedia('(min-width: 768px)');

    this.toggle.addEventListener('click', () => this.set(!this.isOpen()));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) { this.set(false); this.toggle.focus(); }
    });
    this.menu.addEventListener('click', (e) => { if (e.target.closest('a')) this.set(false); });
    this.desktop.addEventListener('change', () => this.set(false)); // reset when the viewport widens

    this.set(false);
    document.documentElement.classList.add('js-nav');      // last step: enable collapsing
  }
  isOpen() { return this.toggle.getAttribute('aria-expanded') === 'true'; }
  set(open) {
    this.toggle.setAttribute('aria-expanded', String(open));
    this.menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open && !this.desktop.matches);
  }
}

// ============================================
// SCROLL REVEAL — content is visible by default.
// `js-reveal` (which hides .animate-on-scroll) is added only when the observer is really running.
// Use sparingly: one orchestrated moment beats scattered effects.
// ============================================
const initReveal = (selector = '.animate-on-scroll') => {
  const items = document.querySelectorAll(selector);
  if (!items.length || !('IntersectionObserver' in window) || Motion.reduced()) return; // stay visible
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -100px 0px' });
  document.documentElement.classList.add('js-reveal');
  items.forEach((el) => io.observe(el));
};

// ============================================
// ANCHORS — safe target lookup, focus management, reduced motion
// ============================================
const initAnchors = () => {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash === '#' || hash.length < 2) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);              // never querySelector(userHref)
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: Motion.scrollBehavior(), block: 'start' });
    if (!target.hasAttribute('tabindex')) {                  // do not clobber an existing tabindex
      target.setAttribute('tabindex', '-1');
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
    }
    target.focus({ preventScroll: true });
    history.pushState(null, '', hash);
  });
};

// ============================================
// FORM ENHANCEMENTS — native POST is the default (Hostilo form: §13.5)
// - validates with the browser's ValidityState (checkbox, radio, pattern, min/max, optional fields)
// - never fakes success, never auto-resubmits, keeps the user's input on error
// - AJAX is OFF unless the form has data-ajax="true" (enable only after the endpoint's response
//   format and CORS behaviour were confirmed)
// ============================================
const FORM_I18N = {
  en: { required: 'This field is required', email: 'Enter a valid e-mail address', pattern: 'Use the requested format',
        tooShort: (n) => `Minimum ${n} characters`, tooLong: (n) => `Maximum ${n} characters`,
        range: 'The value is out of the allowed range', invalid: 'Please check this field',
        sending: 'Sending…', sent: 'Message sent.', failed: 'The message was not sent. Please try again or contact us directly.' },
  pl: { required: 'To pole jest wymagane', email: 'Podaj poprawny adres e-mail', pattern: 'Użyj wymaganego formatu',
        tooShort: (n) => `Minimum ${n} znaków`, tooLong: (n) => `Maksimum ${n} znaków`,
        range: 'Wartość jest poza dozwolonym zakresem', invalid: 'Sprawdź to pole',
        sending: 'Wysyłanie…', sent: 'Wiadomość wysłana.', failed: 'Nie wysłano wiadomości. Spróbuj ponownie lub skontaktuj się bezpośrednio.' },
};
const t = () => FORM_I18N[(document.documentElement.lang || 'en').slice(0, 2)] || FORM_I18N.en;

class FormEnhancer {
  constructor(form) {
    this.form = form;
    this.status = form.querySelector('.form-status');
    this.ajax = form.dataset.ajax === 'true';
    this.form.setAttribute('novalidate', '');              // only to render accessible messages ourselves
    this.form.addEventListener('submit', (e) => this.onSubmit(e));
    this.fields().forEach((f) => {
      f.addEventListener('blur', () => this.validate(f));
      f.addEventListener('input', () => this.clear(f));
    });
  }
  fields() { return [...this.form.elements].filter((f) => f.name && !f.closest('.hp-field') && f.type !== 'hidden' && f.type !== 'submit'); }

  message(f) {
    const v = f.validity, m = t();
    if (v.valid) return null;
    if (v.valueMissing) return m.required;
    if (v.typeMismatch && f.type === 'email') return m.email;
    if (v.patternMismatch) return f.title || m.pattern;
    if (v.tooShort) return m.tooShort(f.minLength);
    if (v.tooLong) return m.tooLong(f.maxLength);
    if (v.rangeUnderflow || v.rangeOverflow || v.stepMismatch) return m.range;
    return f.validationMessage || m.invalid;
  }
  validate(f) {
    const msg = this.message(f);
    msg ? this.show(f, msg) : this.clear(f);
    return !msg;
  }
  errorEl(f) {
    const holder = f.closest('.form-group') || f.parentElement;
    let el = holder.querySelector('.form-error');
    if (!el) {
      el = document.createElement('span');
      el.className = 'form-error';
      el.id = `${f.id || f.name}-error`;
      el.setAttribute('role', 'alert');
      holder.appendChild(el);
    }
    return el;
  }
  show(f, msg) {
    const el = this.errorEl(f);
    el.textContent = msg;
    f.setAttribute('aria-invalid', 'true');
    const ids = new Set((f.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)); // keep existing descriptions
    ids.add(el.id);
    f.setAttribute('aria-describedby', [...ids].join(' '));
  }
  clear(f) {
    const holder = f.closest('.form-group') || f.parentElement;
    const el = holder.querySelector('.form-error');
    if (el) el.textContent = '';
    f.removeAttribute('aria-invalid');
  }
  setStatus(text) { if (this.status) this.status.textContent = text; }

  async onSubmit(e) {
    const bad = this.fields().filter((f) => !this.validate(f));
    if (bad.length) { e.preventDefault(); bad[0].focus(); return; }
    if (!this.ajax) return;                                // native POST: let the browser submit

    e.preventDefault();
    const btn = this.form.querySelector('[type="submit"]');
    btn.disabled = true;
    this.setStatus(t().sending);
    try {
      const res = await fetch(this.form.action, { method: 'POST', body: new FormData(this.form) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.setStatus(t().sent);
      this.form.reset();
    } catch (err) {
      console.error('Form submit failed:', err);
      this.setStatus(t().failed);                          // keep input; NO automatic second POST
    } finally {
      btn.disabled = false;
    }
  }
}

// ============================================
// BOOT — each module isolated
// ============================================
safeInit('theme', () => { if (document.querySelector('[data-theme-toggle]')) window.themeManager = new ThemeManager(); });
safeInit('menu', () => new MobileMenu());
safeInit('reveal', () => initReveal());
safeInit('anchors', () => initAnchors());
safeInit('forms', () => document.querySelectorAll('form[data-enhance], #contact-form').forEach((f) => new FormEnhancer(f)));
```

**Notes**
- Theme toggle: add `data-theme-toggle` to a button and `onclick`-free binding (`button.addEventListener('click', () => themeManager.toggle())`) only if the brief justifies dark mode.
- A form with a missing `site_token` must not be wired here as "working" — see `hostilo-deployment.md` §5.
- Never render "sent" text without a real confirmation from the native response page or a confirmed AJAX response.

---
