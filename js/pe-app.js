/* ═══════════════════════════════════════════════════
   potential.eyes — pe-app.js  (v3)
   Interactions: scroll reveal, nav, 3-stage modal,
   bookshelf pilots, magazine stories, counters
   ═══════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => PE_App.init());

const PE_App = {

  /* ─── API fetch 헬퍼 ─── */
  // ★ Genspark 배포 환경: tables/ API 는 반드시 순수 상대경로로만 동작.
  //   절대경로(origin+'/tables/') 사용 시 Genspark 라우터가 가로채 NOT_FOUND 반환.
  async apiFetch(path, opts = {}) {
    return fetch(path, opts);
  },

  /* ─── STATE ─── */
  state: {
    currentStage: 1,       // 1, 2, 3, 'complete'
    pilotFilter: 'all',
    pilotsVisible: 6,
    storyFilter: 'all',
    countersAnimated: false,
    selectedPilotName: '',
    storyFormat: 'essay',
    generatedStory: '',
    inputs: {}             // accumulated across stages
  },

  /* ─────────────────────────────────────────────
     INIT
  ───────────────────────────────────────────── */
  init() {
    this.setHeroDate();
    this.initNav();
    this.initScrollReveal();
    this.initSilenceWave();
    this.renderStories();
    this.renderPilotGrid();
    this.renderTestimonials();
    this.initPilotFilters();
    this.initStoryTabs();
    this.initCounters();
    this.initModal();
    this.initHeroInputs();
    this.initPilotMore();
    this.initTriggerLab();
    this.initNewsletter();
  },

  /* ─────────────────────────────────────────────
     HERO DATE
  ───────────────────────────────────────────── */
  setHeroDate() {
    const el = document.getElementById('heroDate');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('ko-KR', { year:'numeric', month:'long', day:'numeric' });
  },

  /* ─────────────────────────────────────────────
     NAV
  ───────────────────────────────────────────── */
  initNav() {
    const nav = document.getElementById('mainNav');
    const hb  = document.getElementById('navHamburger');
    const mm  = document.getElementById('navMobileMenu');

    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 60);
    }, { passive: true });

    if (hb && mm) {
      hb.addEventListener('click', () => {
        const open = mm.classList.toggle('open');
        hb.setAttribute('aria-expanded', open);
      });
      mm.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => mm.classList.remove('open'));
      });
    }

    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const t = document.querySelector(a.getAttribute('href'));
        if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
  },

  /* ─────────────────────────────────────────────
     SCROLL REVEAL
  ───────────────────────────────────────────── */
  initScrollReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.reveal-item').forEach(el => io.observe(el));

    // Counter trigger
    const board = document.querySelector('.stats-board');
    if (board) {
      const cio = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting && !this.state.countersAnimated) {
            this.animateCounters();
            cio.unobserve(e.target);
          }
        });
      }, { threshold: 0.3 });
      cio.observe(board);
    }
  },

  observeNew(parent) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    parent.querySelectorAll('.reveal-item').forEach(el => io.observe(el));
  },

  /* ─────────────────────────────────────────────
     SILENCE WAVE
  ───────────────────────────────────────────── */
  initSilenceWave() {
    const wave = document.getElementById('silenceWave');
    if (!wave) return;
    // The silence wave is a CSS repeating-linear-gradient,
    // add a subtle animated overlay via a child span
    const pulse = document.createElement('span');
    pulse.style.cssText = `position:absolute;inset:0;background:linear-gradient(to right,transparent 0%,rgba(138,134,128,.15) 50%,transparent 100%);animation:sweepWave 3.5s ease-in-out infinite;`;
    wave.style.position = 'relative';
    wave.appendChild(pulse);

    const style = document.createElement('style');
    style.textContent = `@keyframes sweepWave{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}`;
    document.head.appendChild(style);
  },

  /* ─────────────────────────────────────────────
     STORIES — Magazine Grid
  ───────────────────────────────────────────── */
  renderStories(filter = 'all') {
    const grid = document.getElementById('storyGrid');
    if (!grid) return;

    const filtered = filter === 'all'
      ? PE_DATA.stories
      : PE_DATA.stories.filter(s => s.format === filter);

    grid.innerHTML = '';
    filtered.forEach((story, i) => {
      const isLead = (i === 0 && filter === 'all');
      const card = document.createElement('div');
      card.className = `story-card ${isLead ? 'story-card--lead' : 'story-card--sm'} reveal-item`;
      card.setAttribute('data-id', story.id);
      card.innerHTML = `
        <div class="sc-meta">
          <span class="sc-fmt">${story.formatLabel}</span>
          <span class="sc-date">${story.date}</span>
        </div>
        <h3 class="sc-title">${story.title}</h3>
        <p class="sc-excerpt">${story.excerpt}</p>
        <div class="sc-footer">
          <span class="sc-author">${story.author}</span>
          <span class="sc-read">읽기 →</span>
        </div>
      `;
      card.addEventListener('click', () => this.openStoryModal(story));
      grid.appendChild(card);
    });

    this.observeNew(grid);
  },

  initStoryTabs() {
    const tabs = document.getElementById('storyTabs');
    if (!tabs) return;
    tabs.querySelectorAll('.story-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.querySelectorAll('.story-tab').forEach(t => t.classList.remove('story-tab--active'));
        tab.classList.add('story-tab--active');
        this.renderStories(tab.dataset.fmt);
      });
    });
  },

  /* ─────────────────────────────────────────────
     PILOT GRID — Book Covers (Bookshelf)
  ───────────────────────────────────────────── */
  /* ─────────────────────────────────────────────
     PILOTS — 카드뉴스 그리드 (DB 연동)
  ───────────────────────────────────────────── */
  async renderPilotGrid(filter = 'all') {
    const grid = document.getElementById('pilotGrid');
    if (!grid) return;

    // 로딩 상태
    grid.innerHTML = `<div class="pcn-loading">
      <span class="tl-loading-dot"></span>
      <span style="font-family:var(--font-mono);font-size:.8rem;color:var(--mid-gray)">파일럿 목록 불러오는 중…</span>
    </div>`;

    try {
      const res  = await this.apiFetch('tables/pe_pilots?limit=100&sort=date');
      const json = await res.json();
      let pilots = (json.data || []).filter(p => p.published !== false);

      // 필터 적용
      if (filter !== 'all') {
        const statusFilters = ['waiting','reacting','opportunity'];
        if (statusFilters.includes(filter)) {
          pilots = pilots.filter(p => (p.pilot_status||'Waiting').toLowerCase() === filter);
        } else if (filter.startsWith('cat:')) {
          const catVal = filter.slice(4);
          pilots = pilots.filter(p => (p.category||'') === catVal);
        } else {
          pilots = pilots.filter(p => (p.domain_key||p.domainKey||'') === filter);
        }
      }

      // pe-data.js 정적 데이터 병합 (DB가 비어있을 때 fallback)
      if (pilots.length === 0 && filter === 'all' && PE_DATA?.pilots?.length > 0) {
        pilots = PE_DATA.pilots.map(p => ({ ...p, _static: true }));
      }

      this._allPilots  = pilots;
      this._pilotFilter = filter;
      this.state.pilotsVisible = this.state.pilotsVisible || 6;

      // 카테고리 필터 동적 생성 (전체 데이터 기준)
      if (filter === 'all') this.buildCategoryFilters(pilots);

      this._renderPilotCards(pilots, grid);
    } catch(e) {
      // fallback to static data
      const pilots = PE_DATA?.pilots || [];
      this._allPilots  = pilots;
      this._pilotFilter = filter;
      this._renderPilotCards(pilots, grid);
    }
  },

  _renderPilotCards(pilots, grid) {
    const visible = pilots.slice(0, this.state.pilotsVisible || 6);
    grid.innerHTML = '';

    if (visible.length === 0) {
      grid.innerHTML = `<div class="pcn-empty">현재 해당 조건의 파일럿이 없습니다.</div>`;
      return;
    }

    visible.forEach((pilot, idx) => {
      const card = this._createPilotCard(pilot, idx);
      grid.appendChild(card);
    });

    // stagger animation
    requestAnimationFrame(() => {
      grid.querySelectorAll('.pcn-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(16px)';
        card.style.transition = `opacity 400ms ease ${i * 60}ms, transform 400ms ease ${i * 60}ms`;
        requestAnimationFrame(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        });
      });
    });

    // 더보기 버튼 표시/숨김
    const moreBtn = document.getElementById('pilotMoreBtn');
    if (moreBtn) {
      moreBtn.style.display = (this.state.pilotsVisible || 6) >= pilots.length ? 'none' : 'inline-flex';
    }
  },

  _createPilotCard(pilot, idx) {
    const card = document.createElement('div');
    card.className = 'pcn-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `파일럿 상세: ${pilot.title}`);

    // 상태 배지 (영어 표기)
    const pilotStatus = pilot.pilot_status || pilot.pilotStatus || 'Waiting';
    const statusMap = {
      Waiting:     { cls: 'pcn-badge--waiting',     label: 'WAITING' },
      Reacting:    { cls: 'pcn-badge--reacting',    label: 'REACTING' },
      Opportunity: { cls: 'pcn-badge--opportunity', label: 'OPPORTUNITY' }
    };
    const st = statusMap[pilotStatus] || statusMap.Waiting;

    // publish 상태 배지 (영어)
    const pubStatus = pilot.status || 'ACTIVE';
    const pubBadge  = pubStatus === 'VERIFIED' || pubStatus === 'ACTIVE'
      ? `<span class="pcn-badge pcn-badge--pub">${pubStatus === 'VERIFIED' ? 'VERIFIED' : 'ACTIVE'}</span>` : '';

    // featured
    const featuredBadge = pilot.is_featured
      ? `<span class="pcn-badge pcn-badge--featured">★ FEATURED</span>` : '';

    // 카테고리 배지
    const catLabel = pilot.category || '';
    const catBadge = catLabel
      ? `<span class="pcn-badge pcn-badge--category">${catLabel}</span>` : '';

    // 날짜
    const dateStr = pilot.date
      ? pilot.date.replace(/-/g, '.').slice(0, 10)
      : (pilot.created_at ? new Date(pilot.created_at).toLocaleDateString('ko-KR') : '');

    // 도메인
    const domain = pilot.domain || pilot.domainKey || '';

    // 썸네일
    const thumbUrl = pilot.card_news_thumbnail || pilot.thumbnail || '';
    const colorClass = pilot.color_class || pilot.colorClass || '';
    const colorMap = {
      'book-cover--ink':   '#1C2637',
      'book-cover--navy':  '#2C3E5A',
      'book-cover--green': '#1E3028',
      'book-cover--brown': '#3D2C1E',
      'book-cover--rust':  '#5C2E1E',
      'book-cover--cream': '#D4C8B0',
    };
    const bgColor = colorMap[colorClass] || '#1C2637';

    const thumbHtml = thumbUrl
      ? `<img src="${thumbUrl}" alt="${pilot.title}" loading="lazy" class="pcn-thumb-img">`
      : `<div class="pcn-thumb-placeholder" style="background:${bgColor}">
           <span class="pcn-thumb-domain">${domain}</span>
           <span class="pcn-thumb-label">potential.eyes</span>
         </div>`;

    // 카드뉴스 보기 버튼 (링크 있을 때만)
    const cardNewsBtn = pilot.card_news_url
      ? `<a href="${pilot.card_news_url}" target="_blank" rel="noopener" class="pcn-news-btn" onclick="event.stopPropagation()">
           <span class="pcn-news-btn-icon">◎</span> 카드뉴스 보기
         </a>` : '';

    card.innerHTML = `
      <div class="pcn-thumb">
        ${thumbHtml}
        <div class="pcn-badges">
          <span class="pcn-badge ${st.cls}">${st.label}</span>
          ${catBadge}
          ${pubBadge}
          ${featuredBadge}
        </div>
        ${cardNewsBtn}
      </div>
      <div class="pcn-body">
        <h3 class="pcn-title">${pilot.title}</h3>
        <p class="pcn-subtitle">${pilot.subtitle || pilot.excerpt || ''}</p>
        <div class="pcn-footer">
          <span class="pcn-domain-chip">${domain}</span>
          <span class="pcn-date">${dateStr}</span>
        </div>
      </div>`;

    // 카드 클릭 → 파일럿 상세 팝업
    card.addEventListener('click', () => this.openPilotModal(pilot));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') this.openPilotModal(pilot);
    });
    return card;
  },

  initPilotFilters() {
    const filters = document.getElementById('pilotFilters');
    if (!filters) return;
    filters.querySelectorAll('.filter-tag').forEach(btn => {
      btn.addEventListener('click', () => {
        // 같은 filter-group 안에서만 active 토글
        const group = btn.closest('.filter-group');
        group.querySelectorAll('.filter-tag').forEach(b => b.classList.remove('filter-tag--active'));
        btn.classList.add('filter-tag--active');
        this.state.pilotFilter = btn.dataset.filter;
        this.renderPilotGrid(this.state.pilotFilter);
      });
    });
  },

  /* 카테고리 필터 버튼 동적 생성 */
  buildCategoryFilters(pilots) {
    const wrap = document.getElementById('pilotCategoryFilters');
    if (!wrap) return;
    const cats = [...new Set(pilots.map(p => p.category).filter(Boolean))];
    if (cats.length === 0) { wrap.style.display = 'none'; return; }
    wrap.style.display = '';
    // ALL 버튼 유지하고 카테고리 버튼 추가
    const allBtn = wrap.querySelector('[data-filter="all"]');
    // 기존 카테고리 버튼 제거
    wrap.querySelectorAll('[data-cat]').forEach(b => b.remove());
    cats.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'filter-tag';
      btn.dataset.filter = `cat:${cat}`;
      btn.dataset.cat = cat;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.filter-tag').forEach(b => b.classList.remove('filter-tag--active'));
        btn.classList.add('filter-tag--active');
        this.state.pilotFilter = btn.dataset.filter;
        this.renderPilotGrid(this.state.pilotFilter);
      });
      wrap.appendChild(btn);
    });
    if (allBtn) {
      allBtn.onclick = () => {
        wrap.querySelectorAll('.filter-tag').forEach(b => b.classList.remove('filter-tag--active'));
        allBtn.classList.add('filter-tag--active');
        this.state.pilotFilter = 'all';
        this.renderPilotGrid('all');
      };
    }
  },

  initPilotMore() {
    const btn = document.getElementById('pilotMoreBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      this.state.pilotsVisible = (this.state.pilotsVisible || 6) + 3;
      const grid = document.getElementById('pilotGrid');
      if (grid && this._allPilots) {
        this._renderPilotCards(this._allPilots, grid);
      }
    });
  },

  /* ─────────────────────────────────────────────
     TESTIMONIALS
  ───────────────────────────────────────────── */
  renderTestimonials() {
    const grid = document.getElementById('testimonialsGrid');
    if (!grid) return;
    PE_DATA.testimonials.forEach(t => {
      const card = document.createElement('div');
      card.className = 'testimonial-card reveal-item';
      card.innerHTML = `
        <p class="test-quote">${t.quote}</p>
        <div class="test-meta">
          <div class="test-name">${t.name}</div>
          <div class="test-role">${t.role}</div>
          <span class="test-outcome">${t.outcome}</span>
        </div>
      `;
      grid.appendChild(card);
    });
    this.observeNew(grid);
  },

  /* ─────────────────────────────────────────────
     ANIMATED COUNTERS
  ───────────────────────────────────────────── */
  initCounters() {
    document.querySelectorAll('.stat-num').forEach(el => { el.textContent = '0'; });
  },

  animateCounters() {
    if (this.state.countersAnimated) return;
    this.state.countersAnimated = true;
    document.querySelectorAll('.stat-num').forEach(el => {
      const target = parseInt(el.dataset.target, 10);
      if (isNaN(target)) return;
      const duration = 1600;
      const start = performance.now();
      const tick = now => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - (1 - p) * (1 - p);
        el.textContent = Math.floor(eased * target).toLocaleString('ko-KR');
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = target.toLocaleString('ko-KR');
      };
      requestAnimationFrame(tick);
    });
  },

  /* ─────────────────────────────────────────────
     HERO / CTA INPUTS
  ───────────────────────────────────────────── */
  initHeroInputs() {
    const heroBtn = document.getElementById('heroBtn');
    const heroInput = document.getElementById('heroInput');
    const ctaBtn = document.getElementById('ctaBtn');
    const ctaInput = document.getElementById('ctaInput');
    const howBtn  = document.getElementById('howCtaBtn');

    const open = (prefill = '') => this.openInputModal(prefill);

    if (heroBtn)  heroBtn.addEventListener('click',  () => open(heroInput?.value?.trim()));
    if (ctaBtn)   ctaBtn.addEventListener('click',   () => open(ctaInput?.value?.trim()));
    if (howBtn)   howBtn.addEventListener('click',   () => open(''));

    if (heroInput) heroInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) open(heroInput.value.trim());
    });
  },

  /* ─────────────────────────────────────────────
     3-STAGE MODAL
  ───────────────────────────────────────────── */
  initModal() {
    const overlay  = document.getElementById('inputModal');
    const closeBtn = document.getElementById('modalClose');
    const prevBtn  = document.getElementById('modalPrev');
    const nextBtn  = document.getElementById('modalNext');

    if (!overlay) return;

    closeBtn.addEventListener('click', () => this.closeModal('inputModal'));
    overlay.addEventListener('click',  e => { if (e.target === overlay) this.closeModal('inputModal'); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { this.closeModal('inputModal'); this.closeModal('pilotModal'); this.closeModal('storyModal'); }
    });

    prevBtn.addEventListener('click', () => this.goStage(this.state.currentStage - 1));
    nextBtn.addEventListener('click', () => this.nextStageHandler());

    // Stage 1: name generation
    const genBtn = document.getElementById('genNameBtn');
    if (genBtn) genBtn.addEventListener('click', () => this.generateNames());

    // Stage 2: format buttons
    document.querySelectorAll('.sfmt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.sfmt-btn').forEach(b => b.classList.remove('sfmt-btn--active'));
        btn.classList.add('sfmt-btn--active');
        this.state.storyFormat = btn.dataset.fmt;
        // Re-render story preview if already generated
        if (this.state.generatedStory) this.showStoryPreview(this.state.storyFormat);
      });
    });

    // Stage 3: chips
    this.initChips('targetChips', true);
    this.initChips('kpiChips', true);

    // Stage 3: pilot generate button
    const genPilotBtn = document.getElementById('genPilotBtn');
    if (genPilotBtn) genPilotBtn.addEventListener('click', () => this.generatePilot());

    // Complete close
    const completeClose = document.getElementById('completeCloseBtn');
    if (completeClose) completeClose.addEventListener('click', () => {
      this.closeModal('inputModal');
      document.getElementById('section-pilot')?.scrollIntoView({ behavior: 'smooth' });
    });
  },

  initChips(containerId, multi) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        if (!multi) {
          c.querySelectorAll('.chip').forEach(ch => ch.classList.remove('selected'));
          chip.classList.add('selected');
        } else {
          chip.classList.toggle('selected');
        }
      });
    });
  },

  openInputModal(prefill = '') {
    // Pre-fill stage 1 textarea
    const s1 = document.getElementById('s1Possibility');
    if (s1 && prefill) s1.value = prefill;

    this.state.currentStage = 1;
    this.state.inputs = { possibility: prefill };
    this.state.selectedPilotName = '';
    this.state.generatedStory = '';

    this.showStage(1);
    this.openModal('inputModal');
  },

  openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); document.body.style.overflow = 'hidden'; }
  },
  closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('open'); document.body.style.overflow = ''; }
    // Restore modal-nav if hidden
    const nav = document.getElementById('modalNav');
    if (nav) nav.style.display = '';
  },

  showStage(stage) {
    ['stage1','stage2','stage3','stageComplete'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });

    const stageId = stage === 'complete' ? 'stageComplete' : `stage${stage}`;
    const el = document.getElementById(stageId);
    if (el) el.style.display = 'block';

    this.state.currentStage = stage;
    this.updateModalProgress(stage);
    this.updateModalNav(stage);

    // Scroll modal to top
    const paper = document.getElementById('modalPaper');
    if (paper) paper.scrollTop = 0;
  },

  updateModalProgress(stage) {
    const fill  = document.getElementById('modalProgFill');
    const label = document.getElementById('modalProgLabel');
    const pct = stage === 'complete' ? 100 : (stage / 3) * 100;
    const lbl = stage === 'complete' ? '완료' : `${stage}단계 / 3단계`;
    if (fill)  fill.style.width = `${pct}%`;
    if (label) label.textContent = lbl;
  },

  updateModalNav(stage) {
    const prev = document.getElementById('modalPrev');
    const next = document.getElementById('modalNext');
    const nav  = document.getElementById('modalNav');

    if (stage === 'complete') {
      if (nav) nav.style.display = 'none';
      return;
    }
    if (nav) nav.style.display = '';
    if (prev) prev.style.visibility = stage > 1 ? 'visible' : 'hidden';
    if (next) {
      if (stage === 3) {
        next.textContent = '파일럿 등록 완료 →';
      } else {
        next.textContent = '다음 단계 →';
      }
    }
  },

  nextStageHandler() {
    const stage = this.state.currentStage;
    this.collectStageInputs(stage);

    if (stage === 1) {
      // Validate: need possibility text
      const poss = this.state.inputs.possibility || document.getElementById('s1Possibility')?.value;
      if (!poss || poss.trim().length < 5) {
        this.showToast('가능성을 최소 5자 이상 입력해주세요.');
        return;
      }
      this.goStage(2);
      this.startStoryGeneration();
    } else if (stage === 2) {
      this.goStage(3);
    } else if (stage === 3) {
      this.collectStageInputs(3);
      this.saveDraftToDB();
      this.showStage('complete');
      this.showToast('파일럿이 아카이브에 등록되었습니다 ◎');
    }
  },

  goStage(stage) {
    if (typeof stage === 'string' || (stage >= 1 && stage <= 3)) {
      this.showStage(stage);
    }
  },

  collectStageInputs(stage) {
    if (stage === 1) {
      this.state.inputs.possibility = document.getElementById('s1Possibility')?.value || '';
      this.state.inputs.timing      = document.getElementById('s1Timing')?.value || '';
      this.state.inputs.link        = document.getElementById('s1Link')?.value || '';
      this.state.inputs.domain      = document.getElementById('s1Domain')?.value || '';
      this.state.inputs.linkedin    = document.getElementById('s1LinkedIn')?.value || '';
      this.state.inputs.sns         = document.getElementById('s1SNS')?.value || '';
    } else if (stage === 2) {
      this.state.inputs.storyFormat = this.state.storyFormat;
      this.state.inputs.generatedStory = this.state.generatedStory;
    } else if (stage === 3) {
      this.state.inputs.hypothesis  = document.getElementById('s3Hypothesis')?.value || '';
      this.state.inputs.duration    = document.getElementById('s3Duration')?.value || '';
      this.state.inputs.format      = document.getElementById('s3Format')?.value || '';
      const targets = document.querySelectorAll('#targetChips .chip.selected');
      this.state.inputs.targetChips = Array.from(targets).map(c => c.dataset.val);
      const kpis = document.querySelectorAll('#kpiChips .chip.selected');
      this.state.inputs.kpiChips    = Array.from(kpis).map(c => c.textContent.trim());
    }
  },

  /* ─── Name Generation (Stage 1) ─── */
  generateNames() {
    const poss   = document.getElementById('s1Possibility')?.value || '';
    const domain = document.getElementById('s1Domain')?.value || '';
    const names  = PE_DATA.generateNames(poss, domain);

    const wrap   = document.getElementById('nameGenWrap');
    const chips  = document.getElementById('nameChips');
    const selEl  = document.getElementById('nameSelected');
    if (!wrap || !chips) return;

    wrap.style.display = 'block';
    chips.innerHTML = '';
    selEl.textContent = '';

    names.forEach(name => {
      const btn = document.createElement('button');
      btn.className = 'name-chip';
      btn.textContent = name;
      btn.addEventListener('click', () => {
        chips.querySelectorAll('.name-chip').forEach(c => c.classList.remove('picked'));
        btn.classList.add('picked');
        this.state.selectedPilotName = name;
        this.state.inputs.pilotName = name;
        selEl.textContent = `선택됨: ${name}`;
      });
      chips.appendChild(btn);
    });
  },

  /* ─── Story Generation (Stage 2) ─── */
  startStoryGeneration() {
    const loadEl   = document.getElementById('storyLoading');
    const contEl   = document.getElementById('storyPreviewContent');
    if (loadEl) loadEl.style.display = 'flex';
    if (contEl) contEl.style.display = 'none';

    setTimeout(() => {
      this.collectStageInputs(1);
      const story = PE_DATA.generateStory(this.state.inputs, this.state.storyFormat);
      this.state.generatedStory = story;
      if (loadEl) loadEl.style.display = 'none';
      this.showStoryPreview(this.state.storyFormat);
    }, 1600);
  },

  showStoryPreview(format) {
    const contEl  = document.getElementById('storyPreviewContent');
    const bodyEl  = document.getElementById('storyBody');
    const scoresEl= document.getElementById('storyScores');
    if (!contEl) return;

    // Re-generate with current format
    this.collectStageInputs(1);
    const story = PE_DATA.generateStory(this.state.inputs, format);
    this.state.generatedStory = story;

    const formatted = story.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
    if (bodyEl) bodyEl.innerHTML = `<p>${formatted}</p>`;

    // Scores
    const scores = PE_DATA.generateScores(this.state.inputs.possibility);
    if (scoresEl) {
      scoresEl.innerHTML = Object.entries(scores).map(([label, val]) =>
        `<div class="score-row">
          <span class="score-lbl">${label}</span>
          <div class="score-track"><div class="score-fill" id="sf_${label.replace(/\s/g,'')}" style="width:0%"></div></div>
          <span class="score-val" id="sv_${label.replace(/\s/g,'')}">${val}%</span>
        </div>`
      ).join('');

      setTimeout(() => {
        Object.entries(scores).forEach(([label, val], i) => {
          const k = label.replace(/\s/g, '');
          setTimeout(() => {
            const bar = document.getElementById(`sf_${k}`);
            if (bar) bar.style.width = `${val}%`;
          }, i * 140);
        });
      }, 200);
    }

    contEl.style.display = 'block';
  },

  /* ─── Save Draft to DB ─── */
  async saveDraftToDB() {
    const inp = this.state.inputs;
    const payload = {
      submitted_at:     new Date().toISOString(),
      possibility:      inp.possibility || '',
      timing:           inp.timing || '',
      link:             inp.link || '',
      domain:           inp.domain || '',
      linkedin:         inp.linkedin || '',
      sns:              inp.sns || '',
      pilot_name:       inp.pilotName || this.state.selectedPilotName || '',
      story_format:     inp.storyFormat || 'essay',
      generated_story:  inp.generatedStory || '',
      hypothesis:       inp.hypothesis || '',
      target_chips:     inp.targetChips || [],
      kpi_chips:        inp.kpiChips || [],
      duration:         inp.duration || '',
      pilot_format:     inp.format || '',
      status:           'pending'
    };
    try {
      await this.apiFetch('tables/pe_drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch(e) {
      console.warn('Draft save failed:', e);
    }
  },

  /* ─── Pilot Poster Generation (Stage 3) ─── */
  generatePilot() {    this.collectStageInputs(3);
    const poster = PE_DATA.generatePilotPoster({
      pilotName: this.state.inputs.pilotName || this.state.selectedPilotName,
      hypothesis: this.state.inputs.hypothesis,
      targetChips: this.state.inputs.targetChips,
      duration: this.state.inputs.duration,
      format: this.state.inputs.format
    });

    const preview = document.getElementById('pilotPosterPreview');
    const content = document.getElementById('pppContent');
    if (!preview || !content) return;

    content.innerHTML = `
      <span class="ppp-badge">${poster.badge}</span>
      <div class="ppp-title">${poster.title}</div>
      <div class="ppp-meta">
        <span>검증 가설: ${poster.hypothesis}</span>
        <span>참여 대상: ${poster.target}</span>
        <span>기간: ${poster.duration} · 형태: ${poster.format}</span>
      </div>
      <div class="ppp-cta">${poster.cta}</div>
    `;
    preview.style.display = 'block';
    this.showToast('파일럿 포스터 초안이 생성되었습니다.');
  },

  /* ─────────────────────────────────────────────
     PILOT DETAIL MODAL
  ───────────────────────────────────────────── */
  openPilotModal(pilot) {
    const content = document.getElementById('pilotModalContent');
    if (!content) return;

    // Pilot Status Badge
    const pilotStatus = pilot.pilot_status || 'Waiting';
    const statusClass = `pilot-status-badge--${pilotStatus.toLowerCase()}`;
    const statusEmoji = {
      'Waiting': '🔵',
      'Reacting': '🟡',
      'Opportunity': '🟢'
    }[pilotStatus] || '';
    const statusText = {
      'Waiting': 'Waiting',
      'Reacting': 'Reacting',
      'Opportunity': 'Opportunity'
    }[pilotStatus] || pilotStatus;

    const total = Object.values(pilot.reactions).reduce((a, b) => a + b, 0);
    
    content.innerHTML = `
      <div class="pilot-detail">
        <div class="pd-header">
          <div class="pd-kicker">${pilot.domain} · ${pilot.date}</div>
          <h2 class="pd-title">${pilot.title}</h2>
          <div class="pd-meta">
            <span class="pilot-status-badge ${statusClass}">${statusEmoji} ${statusText}</span>
            ${pilot.participant_count > 0 ? `<span class="pd-participants">${pilot.participant_count}명 참여 중</span>` : ''}
          </div>
        </div>

        <!-- 1. Problem -->
        <div class="pd-section">
          <h3 class="pd-section-title">01. 문제 (Problem)</h3>
          <p class="pd-section-content">${pilot.story}</p>
        </div>

        <!-- 2. Possibility -->
        <div class="pd-section">
          <h3 class="pd-section-title">02. 가능성 (Possibility)</h3>
          <p class="pd-section-content">${pilot.excerpt || '이 파일럿을 통해 새로운 시장 가능성을 검증합니다.'}</p>
        </div>

        <!-- 3. Pilot Design -->
        <div class="pd-section">
          <h3 class="pd-section-title">03. 파일럿 설계 (Design)</h3>
          <div class="pd-design-grid">
            <div class="pd-design-item">
              <span class="pd-design-label">가설</span>
              <span class="pd-design-value">${pilot.hypothesis || '데이터 수집 중'}</span>
            </div>
            <div class="pd-design-item">
              <span class="pd-design-label">기간</span>
              <span class="pd-design-value">${pilot.pilotDuration || '미정'}</span>
            </div>
            <div class="pd-design-item">
              <span class="pd-design-label">형식</span>
              <span class="pd-design-value">${pilot.pilotFormat || '하이브리드'}</span>
            </div>
            <div class="pd-design-item">
              <span class="pd-design-label">KPI</span>
              <span class="pd-design-value">${pilot.kpi ? pilot.kpi.join(', ') : '정의 중'}</span>
            </div>
          </div>
        </div>

        <!-- 4. Who is Needed -->
        <div class="pd-section">
          <h3 class="pd-section-title">04. 필요 인력 (Who is Needed)</h3>
          <p class="pd-section-content">
            ${pilotStatus === 'Waiting' ? 
              '이 파일럿은 참여자를 모집 중입니다. 관심있는 고객, 빌더, 파트너를 찾고 있습니다.' :
              pilotStatus === 'Reacting' ? 
              `현재 ${pilot.participant_count || 0}명이 참여하고 있으며, 추가 참여자를 환영합니다.` :
              '파일럿이 완료되어 기회 단계로 전환되었습니다. 협업 파트너를 찾고 있습니다.'
            }
          </p>
        </div>

        <!-- 5. Reaction Signal -->
        <div class="pd-section">
          <h3 class="pd-section-title">05. 반응 신호 (Reaction Signal)</h3>
          <div class="pd-reactions">
            ${Object.entries(pilot.reactions).map(([k, v]) =>
              `<div class="pdr"><div class="pdr-n">${v}</div><div class="pdr-l">${
                {interest:'관심',feedback:'피드백',collab:'협업',deal:'거래'}[k] || k
              }</div></div>`
            ).join('')}
            <div class="pdr pdr--total"><div class="pdr-n">${total}</div><div class="pdr-l">전체</div></div>
          </div>
          ${pilot.outcome ? `<div class="pd-outcome">${pilot.outcome}</div>` : ''}
        </div>

        <!-- 6. Join CTA -->
        <div class="pd-section pd-section--cta">
          <h3 class="pd-section-title">06. 참여하기 (Join)</h3>
          <div class="pd-cta-buttons">
            ${pilotStatus === 'Opportunity' ?
              `<button class="btn-cta-primary" onclick="alert('협업 문의: contact@potentialeyes.com')">
                기회 문의하기 →
              </button>` :
              `<button class="btn-cta-primary" onclick="alert('파일럿 참여 신청: contact@potentialeyes.com')">
                파일럿 참여하기 →
              </button>`
            }
            <button class="btn-cta-secondary" onclick="PE_App.closeModal('pilotModal');PE_App.openInputModal('')">
              나도 파일럿 의뢰하기 →
            </button>
          </div>
        </div>
      </div>
    `;

    this.openModal('pilotModal');
    const closeBtn = document.getElementById('pilotModalClose');
    if (closeBtn) closeBtn.onclick = () => this.closeModal('pilotModal');
    const overlay = document.getElementById('pilotModal');
    if (overlay) overlay.onclick = e => { if (e.target === overlay) this.closeModal('pilotModal'); };
  },

  /* ─────────────────────────────────────────────
     STORY DETAIL MODAL
  ───────────────────────────────────────────── */
  openStoryModal(story) {
    const content = document.getElementById('storyModalContent');
    if (!content) return;

    const formatted = story.body.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
    content.innerHTML = `
      <div class="sd-kicker">${story.formatLabel} · ${story.date}</div>
      <h2 class="sd-title">${story.title}</h2>
      <div class="sd-body"><p>${formatted}</p></div>
      <div class="sd-footer">
        <span style="font-family:var(--font-mono);font-size:.7rem;color:var(--mid-gray);letter-spacing:.06em">${story.author}</span>
        ${story.outcome ? `<span style="font-family:var(--font-mono);font-size:.68rem;color:var(--dark-green);padding:.25em .7em;background:rgba(30,48,40,.08)">${story.outcome}</span>` : ''}
      </div>
    `;

    this.openModal('storyModal');
    const closeBtn = document.getElementById('storyModalClose');
    if (closeBtn) closeBtn.onclick = () => this.closeModal('storyModal');
    const overlay = document.getElementById('storyModal');
    if (overlay) overlay.onclick = e => { if (e.target === overlay) this.closeModal('storyModal'); };
  },

  /* ─────────────────────────────────────────────
     TOAST
  ───────────────────────────────────────────── */
  showToast(msg) {
    document.querySelectorAll('.pe-toast').forEach(t => t.remove());
    const toast = document.createElement('div');
    toast.className = 'pe-toast';
    toast.textContent = msg;
    document.body.appendChild(toast);
    requestAnimationFrame(() => { toast.style.opacity = '1'; });
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  /* ══════════════════════════════════════════════
     PILOT-TRIGGER LAB — 목록 로드 & 팝업
  ══════════════════════════════════════════════ */
  async initTriggerLab() {
    const listEl = document.getElementById('triggerLabList');
    if (!listEl) return;
    try {
      const res  = await this.apiFetch('tables/pe_programs?sort=sort_order&limit=50');
      const json = await res.json();
      const programs = (json.data || []).filter(p => p.published);
      if (programs.length === 0) {
        listEl.innerHTML = `<div class="tl-loading"><span>현재 등록된 프로그램이 없습니다.</span></div>`;
        return;
      }
      listEl.innerHTML = programs.map(p => this.createTriggerLabCard(p)).join('');
      listEl.querySelectorAll('.tl-card').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.id;
          const prog = programs.find(p => p.id === id);
          if (prog) this.openTriggerLabModal(prog);
        });
      });
    } catch (e) {
      listEl.innerHTML = `<div class="tl-loading"><span>프로그램 목록을 불러오지 못했습니다.</span></div>`;
    }
  },

  createTriggerLabCard(p) {
    const statusMap = {
      '모집중':  { cls: 'tl-status--open',   label: '● 모집중' },
      '모집마감': { cls: 'tl-status--full',   label: '● 마감' },
      '진행중':  { cls: 'tl-status--active',  label: '● 진행중' },
      '완료':    { cls: 'tl-status--closed',  label: '완료' },
    };
    const st = statusMap[p.status] || { cls: 'tl-status--closed', label: p.status };
    const featured = p.is_featured ? 'tl-card--featured' : '';
    const thumbHtml = p.thumbnail_url
      ? `<img src="${p.thumbnail_url}" alt="${p.title}" loading="lazy">`
      : `<div class="tl-thumb-placeholder" style="background:${p.thumbnail_color||'#1C2637'}">
           <span class="tl-thumb-icon">◈</span>
           <span class="tl-thumb-cat">${p.category||'Lab'}</span>
         </div>`;
    const tags = Array.isArray(p.tags) ? p.tags : (p.tags ? p.tags.split(',').map(t=>t.trim()) : []);
    const tagsHtml = tags.slice(0,4).map(t=>`<span class="tl-tag">${t}</span>`).join('');
    const pct = p.max_participants > 0
      ? Math.round((p.current_participants / p.max_participants) * 100) : 0;

    return `
      <div class="tl-card ${featured}" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.title} 프로그램 상세 보기">
        <div class="tl-thumb">${thumbHtml}</div>
        <div class="tl-card-body">
          <div class="tl-card-top">
            <span class="tl-cohort">${p.cohort||'Program'}</span>
            <span class="tl-status-badge ${st.cls}">${st.label}</span>
          </div>
          <div class="tl-card-title">${p.title}</div>
          <div class="tl-card-subtitle">${p.subtitle||''}</div>
          <div class="tl-card-meta">
            ${p.schedule ? `<span class="tl-meta-item">📅 <strong>${p.schedule}</strong></span>` : ''}
            ${p.format   ? `<span class="tl-meta-item">◈ ${p.format}</span>` : ''}
            ${p.price    ? `<span class="tl-meta-item">₩ <strong>${p.price}</strong></span>` : ''}
            ${p.max_participants > 0 ? `<span class="tl-meta-item">참여 <strong>${p.current_participants||0}/${p.max_participants}</strong>명</span>` : ''}
          </div>
          ${tagsHtml ? `<div class="tl-tags">${tagsHtml}</div>` : ''}
        </div>
        <div class="tl-card-cta">→</div>
      </div>`;
  },

  openTriggerLabModal(p) {
    const modal   = document.getElementById('triggerLabModal');
    const content = document.getElementById('triggerLabModalContent');
    if (!modal || !content) return;

    // coaches 파싱
    let coaches = [];
    try { coaches = typeof p.coaches === 'string' ? JSON.parse(p.coaches) : (p.coaches || []); } catch(e){}

    // thumb
    const thumbHtml = p.thumbnail_url
      ? `<img src="${p.thumbnail_url}" alt="${p.title}">`
      : `<div class="tl-modal-thumb-placeholder" style="background:${p.thumbnail_color||'#1C2637'}">
           <span class="tl-modal-thumb-icon">◈</span>
         </div>`;

    // participants bar
    const cur = p.current_participants || 0;
    const max = p.max_participants || 0;
    const pct = max > 0 ? Math.round((cur / max) * 100) : 0;

    // status badge
    const statusMap = { '모집중':'tl-status--open','모집마감':'tl-status--full','진행중':'tl-status--active','완료':'tl-status--closed' };
    const stCls = statusMap[p.status] || 'tl-status--closed';

    // tags
    const tags = Array.isArray(p.tags) ? p.tags : (p.tags ? p.tags.split(',').map(t=>t.trim()) : []);

    // coaches html
    const coachesHtml = coaches.length > 0
      ? coaches.map(c => {
          const avatarHtml = c.avatar
            ? `<img class="tl-coach-avatar tl-coach-avatar--img" src="${c.avatar}" alt="${c.name||'코치'}" loading="lazy">`
            : `<div class="tl-coach-avatar">${(c.name||'?').charAt(0)}</div>`;
          return `
            <div class="tl-coach">
              ${avatarHtml}
              <div class="tl-coach-info">
                <div class="tl-coach-name">${c.name||''}</div>
                <div class="tl-coach-role">${c.role||''}</div>
                ${c.note ? `<div class="tl-coach-note">${c.note}</div>` : ''}
              </div>
            </div>`;
        }).join('')
      : '<p style="color:var(--mid-gray);font-size:.9rem">코칭진 정보 준비 중입니다.</p>';

    const applySection = p.apply_url ? `
      <div class="tl-modal-section">
        <div class="tl-modal-cta">
          <a href="${p.apply_url}" target="_blank" rel="noopener" class="btn-cta-primary">
            신청하기 →${p.apply_deadline ? `<span style="font-size:.72rem;font-weight:400;opacity:.7;margin-left:.5rem"> · 마감 ${p.apply_deadline}</span>` : ''}
          </a>
          <button class="btn-cta-secondary" onclick="document.getElementById('triggerLabModal').style.display='none'">닫기</button>
        </div>
      </div>` : '';

    content.innerHTML = `
      <div class="tl-modal-inner">
        <div class="tl-modal-hero">
          <div class="tl-modal-thumb">${thumbHtml}</div>
          <div class="tl-modal-meta">
            <div class="tl-modal-cohort">${p.cohort||'Program'} · ${p.category||''}</div>
            <div class="tl-modal-title">${p.title}</div>
            <div class="tl-modal-subtitle">${p.subtitle||''}</div>
            <div class="tl-modal-badges">
              <span class="tl-status-badge ${stCls}">${p.status||''}</span>
              ${tags.slice(0,5).map(t=>`<span class="tl-tag">${t}</span>`).join('')}
            </div>
          </div>
        </div>
        <div class="tl-modal-body">
          <!-- 프로그램 정보 -->
          <div class="tl-modal-section">
            <div class="tl-modal-section-title">프로그램 개요</div>
            <div class="tl-info-grid">
              ${p.schedule       ? `<div class="tl-info-item"><span class="tl-info-label">일정</span><span class="tl-info-value">${p.schedule}</span></div>` : ''}
              ${p.duration       ? `<div class="tl-info-item"><span class="tl-info-label">기간</span><span class="tl-info-value">${p.duration}</span></div>` : ''}
              ${p.format         ? `<div class="tl-info-item"><span class="tl-info-label">형식</span><span class="tl-info-value">${p.format}</span></div>` : ''}
              ${p.price          ? `<div class="tl-info-item"><span class="tl-info-label">참가비</span><span class="tl-info-value">${p.price}</span></div>` : ''}
              ${p.target         ? `<div class="tl-info-item"><span class="tl-info-label">대상</span><span class="tl-info-value">${p.target}</span></div>` : ''}
              ${max > 0          ? `<div class="tl-info-item"><span class="tl-info-label">모집 인원</span><span class="tl-info-value">${cur} / ${max}명</span></div>` : ''}
            </div>
            ${max > 0 ? `
            <div class="tl-participants-bar">
              <span class="tl-prog-label">현재 ${cur}명 신청</span>
              <div class="tl-prog-track"><div class="tl-prog-fill" style="width:${pct}%"></div></div>
              <span class="tl-prog-label">${max}명 정원 · 잔여 ${Math.max(0,max-cur)}석</span>
            </div>` : ''}
          </div>
          <!-- 상세 설명 -->
          ${p.description ? `
          <div class="tl-modal-section">
            <div class="tl-modal-section-title">프로그램 소개</div>
            <div class="tl-modal-text">${p.description}</div>
          </div>` : ''}
          <!-- 커리큘럼 -->
          ${p.curriculum ? `
          <div class="tl-modal-section">
            <div class="tl-modal-section-title">커리큘럼</div>
            <div class="tl-modal-text">${p.curriculum}</div>
          </div>` : ''}
          <!-- 코칭진 -->
          <div class="tl-modal-section">
            <div class="tl-modal-section-title">코칭진</div>
            <div class="tl-coaches-list">${coachesHtml}</div>
          </div>
          <!-- 신청 CTA -->
          ${applySection}
        </div>
      </div>`;

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    const closeBtn = document.getElementById('triggerLabModalClose');
    const closeModal = () => {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    };
    if (closeBtn) closeBtn.onclick = closeModal;
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); }, { once: true });
  },

  /* ─────────────────────────────────────────────
     NEWSLETTER SUBSCRIPTION
  ───────────────────────────────────────────── */
  initNewsletter() {
    const form    = document.getElementById('newsletterForm');
    const success = document.getElementById('nlSuccess');
    const errEl   = document.getElementById('nlError');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('nlEmail')?.value.trim();
      const name  = document.getElementById('nlName')?.value.trim() || '';

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (errEl) { errEl.textContent = '올바른 이메일 주소를 입력해주세요.'; errEl.style.display = 'block'; }
        return;
      }

      const submitBtn = form.querySelector('.nl-submit');
      if (submitBtn) { submitBtn.textContent = '신청 중…'; submitBtn.disabled = true; }
      if (errEl) errEl.style.display = 'none';

      try {
        // 중복 확인
        const check = await this.apiFetch(`tables/pe_newsletter_subscribers?search=${encodeURIComponent(email)}`);
        const checkJson = await check.json();
        const existing = (checkJson.data || []).find(r => r.email === email && r.status === 'active');
        if (existing) {
          if (errEl) { errEl.textContent = '이미 구독 중인 이메일입니다.'; errEl.style.display = 'block'; }
          if (submitBtn) { submitBtn.textContent = '구독 신청하기 →'; submitBtn.disabled = false; }
          return;
        }

        // 구독 등록
        await this.apiFetch('tables/pe_newsletter_subscribers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email, name, source: 'footer',
            status: 'active',
            subscribed_at: new Date().toISOString()
          })
        });

        form.style.opacity = '0';
        form.style.transition = 'opacity .3s ease';
        setTimeout(() => {
          form.style.display = 'none';
          if (success) success.style.display = 'flex';
        }, 300);

      } catch(err) {
        if (errEl) { errEl.textContent = '오류가 발생했습니다. 잠시 후 다시 시도해주세요.'; errEl.style.display = 'block'; }
        if (submitBtn) { submitBtn.textContent = '구독 신청하기 →'; submitBtn.disabled = false; }
      }
    });
  },

};
