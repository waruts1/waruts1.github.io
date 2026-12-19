(function () {
  'use strict';

  // The profile is published encrypted (profile.data.enc.js) and decrypted here.
  // This keeps it out of the repository and of scrapers; it is not a secret from
  // someone running the page. See scripts/profile-crypto.mjs.
  const PROFILE_KEY = '+5hiQWfMjr+7HnJAFq3xbhWtadXhCJOGzi6Sv95RzpA=';
  let data = null;

  async function loadProfile() {
    const sealed = window.PORTFOLIO_DATA_ENC;
    if (!sealed) throw new Error('profile.data.enc.js must load before profile.js');
    if (!window.crypto || !crypto.subtle) throw new Error('Web Crypto needs HTTPS or localhost');
    const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes(PROFILE_KEY), 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(sealed.iv) }, key, bytes(sealed.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const arr = (value) => Array.isArray(value) ? value : [];

  function setupProfileMenu() {
    const toggle = $('profileMenuToggle');
    const menu = $('profileMenu');
    const links = $('profileMenuLinks');
    if (!toggle || !menu || !links) return;

    const sections = [
      { id: 'about', label: 'About', available: Boolean(data.about) },
      { id: 'experience', label: 'Experience', available: arr(data.experience).length > 0 },
      { id: 'projects', label: 'Projects', available: arr(data.projects).length > 0 },
      { id: 'skills', label: 'Skills', available: arr(data.skills).length > 0 },
      { id: 'credentials', label: 'Credentials', available: arr(data.certifications).length > 0 || arr(data.education).length > 0 },
      { id: 'contact', label: 'Contact', available: Boolean(data.contact) }
    ].filter((section) => section.available);

    links.innerHTML = sections.map((section) =>
      `<a href="#${section.id}" class="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/60"><span>${section.label}</span><span aria-hidden="true" class="text-white/40">↗</span></a>`
    ).join('');

    const close = () => {
      menu.classList.add('hidden');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open profile menu');
    };
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      menu.classList.toggle('hidden', isOpen);
      toggle.setAttribute('aria-expanded', String(!isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Open profile menu' : 'Close profile menu');
    });
    links.addEventListener('click', (event) => {
      if (event.target.closest('a')) close();
    });
    document.addEventListener('click', (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) close();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        close();
        toggle.focus();
      }
    });
  }

  function renderHero() {
    $('name').textContent = data.name || '';
    $('tagline').textContent = data.tagline || '';
    $('hero-summary').textContent = data.heroValue || '';
    $('about-text').textContent = data.about || '';
    $('contact-intro').textContent = 'For platform engineering, Kubernetes, GitOps, and secure delivery conversations, get in touch.';
    $('footer-text').textContent = `© ${new Date().getFullYear()} ${data.name || ''}`;

    const highlights = arr(data.highlights);

    $('value-points').innerHTML = highlights.slice(0, 4).map((item) => `<div class="border-b border-border pb-4 last:border-0 last:pb-0"><p class="leading-7 text-muted-foreground">${esc(item)}</p></div>`).join('');

    $('contact-links').innerHTML = [
      data.contact?.email ? `<a class="block rounded-xl border border-border p-4 font-semibold hover:border-primary" href="mailto:${esc(data.contact.email)}">${esc(data.contact.email)}</a>` : '',
      data.contact?.linkedin ? `<a class="block rounded-xl border border-border p-4 font-semibold hover:border-primary" target="_blank" rel="noopener" href="${esc(data.contact.linkedin)}">LinkedIn</a>` : '',
      data.contact?.github ? `<a class="block rounded-xl border border-border p-4 font-semibold hover:border-primary" target="_blank" rel="noopener" href="${esc(data.contact.github)}">GitHub</a>` : ''
    ].join('');

    $('footer-links').innerHTML = [
      data.contact?.linkedin ? `<a href="${esc(data.contact.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>` : '',
      data.contact?.github ? `<a href="${esc(data.contact.github)}" target="_blank" rel="noopener">GitHub</a>` : ''
    ].join('');
  }

  function renderExperience(filter = 'all') {
    const jobs = arr(data.experience).filter((job) => filter === 'all' || String(job.category || 'software').toLowerCase() === filter);
    $('experience-container').innerHTML = jobs.map((job) => `
      <article class="surface-card rounded-xl p-6">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div><p class="section-kicker">${esc(job.category === 'cyber' ? 'Cybersecurity' : 'Software Engineering')}</p><h3 class="mt-2 font-display text-2xl font-semibold">${esc(job.title)}</h3><p class="mt-1 font-semibold text-primary">${esc(job.company)}</p></div>
          <div class="text-sm text-muted-foreground sm:text-right"><p>${esc(job.dates)}</p><p>${esc(job.location)}</p></div>
        </div>
        <ul class="mt-5 space-y-3 text-sm leading-7 text-muted-foreground">${arr(job.responsibilities).map((x) => `<li class="flex gap-2"><span class="text-primary">•</span><span>${esc(x)}</span></li>`).join('')}</ul>
        ${arr(job.achievements).length ? `<div class="mt-5 border-t border-border pt-5"><p class="text-xs font-bold uppercase tracking-wider text-primary">Selected impact</p><ul class="mt-2 space-y-2 text-muted-foreground">${arr(job.achievements).map((x) => `<li class="flex gap-2"><span class="text-accent">✓</span><span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
        <div class="mt-5 flex flex-wrap gap-2">${arr(job.skills).map((x) => `<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">${esc(x)}</span>`).join('')}</div>
      </article>`).join('');
  }

  function renderProjects(filter = 'all') {
    const projects = arr(data.projects).filter((project) => filter === 'all' || String(project.category || 'software').toLowerCase() === filter);
    $('projects-container').innerHTML = projects.map((project) => {
      const links = [project.url, project.github].filter(Boolean);
      return `<article role="listitem" class="surface-card rounded-xl p-6">
        <p class="section-kicker">${esc(project.category === 'cyber' ? 'Cybersecurity' : 'Software')}</p>
        <h3 class="mt-3 font-display text-2xl font-semibold">${esc(project.name)}</h3>
        <p class="mt-3 max-w-prose leading-7 text-muted-foreground">${esc(project.description)}</p>
        <div class="mt-5 flex flex-wrap gap-2">${arr(project.tech).map((x) => `<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">${esc(x)}</span>`).join('')}</div>
        ${links.length ? `<div class="mt-5 flex flex-wrap gap-3">${links.map((url, index) => `<a class="text-sm font-bold text-primary hover:underline" target="_blank" rel="noopener" href="${esc(url)}">${index === 0 && project.url ? 'View project' : 'GitHub'}</a>`).join('')}</div>` : ''}
      </article>`;
    }).join('');
  }

  function renderSkills() {
    const groups = [
      ['Security & Assurance', ['security','cyber','audit','risk','compliance','penetration','forensics','owasp','iam','zero trust','nist','iso','pci','siem','burp','nmap','nessus']],
      ['Engineering & APIs', ['java','python','javascript','typescript','php','api','microservices','distributed','spring','temporal','kafka','redis','sql','laravel']],
      ['Cloud & Platform', ['aws','gcp','kubernetes','docker','openshift','gitops','flux','helm','jenkins','sonarqube','apigee','linux']],
      ['Product & Frontend', ['vue','node','vite','pusher','streamlit','figma','sap']]
    ];
    const skills = arr(data.skills);
    $('skills-container').innerHTML = groups.map(([title, keywords]) => {
      const items = skills.filter((skill) => keywords.some((keyword) => skill.toLowerCase().includes(keyword)));
      if (!items.length) return '';
      return `<div class="rounded-2xl border border-border p-5"><h3 class="font-display text-xl font-semibold">${esc(title)}</h3><div class="mt-4 flex flex-wrap gap-2">${items.map((x) => `<span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">${esc(x)}</span>`).join('')}</div></div>`;
    }).join('');
  }

  function renderCredentials() {
    const strathmoreLogo = 'https://www.strathmore.edu/wp-content/uploads/2020/02/strathmore-logo.png';
    const isacaLogo = 'https://www.isaca.org/-/media/images/isacadotorg/logos/isaca-logo.svg';
    const safeLogo = (value) => {
      const url = String(value || '').trim();
      return /^(https:\/\/|\.\.\/|\.\/|\/)/i.test(url) ? url : '';
    };
    const logoMarkup = (url, alt) => {
      const src = safeLogo(url);
      return src
        ? `<div class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-1.5"><img src="${esc(src)}" alt="${esc(alt)} logo" class="h-full w-full object-contain" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('div').remove()"></div>`
        : '';
    };
    const educationLogo = (item) => {
      if (item.logo || item.logoUrl) return item.logo || item.logoUrl;
      const institution = String(item.institution || item.school || '').toLowerCase();
      if (institution.includes('strathmore')) return strathmoreLogo;
      return '';
    };
    const certificationLogo = (item) => {
      if (item && typeof item === 'object' && (item.logo || item.logoUrl)) return item.logo || item.logoUrl;
      const name = String(item && typeof item === 'object' ? (item.name || item.title || item.certification || '') : item).toLowerCase();
      if (/\b(cisa|cism|crisc|cdpse|isaca)\b/.test(name)) return isacaLogo;
      return '';
    };

    $('certifications-container').innerHTML = arr(data.certifications).map((item) => {
      const name = item && typeof item === 'object' ? (item.name || item.title || item.certification || '') : item;
      const issuer = item && typeof item === 'object' ? (item.issuer || item.institution || '') : '';
      return `<div class="surface-card rounded-xl p-4"><div class="flex items-center gap-4">${logoMarkup(certificationLogo(item), issuer || name)}<div class="min-w-0"><p class="text-sm font-semibold leading-6">${esc(name)}</p>${issuer ? `<p class="mt-1 text-xs text-muted-foreground">${esc(issuer)}</p>` : ''}</div></div></div>`;
    }).join('');

    const education = arr(data.education);
    $('education-container').innerHTML = education.length ? education.map((item) => {
      const institution = item && typeof item === 'object' ? (item.institution || item.school || '') : '';
      const degree = item && typeof item === 'object' ? (item.degree || item.title || item.program || '') : item;
      return `<div class="surface-card rounded-xl p-4"><div class="flex items-center gap-4">${logoMarkup(item && typeof item === 'object' ? educationLogo(item) : '', institution)}<div class="min-w-0">${institution ? `<p class="text-xs font-bold uppercase tracking-wider text-primary">${esc(institution)}</p>` : ''}<p class="mt-1 font-semibold leading-6">${esc(degree)}</p></div></div></div>`;
    }).join('') : '<p class="text-muted-foreground">Education details available on request.</p>';
  }

  function setupFilters() {
    $('profileFilter')?.addEventListener('change', (event) => renderExperience(event.target.value));
    $('projectFilter')?.addEventListener('change', (event) => renderProjects(event.target.value));
  }

  function setupTheme() {
    const button = $('themeToggle');
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'dark') document.documentElement.classList.add('dark');
    button?.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      localStorage.setItem('portfolio-theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    });
  }

  function setupContact() {
    const form = $('contact-form');
    const status = $('contact-status');
    const button = form?.querySelector('button[type="submit"]');
    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const payload = {
        name: $('contact-name').value.trim(),
        email: $('contact-email').value.trim(),
        message: $('contact-message').value.trim(),
        website: $('contact-website').value
      };
      if (!payload.name || !payload.email || !payload.message) {
        status.textContent = 'Please fill in your name, email, and message.';
        return;
      }
      status.textContent = 'Sending…';
      button.disabled = true;
      try {
        const response = await window.portfolioApi.post('/contact', payload);
        if (response.status === 429) {
          status.textContent = 'Too many messages from this connection. Please try again later or use LinkedIn.';
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        status.textContent = 'Message sent successfully.';
        form.reset();
      } catch (error) {
        console.error(error);
        status.textContent = 'Unable to send the message right now. Please reach out on LinkedIn instead.';
      } finally {
        button.disabled = false;
      }
    });
  }

  function setupNairobiClock() {
    const clock = $('nairobi-local-time');
    if (!clock) return;
    const formatter = new Intl.DateTimeFormat('en-KE', {
      timeZone: 'Africa/Nairobi',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const update = () => {
      clock.textContent = formatter.format(new Date()) + ' EAT';
    };
    update();
    window.setInterval(update, 30000);
  }

  async function init() {
    setupTheme();
    setupContact();
    setupNairobiClock();
    try {
      data = await loadProfile();

      // Keep the public portfolio positioned for platform engineering roles.
      // The source profile is stored as an encrypted payload in profile.data.enc.js.
      data.tagline = 'Kubernetes · GitOps · Secure delivery';
      data.heroValue = 'I design and operate the platforms that keep microservices reliable, deployable, and secure at scale.';
      data.about = 'I build and operate reliable platforms for microservices, with a focus on Kubernetes, GitOps, automation, and secure delivery. My background spans backend engineering, distributed services, cloud tooling, cybersecurity, and technical assurance. I connect application engineering with the platform practices that make services easier to deploy, observe, and operate.';
      data.careerTracks = [
        { label: 'Platform Engineering' },
        { label: 'Cloud & DevOps' },
        { label: 'Cybersecurity & Assurance' }
      ];
      // Populate the "Why Teams Call Me In" section from the profile data.
      data.highlights = [
        'Platform operations: support microservices through containerization, FluxCD/GitOps deployments, release operations, and environment configuration.',
        'Monitoring and reliability: support service health through monitoring, observability, troubleshooting, and SRE-aligned practices.',
        'Microservices leadership — TelcoSacco & Business Hub: lead microservices delivery while supporting containerization, deployment, and day-to-day platform operations.',
        'Security and business continuity: bring security assurance and recovery readiness into dependable service delivery.',
        'End-to-end platform support: connect backend engineering with platform operations so services are deployed consistently, monitored effectively, and operated reliably.'
      ];
    } catch (error) {
      console.error('Profile could not be loaded.', error);
      $('hero-summary').textContent = 'The profile could not be loaded. Please open this page over HTTPS in an up-to-date browser.';
      return;
    }
    setupProfileMenu();
    renderHero();
    renderExperience('all');
    renderProjects('all');
    renderSkills();
    renderCredentials();
    setupFilters();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
