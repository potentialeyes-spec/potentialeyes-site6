/* ═══════════════════════════════════════════════════
   potential.eyes — admin.js  (v2)
   Storyteller Admin: login, drafts, stories, pilots,
                      members, admin accounts
   Uses REST Table API: tables/admin_accounts, pe_drafts,
                        pe_stories, pe_pilots, pe_members
   ═══════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => AdminApp.init());

const AdminApp = {

  /* ─── STATE ─── */
  state: {
    currentUser: null,
    activeTab: 'drafts',
    draftFilter: 'all',
    memberFilter: 'all',
    editingStoryId: null,
    editingDraftId: null
  },

  /* ─── API helpers ─── */
  // ★ Genspark 배포 환경에서 tables/ API 는 반드시 순수 상대경로로만 동작.
  //   origin + '/tables/' 처럼 절대경로 사용 시 Genspark 라우터가 가로채서
  //   NOT_FOUND HTML 을 반환 → JSON 파싱 실패 오류 발생.
  async api(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body) opts.body = JSON.stringify(body);
    // 항상 상대경로 그대로 사용 (절대경로 변환 없음)
    const res = await fetch(path, opts);
    if (res.status === 204) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text();
      throw new Error('서버 응답 오류 (JSON 아님): ' + text.slice(0, 80));
    }
    return res.json();
  },

  /* ─────────────────────────────────────────────
     INIT
  ───────────────────────────────────────────── */
  init() {
    this.checkAuth();
    this.initLogin();
    this.initSidebar();
    this.initPreviewBtn();
    this.initLogout();
  },

  /* ─────────────────────────────────────────────
     AUTH & LOGIN
  ───────────────────────────────────────────── */
  checkAuth() {
    const sessionUser = sessionStorage.getItem('pe_admin_user');
    if (sessionUser) {
      this.state.currentUser = JSON.parse(sessionUser);
      this.showAdmin();
    } else {
      this.showLogin();
    }
  },

  initLogin() {
    const form = document.getElementById('loginForm');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleLogin();
    });
  },

  async handleLogin() {
    const username = document.getElementById('loginId').value.trim();
    const password = document.getElementById('loginPw').value.trim();

    if (!username || !password) {
      this.showLoginError('아이디와 비밀번호를 입력하세요.');
      return;
    }

    // ── 마스터 계정 하드코딩 fallback (API 불가 환경 대비) ──
    const MASTER = { username: 'pemaster', password: 'pe2006master!@', name: 'PE Master', role: 'master', status: 'active', id: 'master-local' };
    if (username === MASTER.username && password === MASTER.password) {
      this.state.currentUser = MASTER;
      sessionStorage.setItem('pe_admin_user', JSON.stringify(MASTER));
      this.showAdmin();
      return;
    }

    try {
      // DB 계정 조회
      const res = await this.api('GET', 'tables/admin_accounts?limit=100');
      const accounts = res?.data || [];

      const account = accounts.find(a =>
        a.username === username && a.password === password && a.status === 'active'
      );

      if (!account) {
        this.showLoginError('아이디 또는 비밀번호가 일치하지 않습니다.');
        return;
      }

      // last_login 업데이트 (실패해도 로그인은 진행)
      try {
        await this.api('PATCH', `tables/admin_accounts/${account.id}`, { last_login: Date.now() });
      } catch(_) {}

      this.state.currentUser = account;
      sessionStorage.setItem('pe_admin_user', JSON.stringify(account));
      this.showAdmin();

    } catch(e) {
      // API 오류 시에도 마스터 계정이라면 이미 위에서 통과됨
      this.showLoginError('로그인 중 오류가 발생했습니다: ' + e.message);
    }
  },

  showLoginError(msg) {
    const errorEl = document.getElementById('loginError');
    errorEl.textContent = msg;
    errorEl.style.display = 'block';
  },

  showLogin() {
    document.getElementById('adminLogin').style.display = 'flex';
    document.getElementById('adminTopbar').style.display = 'none';
    document.getElementById('adminLayout').style.display = 'none';
  },

  showAdmin() {
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminTopbar').style.display = 'block';
    document.getElementById('adminLayout').style.display = 'flex';

    // Update user name
    const userNameEl = document.getElementById('adminUserName');
    if (userNameEl && this.state.currentUser) {
      userNameEl.textContent = `◎ ${this.state.currentUser.name || this.state.currentUser.username}`;
    }

    // Show master-only menu
    if (this.state.currentUser && this.state.currentUser.role === 'master') {
      const accountsMenu = document.querySelector('.anav-item--master');
      if (accountsMenu) accountsMenu.style.display = 'flex';
    }

    // Load initial tab
    this.loadDrafts();
    this.initStoryEditor();
    this.initDraftReview();
  },

  initLogout() {
    const btn = document.getElementById('logoutBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      sessionStorage.removeItem('pe_admin_user');
      this.state.currentUser = null;
      location.reload();
    });
  },

  /* ─────────────────────────────────────────────
     SIDEBAR TABS
  ───────────────────────────────────────────── */
  initSidebar() {
    document.querySelectorAll('.anav-item[data-tab]').forEach(item => {
      item.addEventListener('click', e => {
        e.preventDefault();
        const tab = item.dataset.tab;
        this.switchTab(tab);
      });
    });
  },

  switchTab(tab) {
    this.state.activeTab = tab;

    // Update nav
    document.querySelectorAll('.anav-item[data-tab]').forEach(item => {
      item.classList.toggle('anav-item--active', item.dataset.tab === tab);
    });

    // Show/hide tabs
    document.querySelectorAll('.admin-tab').forEach(el => {
      el.style.display = el.id === `tab-${tab}` ? 'block' : 'none';
    });

    // Load data
    if (tab === 'drafts')      this.loadDrafts();
    if (tab === 'stories')     this.loadStories();
    if (tab === 'pilots')      this.loadPilots();
    if (tab === 'members')     this.loadMembers();
    if (tab === 'accounts')    this.loadAccounts();
    if (tab === 'programs')    this.loadPrograms();
    if (tab === 'newsletter')  this.loadNewsletter();
  },

  /* ─────────────────────────────────────────────
     PREVIEW BTN
  ───────────────────────────────────────────── */
  initPreviewBtn() {
    const btn = document.getElementById('previewBtn');
    if (btn) btn.addEventListener('click', () => window.open('index.html', '_blank'));
  },

  /* ─────────────────────────────────────────────
     DRAFTS TAB
  ───────────────────────────────────────────── */
  async loadDrafts(filter = this.state.draftFilter) {
    const tbody = document.getElementById('draftsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">불러오는 중…</td></tr>';

    try {
      const res = await this.api('GET', 'tables/pe_drafts?limit=100&sort=submitted_at');
      const rows = res.data || [];
      const filtered = filter === 'all' ? rows : rows.filter(r => r.status === filter);

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">초안이 없습니다.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(d => {
        const date = d.submitted_at ? new Date(d.submitted_at).toLocaleDateString('ko-KR') : (d.created_at ? new Date(d.created_at).toLocaleDateString('ko-KR') : '—');
        const excerpt = (d.possibility || '').slice(0, 40) + ((d.possibility || '').length > 40 ? '…' : '');
        const contact = [d.linkedin, d.sns].filter(Boolean).join(' / ') || '—';
        const statusClass = {
          pending:   'status-badge--warn',
          in_review: 'status-badge--info',
          published: 'status-badge--ok',
          rejected:  'status-badge--err'
        }[d.status] || 'status-badge--warn';
        const statusLabel = {
          pending: '검토 대기', in_review: '검토 중',
          published: '게재 완료', rejected: '반려'
        }[d.status] || d.status || '검토 대기';

        return `<tr>
          <td>${date}</td>
          <td><span class="domain-badge">${d.domain || '—'}</span></td>
          <td class="draft-excerpt">${excerpt || '(내용 없음)'}</td>
          <td class="draft-contact">${contact}</td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td>
            <button class="adm-action-btn" onclick="AdminApp.openDraftReview('${d.id}')">검토 →</button>
          </td>
        </tr>`;
      }).join('');
    } catch(e) {
      tbody.innerHTML = `<tr class="admin-loading-row"><td colspan="6">오류: ${e.message}</td></tr>`;
    }

    // Filter bar
    document.querySelectorAll('#tab-drafts .adm-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tab-drafts .adm-filter').forEach(b => b.classList.remove('adm-filter--active'));
        btn.classList.add('adm-filter--active');
        this.state.draftFilter = btn.dataset.filter;
        this.loadDrafts(this.state.draftFilter);
      });
    });
  },

  /* ─── Draft Review Modal ─── */
  initDraftReview() {
    const closeBtn = document.getElementById('draftReviewClose');
    const overlay  = document.getElementById('draftReviewModal');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal('draftReviewModal'));
    if (overlay)  overlay.addEventListener('click', e => { if (e.target === overlay) this.closeModal('draftReviewModal'); });
  },

  async openDraftReview(draftId) {
    const modal = document.getElementById('draftReviewModal');
    const titleEl = document.getElementById('drTitle');
    const content = document.getElementById('drContent');
    if (!modal || !content) return;

    this.state.editingDraftId = draftId;
    content.innerHTML = '<div class="admin-loading-row">불러오는 중…</div>';
    this.openModal('draftReviewModal');

    try {
      const d = await this.api('GET', `tables/pe_drafts/${draftId}`);
      if (titleEl) titleEl.textContent = (d.pilot_name || '고객 초안 검토');

      const date = d.submitted_at ? new Date(d.submitted_at).toLocaleDateString('ko-KR') : (d.created_at ? new Date(d.created_at).toLocaleDateString('ko-KR') : '—');

      content.innerHTML = `
        <div class="dr-info-grid">
          <div class="dr-info-item">
            <div class="dr-info-label">제출일</div>
            <div class="dr-info-val">${date}</div>
          </div>
          <div class="dr-info-item">
            <div class="dr-info-label">도메인</div>
            <div class="dr-info-val"><span class="domain-badge">${d.domain || '—'}</span></div>
          </div>
          <div class="dr-info-item">
            <div class="dr-info-label">상태 변경</div>
            <div class="dr-info-val">
              <select class="mform-input mform-select" id="drStatusSelect" style="width:auto;font-size:.8rem">
                <option value="pending"   ${d.status==='pending'   ? 'selected':''}>검토 대기</option>
                <option value="in_review" ${d.status==='in_review' ? 'selected':''}>검토 중</option>
                <option value="published" ${d.status==='published' ? 'selected':''}>게재 완료</option>
                <option value="rejected"  ${d.status==='rejected'  ? 'selected':''}>반려</option>
              </select>
              <button class="adm-action-btn" style="margin-left:.5rem" onclick="AdminApp.updateDraftStatus('${d.id}')">저장</button>
            </div>
          </div>
        </div>

        <div class="dr-section">
          <div class="dr-section-title">◈ 가능성 확신</div>
          <div class="dr-section-body">${(d.possibility || '').replace(/\n/g,'<br>') || '—'}</div>
        </div>

        <div class="dr-section">
          <div class="dr-section-title">◈ 타이밍 근거</div>
          <div class="dr-section-body">${d.timing || '—'}</div>
        </div>

        ${d.link ? `<div class="dr-section">
          <div class="dr-section-title">◈ 근거 자료 링크</div>
          <div class="dr-section-body"><a href="${d.link}" target="_blank" rel="noopener">${d.link}</a></div>
        </div>` : ''}

        ${(d.linkedin || d.sns) ? `<div class="dr-section">
          <div class="dr-section-title">◈ SNS 프로필</div>
          <div class="dr-section-body">
            ${d.linkedin ? `LinkedIn: <a href="${d.linkedin}" target="_blank" rel="noopener">${d.linkedin}</a><br>` : ''}
            ${d.sns ? `Instagram/SNS: <a href="${d.sns}" target="_blank" rel="noopener">${d.sns}</a>` : ''}
          </div>
        </div>` : ''}

        ${d.pilot_name ? `<div class="dr-section">
          <div class="dr-section-title">◈ 선택된 가능성 이름</div>
          <div class="dr-section-body"><strong>${d.pilot_name}</strong></div>
        </div>` : ''}

        ${d.generated_story ? `<div class="dr-section">
          <div class="dr-section-title">◈ 고객 생성 스토리 초안 (${d.story_format || '—'})</div>
          <div class="dr-section-body story-draft-preview">${(d.generated_story || '').replace(/\n/g,'<br>')}</div>
        </div>` : ''}

        ${d.hypothesis ? `<div class="dr-section">
          <div class="dr-section-title">◈ 파일럿 가설</div>
          <div class="dr-section-body">${d.hypothesis}</div>
        </div>` : ''}
      `;

      // "이 초안으로 스토리 작성" 버튼
      const toStoryBtn = document.getElementById('drToStoryBtn');
      if (toStoryBtn) {
        toStoryBtn.onclick = () => {
          this.closeModal('draftReviewModal');
          this.switchTab('stories');
          this.openNewStoryFromDraft(d);
        };
      }

    } catch(e) {
      content.innerHTML = `<div class="admin-loading-row">오류: ${e.message}</div>`;
    }
  },

  async updateDraftStatus(draftId) {
    const sel = document.getElementById('drStatusSelect');
    if (!sel) return;
    const status = sel.value;
    try {
      await this.api('PATCH', `tables/pe_drafts/${draftId}`, { status });
      this.showToast('상태가 업데이트됐습니다.');
      this.loadDrafts();
    } catch(e) {
      this.showToast('오류: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     STORIES TAB
  ───────────────────────────────────────────── */
  async loadStories() {
    const list = document.getElementById('storyList');
    if (!list) return;
    list.innerHTML = '<div class="admin-loading-row">스토리를 불러오는 중…</div>';

    try {
      const res = await this.api('GET', 'tables/pe_stories?limit=100&sort=publish_date');
      const rows = res.data || [];

      if (rows.length === 0) {
        list.innerHTML = '<div class="admin-loading-row">게재된 스토리가 없습니다. 새 스토리를 작성하세요.</div>';
      } else {
        list.innerHTML = rows.map(s => `
          <div class="admin-story-card">
            ${s.thumbnail ? `<div class="asc-thumbnail"><img src="${s.thumbnail}" alt="${s.title || '썸네일'}"></div>` : ''}
            <div class="asc-content">
              <div class="asc-meta">
                <span class="fmt-badge fmt-badge--${s.format}">${{essay:'에세이',article:'아티클',sns:'SNS'}[s.format] || s.format}</span>
                <span class="asc-status ${s.status==='published'?'status-badge--ok':'status-badge--warn'}">${s.status==='published'?'게재':'초안'}</span>
                <span class="asc-date">${s.publish_date ? new Date(s.publish_date).toLocaleDateString('ko-KR') : (s.created_at ? new Date(s.created_at).toLocaleDateString('ko-KR') : '—')}</span>
              </div>
              <div class="asc-title">${s.title || '(제목 없음)'}</div>
              <div class="asc-author">${s.author || ''}</div>
              <div class="asc-actions">
                <button class="adm-action-btn" onclick="AdminApp.openStoryEditor('${s.id}')">수정</button>
                <button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.deleteStory('${s.id}')">삭제</button>
              </div>
            </div>
          </div>
        `).join('');
      }
    } catch(e) {
      list.innerHTML = `<div class="admin-loading-row">오류: ${e.message}</div>`;
    }

    const newBtn = document.getElementById('newStoryBtn');
    if (newBtn) newBtn.onclick = () => this.openStoryEditor(null);
  },

  openNewStoryFromDraft(draft) {
    const d = draft;
    this.state.editingStoryId = null;
    this.state.editingDraftId = d.id;

    const titleEl = document.getElementById('sedTitle');
    if (titleEl) titleEl.textContent = '초안으로 스토리 작성';

    document.getElementById('sedId').value = '';
    document.getElementById('sedStoryTitle').value = d.pilot_name || '';
    document.getElementById('sedExcerpt').value = '';
    document.getElementById('sedBody').value = d.generated_story || '';
    document.getElementById('sedFormat').value = d.story_format || 'essay';
    document.getElementById('sedAuthor').value = '';
    document.getElementById('sedOutcome').value = '';
    document.getElementById('sedPilotRef').value = '';
    document.getElementById('sedStatus').value = 'draft';
    document.getElementById('sedSaveStatus').textContent = '';

    this.openModal('storyEditorModal');
  },

  async openStoryEditor(storyId) {
    this.state.editingStoryId = storyId;
    const titleEl = document.getElementById('sedTitle');
    if (titleEl) titleEl.textContent = storyId ? '스토리 수정' : '새 스토리 작성';

    document.getElementById('sedId').value = storyId || '';
    document.getElementById('sedSaveStatus').textContent = '';

    if (storyId) {
      try {
        const s = await this.api('GET', `tables/pe_stories/${storyId}`);
        document.getElementById('sedStoryTitle').value = s.title || '';
        document.getElementById('sedFormat').value = s.format || 'essay';
        document.getElementById('sedExcerpt').value = s.excerpt || '';
        document.getElementById('sedBody').value = s.body || '';
        document.getElementById('sedAuthor').value = s.author || '';
        document.getElementById('sedOutcome').value = s.outcome || '';
        document.getElementById('sedPilotRef').value = s.pilot_ref || '';
        document.getElementById('sedStatus').value = s.status || 'draft';
        document.getElementById('sedThumbnail').value = s.thumbnail || '';
        
        // Show thumbnail preview if exists
        if (s.thumbnail) {
          this.showImagePreview(s.thumbnail);
        } else {
          this.hideImagePreview();
        }
      } catch(e) {
        this.showToast('스토리 로드 실패: ' + e.message);
        return;
      }
    } else {
      ['sedStoryTitle','sedExcerpt','sedBody','sedAuthor','sedOutcome','sedPilotRef','sedThumbnail'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      document.getElementById('sedFormat').value = 'essay';
      document.getElementById('sedStatus').value = 'draft';
      this.hideImagePreview();
      
      // Clear file input
      const fileInput = document.getElementById('sedImageFile');
      if (fileInput) fileInput.value = '';
    }

    this.openModal('storyEditorModal');
  },

  initStoryEditor() {
    const closeBtn   = document.getElementById('storyEditorClose');
    const cancelBtn  = document.getElementById('sedCancelBtn');
    const saveBtn    = document.getElementById('sedSaveBtn');
    const overlay    = document.getElementById('storyEditorModal');
    const uploadBtn  = document.getElementById('sedUploadBtn');
    const imageFile  = document.getElementById('sedImageFile');
    const thumbnail  = document.getElementById('sedThumbnail');
    const removeBtn  = document.getElementById('sedRemoveImage');

    if (closeBtn)  closeBtn.addEventListener('click', () => this.closeModal('storyEditorModal'));
    if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeModal('storyEditorModal'));
    if (overlay)   overlay.addEventListener('click', e => { if (e.target === overlay) this.closeModal('storyEditorModal'); });
    if (saveBtn)   saveBtn.addEventListener('click', () => this.saveStory());

    // Image upload
    if (uploadBtn) {
      uploadBtn.addEventListener('click', () => {
        if (imageFile) imageFile.click();
      });
    }

    if (imageFile) {
      imageFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) this.handleImageUpload(file);
      });
    }

    // Thumbnail URL input change
    if (thumbnail) {
      thumbnail.addEventListener('input', () => {
        const url = thumbnail.value.trim();
        if (url) this.showImagePreview(url);
        else this.hideImagePreview();
      });
    }

    // Remove image
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        if (thumbnail) thumbnail.value = '';
        if (imageFile) imageFile.value = '';
        this.hideImagePreview();
      });
    }
  },

  async handleImageUpload(file) {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      this.showToast('이미지 파일만 업로드 가능합니다.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      this.showToast('이미지 크기는 5MB 이하여야 합니다.');
      return;
    }

    this.showToast('이미지 업로드 중...');

    try {
      // Convert to base64 data URL
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const thumbnailInput = document.getElementById('sedThumbnail');
        if (thumbnailInput) {
          thumbnailInput.value = dataUrl;
          this.showImagePreview(dataUrl);
        }
        this.showToast('이미지가 업로드되었습니다.');
      };
      reader.onerror = () => {
        this.showToast('이미지 읽기 실패');
      };
      reader.readAsDataURL(file);
    } catch(e) {
      this.showToast('업로드 실패: ' + e.message);
    }
  },

  showImagePreview(url) {
    const preview = document.getElementById('sedImagePreview');
    const img = document.getElementById('sedPreviewImg');
    if (preview && img) {
      img.src = url;
      preview.style.display = 'block';
    }
  },

  hideImagePreview() {
    const preview = document.getElementById('sedImagePreview');
    if (preview) preview.style.display = 'none';
  },

  async saveStory() {
    const id      = document.getElementById('sedId').value;
    const title   = document.getElementById('sedStoryTitle').value.trim();
    const format  = document.getElementById('sedFormat').value;
    const excerpt = document.getElementById('sedExcerpt').value.trim();
    const body    = document.getElementById('sedBody').value.trim();
    const author  = document.getElementById('sedAuthor').value.trim();
    const outcome = document.getElementById('sedOutcome').value.trim();
    const pilotRef= document.getElementById('sedPilotRef').value.trim();
    const status  = document.getElementById('sedStatus').value;
    const thumbnail = document.getElementById('sedThumbnail').value.trim();
    const statusEl= document.getElementById('sedSaveStatus');

    if (!title || !body) {
      statusEl.textContent = '제목과 본문을 입력해주세요.';
      statusEl.style.color = 'var(--rust)';
      return;
    }

    const payload = {
      title, format, excerpt, body, author, outcome,
      pilot_ref: pilotRef, status, thumbnail,
      publish_date: status === 'published' ? new Date().toISOString() : null,
      draft_id: this.state.editingDraftId || ''
    };

    statusEl.textContent = '저장 중…';
    statusEl.style.color = 'var(--mid-gray)';

    try {
      if (id) {
        await this.api('PUT', `tables/pe_stories/${id}`, payload);
      } else {
        await this.api('POST', 'tables/pe_stories', payload);
      }

      // If from draft, update draft status to published
      if (this.state.editingDraftId && status === 'published') {
        await this.api('PATCH', `tables/pe_drafts/${this.state.editingDraftId}`, { status: 'published' });
      }

      statusEl.textContent = '✓ 저장 완료';
      statusEl.style.color = 'var(--dark-green)';

      // 게시 상태일 때 뉴스레터 발송
      if (status === 'published') {
        this.showToast('스토리가 게재됐습니다 ◎ 뉴스레터 발송 준비 중…');
        await this.sendNewsletter({ title, excerpt, thumbnail });
      } else {
        this.showToast('초안이 저장됐습니다.');
      }

      setTimeout(() => {
        this.closeModal('storyEditorModal');
        this.loadStories();
        this.state.editingDraftId = null;
      }, 800);

    } catch(e) {
      statusEl.textContent = '오류: ' + e.message;
      statusEl.style.color = 'var(--rust)';
    }
  },

  /* ─────────────────────────────────────────────
     NEWSLETTER SEND (게시 시 자동 발송 기록)
  ───────────────────────────────────────────── */
  async sendNewsletter({ title, excerpt, thumbnail }) {
    try {
      // 활성 구독자 목록 조회
      const res = await this.api('GET', 'tables/pe_newsletter_subscribers?limit=500');
      const subscribers = (res.data || []).filter(s => s.status === 'active');

      if (subscribers.length === 0) {
        this.showToast('구독자가 없어 뉴스레터 발송을 건너뜁니다.');
        return;
      }

      // 발송 기록 저장 (실제 이메일 발송 서버 없으므로 발송 내역 테이블에 기록)
      const record = {
        subject: `[가능성에 반응하는 사람들의 이야기] ${title}`,
        story_title: title,
        story_excerpt: excerpt || '',
        thumbnail: thumbnail || '',
        recipient_count: subscribers.length,
        sent_at: new Date().toISOString(),
        status: 'sent'
      };

      // pe_newsletter_sends 테이블에 발송 기록 저장
      await fetch('tables/pe_newsletter_sends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });

      // 어드민 UI에 발송 결과 표시
      this.showToast(`뉴스레터가 ${subscribers.length}명에게 발송 예약됐습니다 ◎`);

    } catch(e) {
      // 발송 실패해도 스토리 게시는 유지
      this.showToast('뉴스레터 발송 기록 중 오류가 발생했습니다: ' + e.message);
    }
  },

  async deleteStory(storyId) {
    if (!confirm('이 스토리를 삭제하시겠습니까?')) return;
    try {
      await this.api('DELETE', `tables/pe_stories/${storyId}`);
      this.showToast('스토리가 삭제됐습니다.');
      this.loadStories();
    } catch(e) {
      this.showToast('삭제 실패: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     PILOTS TAB
  ───────────────────────────────────────────── */
  async loadPilots() {
    const tbody = document.getElementById('pilotsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="7">불러오는 중…</td></tr>';

    try {
      const res = await this.api('GET', 'tables/pe_pilots?limit=100');
      const rows = res.data || [];

      if (rows.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="7">등록된 파일럿이 없습니다.</td></tr>';
      } else {
        tbody.innerHTML = rows.map(p => {
          const date = p.date || (p.created_at ? new Date(p.created_at).toLocaleDateString('ko-KR') : '—');
          const statusClass = {ACTIVE:'status-badge--info', VERIFIED:'status-badge--ok', CLOSED:'', PENDING:'status-badge--warn'}[p.status] || '';
          const pilotStatus = p.pilot_status || 'Waiting';
          const pilotStatusClass = {Waiting:'status-badge--waiting', Reacting:'status-badge--reacting', Opportunity:'status-badge--opportunity'}[pilotStatus] || '';
          const hasCardNews = p.card_news_url
            ? `<span class="status-badge status-badge--ok" style="font-size:.58rem">◎ 카드뉴스</span>`
            : `<span style="color:var(--cool-gray);font-family:var(--font-mono);font-size:.62rem">—</span>`;
          const pubIcon = p.published === false ? '🔒' : '🌐';
          return `<tr>
            <td>${date}</td>
            <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${p.title || '—'}</td>
            <td><span class="domain-badge">${p.domain || p.domain_key || '—'}</span></td>
            <td>${hasCardNews}</td>
            <td><span class="status-badge ${statusClass}">${pubIcon} ${p.status || 'PENDING'}</span></td>
            <td><span class="status-badge ${pilotStatusClass}">${pilotStatus}</span></td>
            <td>
              <button class="adm-action-btn" onclick="AdminApp.openPilotEditor('${p.id}')">수정</button>
              <button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.deletePilot('${p.id}')">삭제</button>
            </td>
          </tr>`;
        }).join('');
      }
    } catch(e) {
      tbody.innerHTML = `<tr class="admin-loading-row"><td colspan="7">오류: ${e.message}</td></tr>`;
    }

    const newBtn = document.getElementById('newPilotBtn');
    if (newBtn) newBtn.onclick = () => this.openPilotEditor(null);
  },

  async openPilotEditor(pilotId) {
    // 필드 초기화
    document.getElementById('pilotEdId').value = '';
    document.getElementById('pilotEdTitle').textContent = pilotId ? '파일럿 수정' : '새 파일럿 등록';
    document.getElementById('pilotEdCardNewsUrl').value = '';
    document.getElementById('pilotEdCardNewsThumbnail').value = '';
    document.getElementById('pilotEdThumbnail').value = '';
    document.getElementById('pilotEdName').value = '';
    document.getElementById('pilotEdSubtitle').value = '';
    document.getElementById('pilotEdExcerpt').value = '';
    document.getElementById('pilotEdDomain').value = 'business';
    document.getElementById('pilotEdStatus').value = 'ACTIVE';
    document.getElementById('pilotEdPilotStatus').value = 'Waiting';
    document.getElementById('pilotEdDate').value = new Date().toISOString().slice(0,10);
    document.getElementById('pilotEdParticipantCount').value = '0';
    document.getElementById('pilotEdDuration').value = '';
    document.getElementById('pilotEdFormat').value = '';
    document.getElementById('pilotEdColorClass').value = 'book-cover--ink';
    document.getElementById('pilotEdHypothesis').value = '';
    document.getElementById('pilotEdOutcome').value = '';
    document.getElementById('pilotEdFeatured').checked = false;
    document.getElementById('pilotEdPublished').checked = true;
    document.getElementById('pilotEdSaveStatus').textContent = '';
    document.getElementById('pilotEdThumbPreview').style.display = 'none';
    const catEl = document.getElementById('pilotEdCategory');
    if (catEl) catEl.value = '';

    // 기존 파일럿 데이터 로드
    if (pilotId) {
      try {
        const p = await this.api('GET', `tables/pe_pilots/${pilotId}`);
        document.getElementById('pilotEdId').value = p.id || '';
        document.getElementById('pilotEdCardNewsUrl').value = p.card_news_url || '';
        document.getElementById('pilotEdCardNewsThumbnail').value = p.card_news_thumbnail || '';
        document.getElementById('pilotEdThumbnail').value = p.thumbnail || '';
        document.getElementById('pilotEdName').value = p.title || '';
        document.getElementById('pilotEdSubtitle').value = p.subtitle || '';
        document.getElementById('pilotEdExcerpt').value = p.excerpt || '';
        document.getElementById('pilotEdDomain').value = p.domain_key || p.domain || 'business';
        document.getElementById('pilotEdStatus').value = p.status || 'ACTIVE';
        document.getElementById('pilotEdPilotStatus').value = p.pilot_status || 'Waiting';
        document.getElementById('pilotEdDate').value = p.date || new Date().toISOString().slice(0,10);
        document.getElementById('pilotEdParticipantCount').value = p.participant_count || 0;
        document.getElementById('pilotEdDuration').value = p.pilot_duration || '';
        document.getElementById('pilotEdFormat').value = p.pilot_format || '';
        document.getElementById('pilotEdColorClass').value = p.color_class || 'book-cover--ink';
        document.getElementById('pilotEdHypothesis').value = p.hypothesis || '';
        document.getElementById('pilotEdOutcome').value = p.outcome || '';
        document.getElementById('pilotEdFeatured').checked = !!p.is_featured;
        document.getElementById('pilotEdPublished').checked = p.published !== false;
        const catEl2 = document.getElementById('pilotEdCategory');
        if (catEl2) catEl2.value = p.category || '';

        // 썸네일 미리보기
        const thumbUrl = p.card_news_thumbnail || p.thumbnail || '';
        if (thumbUrl) {
          const prev = document.getElementById('pilotEdThumbPreview');
          const img  = document.getElementById('pilotEdThumbImg');
          img.src = thumbUrl;
          prev.style.display = 'block';
        }
      } catch(e) {
        this.showToast('파일럿 데이터를 불러오지 못했습니다.');
      }
    }

    // 썸네일 URL 변경 시 미리보기 갱신
    const thumbInput = document.getElementById('pilotEdCardNewsThumbnail');
    if (thumbInput) {
      thumbInput.oninput = () => {
        const url = thumbInput.value.trim();
        const prev = document.getElementById('pilotEdThumbPreview');
        const img  = document.getElementById('pilotEdThumbImg');
        if (url) { if (img) img.src = url; if (prev) prev.style.display = 'block'; }
        else { if (prev) prev.style.display = 'none'; }
      };
    }

    this.openModal('pilotEditorModal');
    this.initPilotThumbUpload();

    // 저장 버튼
    document.getElementById('pilotEdSaveBtn').onclick = () => this.savePilot();
    document.getElementById('pilotEdCancelBtn').onclick = () => this.closeModal('pilotEditorModal');
    document.getElementById('pilotEditorClose').onclick  = () => this.closeModal('pilotEditorModal');
  },

  initPilotThumbUpload() {
    const uploadBtn  = document.getElementById('pilotThumbUploadBtn');
    const fileInput  = document.getElementById('pilotThumbFile');
    const removeBtn  = document.getElementById('pilotThumbRemoveBtn');
    const urlInput   = document.getElementById('pilotEdCardNewsThumbnail');
    const preview    = document.getElementById('pilotEdThumbPreview');
    const previewImg = document.getElementById('pilotEdThumbImg');
    if (!uploadBtn || !fileInput) return;
    uploadBtn.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { this.showToast('이미지 파일만 업로드 가능합니다.'); return; }
      if (file.size > 5 * 1024 * 1024) { this.showToast('이미지 크기는 5MB 이하여야 합니다.'); return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        if (urlInput)   urlInput.value = dataUrl;
        if (previewImg) previewImg.src = dataUrl;
        if (preview)    preview.style.display = 'block';
        this.showToast('썸네일이 업로드됐습니다.');
      };
      reader.readAsDataURL(file);
    };
    if (removeBtn) {
      removeBtn.onclick = () => {
        if (urlInput)   urlInput.value = '';
        if (fileInput)  fileInput.value = '';
        if (preview)    preview.style.display = 'none';
        if (previewImg) previewImg.src = '';
      };
    }
  },

  async savePilot() {
    const id     = document.getElementById('pilotEdId').value.trim();
    const title  = document.getElementById('pilotEdName').value.trim();
    if (!title) {
      document.getElementById('pilotEdSaveStatus').textContent = '제목을 입력해주세요.';
      document.getElementById('pilotEdSaveStatus').style.color = 'var(--rust)';
      return;
    }

    const domainKey = document.getElementById('pilotEdDomain').value;
    const domainLabel = {
      tech:'Tech', social:'Social', creative:'Creative',
      business:'Business', edu:'Education', health:'Healthcare'
    }[domainKey] || domainKey;

    const payload = {
      title,
      subtitle:          document.getElementById('pilotEdSubtitle').value.trim(),
      excerpt:           document.getElementById('pilotEdExcerpt').value.trim(),
      domain_key:        domainKey,
      domain:            domainLabel,
      status:            document.getElementById('pilotEdStatus').value,
      pilot_status:      document.getElementById('pilotEdPilotStatus').value,
      date:              document.getElementById('pilotEdDate').value.trim(),
      participant_count: parseInt(document.getElementById('pilotEdParticipantCount').value) || 0,
      pilot_duration:    document.getElementById('pilotEdDuration').value.trim(),
      pilot_format:      document.getElementById('pilotEdFormat').value.trim(),
      color_class:       document.getElementById('pilotEdColorClass').value,
      hypothesis:        document.getElementById('pilotEdHypothesis').value.trim(),
      outcome:           document.getElementById('pilotEdOutcome').value.trim(),
      card_news_url:     document.getElementById('pilotEdCardNewsUrl').value.trim(),
      card_news_thumbnail: document.getElementById('pilotEdCardNewsThumbnail').value.trim(),
      thumbnail:         document.getElementById('pilotEdThumbnail').value.trim(),
      is_featured:       document.getElementById('pilotEdFeatured').checked,
      published:         document.getElementById('pilotEdPublished').checked,
      category:          (document.getElementById('pilotEdCategory')?.value || '').trim(),
    };

    const statusEl = document.getElementById('pilotEdSaveStatus');
    statusEl.textContent = '저장 중…';
    statusEl.style.color = 'var(--mid-gray)';

    try {
      if (id) {
        await this.api('PATCH', `tables/pe_pilots/${id}`, payload);
        this.showToast('파일럿이 수정됐습니다 ◎');
      } else {
        await this.api('POST', 'tables/pe_pilots', payload);
        this.showToast('파일럿이 등록됐습니다 ◎');
      }
      statusEl.textContent = '✓ 저장 완료';
      statusEl.style.color = 'var(--dark-green)';
      setTimeout(() => {
        this.closeModal('pilotEditorModal');
        this.loadPilots();
      }, 600);
    } catch(e) {
      statusEl.textContent = '오류: ' + e.message;
      statusEl.style.color = 'var(--rust)';
    }
  },

  async deletePilot(pilotId) {
    if (!confirm('이 파일럿을 삭제하시겠습니까?')) return;
    try {
      await this.api('DELETE', `tables/pe_pilots/${pilotId}`);
      this.showToast('파일럿이 삭제됐습니다.');
      this.loadPilots();
    } catch(e) {
      this.showToast('삭제 실패: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     MEMBERS TAB
  ───────────────────────────────────────────── */
  async loadMembers(filter = this.state.memberFilter) {
    const tbody = document.getElementById('membersBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="7">불러오는 중…</td></tr>';

    try {
      const res = await this.api('GET', 'tables/pe_members?limit=100&sort=applied_at');
      const rows = res.data || [];
      const filtered = filter === 'all' ? rows : rows.filter(r => r.status === filter);

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="7">신청 내역이 없습니다.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(m => {
        const date = m.applied_at ? new Date(m.applied_at).toLocaleDateString('ko-KR') : (m.created_at ? new Date(m.created_at).toLocaleDateString('ko-KR') : '—');
        const planLabel = { basic:'Basic', pro:'Pro', founding:'Founding' }[m.plan] || m.plan || '—';
        const statusClass = { pending:'status-badge--warn', approved:'status-badge--ok', rejected:'status-badge--err' }[m.status] || 'status-badge--warn';
        const statusLabel = { pending:'승인 대기', approved:'승인 완료', rejected:'반려' }[m.status] || m.status || '승인 대기';

        return `<tr>
          <td>${date}</td>
          <td>${m.name || '—'}</td>
          <td>${m.email || '—'}</td>
          <td>${m.role || '—'}</td>
          <td>${planLabel}</td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td>
            ${m.status !== 'approved' ? `<button class="adm-action-btn adm-action-btn--ok" onclick="AdminApp.approvesMember('${m.id}', 'approved')">승인</button>` : ''}
            ${m.status !== 'rejected' ? `<button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.approvesMember('${m.id}', 'rejected')">반려</button>` : ''}
            <button class="adm-action-btn" onclick="AdminApp.viewMember('${m.id}')">상세</button>
          </td>
        </tr>`;
      }).join('');
    } catch(e) {
      tbody.innerHTML = `<tr class="admin-loading-row"><td colspan="7">오류: ${e.message}</td></tr>`;
    }

    document.querySelectorAll('#tab-members .adm-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tab-members .adm-filter').forEach(b => b.classList.remove('adm-filter--active'));
        btn.classList.add('adm-filter--active');
        this.state.memberFilter = btn.dataset.filter;
        this.loadMembers(this.state.memberFilter);
      });
    });
  },

  async approvesMember(memberId, newStatus) {
    const msg = newStatus === 'approved' ? '이 신청을 승인하시겠습니까?' : '이 신청을 반려하시겠습니까?';
    if (!confirm(msg)) return;
    try {
      const payload = { status: newStatus };
      if (newStatus === 'approved') payload.approved_at = new Date().toISOString();
      await this.api('PATCH', `tables/pe_members/${memberId}`, payload);
      this.showToast(newStatus === 'approved' ? '승인 완료됐습니다.' : '반려 처리됐습니다.');
      this.loadMembers();
    } catch(e) {
      this.showToast('처리 실패: ' + e.message);
    }
  },

  async viewMember(memberId) {
    try {
      const m = await this.api('GET', `tables/pe_members/${memberId}`);
      const info = [
        `이름: ${m.name || '—'}`,
        `이메일: ${m.email || '—'}`,
        `역할: ${m.role || '—'}`,
        `플랜: ${ {basic:'Basic', pro:'Pro', founding:'Founding'}[m.plan] || m.plan || '—' }`,
        `LinkedIn: ${m.linkedin || '—'}`,
        `SNS: ${m.sns || '—'}`,
        `연락처: ${m.contact || '—'}`,
        `신청 동기:\n${m.motivation || '—'}`,
        `원하는 활동: ${(m.activity_types || []).join(', ') || '—'}`
      ].join('\n\n');
      alert(info);
    } catch(e) {
      this.showToast('로드 실패: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     ADMIN ACCOUNTS TAB (Master Only)
  ───────────────────────────────────────────── */
  async loadAccounts() {
    if (this.state.currentUser?.role !== 'master') {
      this.showToast('마스터 권한이 필요합니다.');
      return;
    }

    const tbody = document.getElementById('accountsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">불러오는 중…</td></tr>';

    try {
      const res = await this.api('GET', 'tables/admin_accounts?limit=100');
      const accounts = res.data || [];

      if (accounts.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">계정이 없습니다.</td></tr>';
        return;
      }

      tbody.innerHTML = accounts.map(acc => {
        const createdDate = acc.created_at ? new Date(acc.created_at).toLocaleDateString('ko-KR') : '—';
        const roleClass = acc.role === 'master' ? 'status-badge--ok' : 'status-badge--info';
        const statusClass = acc.status === 'active' ? 'status-badge--ok' : 'status-badge--err';
        return `<tr>
          <td><strong>${acc.username}</strong></td>
          <td>${acc.name || '—'}</td>
          <td><span class="status-badge ${roleClass}">${acc.role === 'master' ? 'MASTER' : 'STORYTELLER'}</span></td>
          <td>${createdDate}</td>
          <td><span class="status-badge ${statusClass}">${acc.status === 'active' ? 'ACTIVE' : 'SUSPENDED'}</span></td>
          <td>
            ${acc.role !== 'master' ? `
              <button class="adm-action-btn" onclick="AdminApp.toggleAccountStatus('${acc.id}', '${acc.status}')">
                ${acc.status === 'active' ? '정지' : '활성화'}
              </button>
              <button class="adm-action-btn" onclick="AdminApp.resetPassword('${acc.id}')">비밀번호 재설정</button>
              <button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.deleteAccount('${acc.id}')">삭제</button>
            ` : '<span style="color:var(--mid-gray); font-size:.68rem;">— 마스터 계정 —</span>'}
          </td>
        </tr>`;
      }).join('');
    } catch(e) {
      tbody.innerHTML = `<tr class="admin-loading-row"><td colspan="6">오류: ${e.message}</td></tr>`;
    }

    const newBtn = document.getElementById('newAccountBtn');
    if (newBtn) newBtn.onclick = () => this.createAccount();
  },

  async createAccount() {
    const username = prompt('새 계정 아이디 (영문/숫자):');
    if (!username) return;
    const name = prompt('이름:');
    if (!name) return;
    const password = prompt('초기 비밀번호:', 'pe2006story');
    if (!password) return;

    const payload = {
      username,
      name,
      password,
      role: 'storyteller',
      status: 'active',
      created_at: Date.now()
    };

    try {
      await this.api('POST', 'tables/admin_accounts', payload);
      this.showToast('계정이 생성됐습니다.');
      this.loadAccounts();
    } catch(e) {
      this.showToast('생성 실패: ' + e.message);
    }
  },

  async toggleAccountStatus(accountId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await this.api('PATCH', `tables/admin_accounts/${accountId}`, { status: newStatus });
      this.showToast(`계정이 ${newStatus === 'active' ? '활성화' : '정지'}됐습니다.`);
      this.loadAccounts();
    } catch(e) {
      this.showToast('업데이트 실패: ' + e.message);
    }
  },

  async resetPassword(accountId) {
    const newPassword = prompt('새 비밀번호를 입력하세요:', 'pe2006story');
    if (!newPassword) return;

    try {
      await this.api('PATCH', `tables/admin_accounts/${accountId}`, { password: newPassword });
      this.showToast('비밀번호가 재설정됐습니다.');
    } catch(e) {
      this.showToast('재설정 실패: ' + e.message);
    }
  },

  async deleteAccount(accountId) {
    if (!confirm('정말 이 계정을 삭제하시겠습니까?')) return;
    try {
      await this.api('DELETE', `tables/admin_accounts/${accountId}`);
      this.showToast('계정이 삭제됐습니다.');
      this.loadAccounts();
    } catch(e) {
      this.showToast('삭제 실패: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     TRIGGER LAB PROGRAMS TAB
  ───────────────────────────────────────────── */
  async loadPrograms() {
    const list = document.getElementById('programCardList');
    if (!list) return;
    list.innerHTML = '<div class="admin-loading-row" style="padding:2rem">프로그램 목록을 불러오는 중…</div>';

    try {
      const res = await this.api('GET', 'tables/pe_programs?sort=sort_order&limit=100');
      const rows = res.data || [];

      if (rows.length === 0) {
        list.innerHTML = '<div class="admin-loading-row" style="padding:2rem">등록된 프로그램이 없습니다. "+ 새 프로그램 등록" 버튼으로 추가하세요.</div>';
      } else {
        list.innerHTML = rows.map(p => this.renderProgramCard(p)).join('');
      }
    } catch(e) {
      list.innerHTML = `<div class="admin-loading-row" style="padding:2rem">오류: ${e.message}</div>`;
    }

    const newBtn = document.getElementById('newProgramBtn');
    if (newBtn) newBtn.onclick = () => this.openProgramEditor(null);
  },

  renderProgramCard(p) {
    const statusMap = {
      '모집중': 'status-badge--ok', '모집마감': 'status-badge--warn',
      '진행중': 'status-badge--info', '완료': ''
    };
    const stCls = statusMap[p.status] || '';
    const thumbHtml = p.thumbnail_url
      ? `<img src="${p.thumbnail_url}" alt="${p.title}" style="width:100%;height:100%;object-fit:cover">`
      : `<div style="width:100%;height:100%;background:${p.thumbnail_color||'#1C2637'};display:flex;align-items:center;justify-content:center;color:rgba(245,242,236,.5);font-size:1.5rem">◈</div>`;
    const tags = Array.isArray(p.tags) ? p.tags : (p.tags ? p.tags.split(',').map(t=>t.trim()) : []);
    return `
      <div class="prog-admin-card ${p.is_featured ? 'prog-admin-card--featured' : ''}">
        <div class="pac-thumb">${thumbHtml}</div>
        <div class="pac-body">
          <div class="pac-top">
            <span class="status-badge status-badge--info" style="font-size:.54rem">${p.cohort||'—'}</span>
            <span class="status-badge ${stCls}" style="font-size:.54rem">${p.status||'—'}</span>
            ${!p.published ? '<span class="status-badge status-badge--err" style="font-size:.54rem">비공개</span>' : ''}
            ${p.is_featured ? '<span class="status-badge status-badge--ok" style="font-size:.54rem">FEATURED</span>' : ''}
          </div>
          <div class="pac-title">${p.title||'(제목 없음)'}</div>
          <div class="pac-subtitle">${p.subtitle||''}</div>
          <div class="pac-meta">
            ${p.schedule ? `<span>${p.schedule}</span>` : ''}
            ${p.format   ? `<span>${p.format}</span>` : ''}
            ${p.price    ? `<span>${p.price}</span>` : ''}
            ${p.max_participants > 0 ? `<span>참여 ${p.current_participants||0}/${p.max_participants}명</span>` : ''}
          </div>
          ${tags.length ? `<div class="pac-tags">${tags.map(t=>`<span class="domain-badge">${t}</span>`).join('')}</div>` : ''}
        </div>
        <div class="pac-actions">
          <button class="adm-action-btn" onclick="AdminApp.openProgramEditor('${p.id}')">편집</button>
          <button class="adm-action-btn" onclick="AdminApp.toggleProgramPublish('${p.id}', ${!!p.published})">${p.published ? '비공개' : '공개'}</button>
          <button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.deleteProgram('${p.id}')">삭제</button>
        </div>
      </div>`;
  },

  async openProgramEditor(programId) {
    this.state.editingProgramId = programId;
    let prog = null;

    if (programId) {
      try { prog = await this.api('GET', `tables/pe_programs/${programId}`); } catch(e) {}
    }

    // 폼 초기화
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val||''; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };

    document.getElementById('progEdTitle').textContent = programId ? '프로그램 편집' : '새 프로그램 등록';
    document.getElementById('progEdId').value = programId || '';
    setVal('progEdTitle_',      prog?.title       || '');
    setVal('progEdCohort',      prog?.cohort      || '');
    setVal('progEdSubtitle',    prog?.subtitle    || '');
    setVal('progEdCategory',    prog?.category    || 'GTM');
    setVal('progEdStatus',      prog?.status      || '모집중');
    setVal('progEdThumbUrl',    prog?.thumbnail_url   || '');
    const colorEl = document.getElementById('progEdThumbColor');
    if (colorEl) colorEl.value = prog?.thumbnail_color || '#1C2637';
    setVal('progEdTarget',      prog?.target      || '');
    setVal('progEdSchedule',    prog?.schedule    || '');
    setVal('progEdDuration',    prog?.duration    || '');
    setVal('progEdFormat',      prog?.format      || '하이브리드');
    setVal('progEdPrice',       prog?.price       || '');
    setVal('progEdMaxP',        prog?.max_participants  || 0);
    setVal('progEdCurP',        prog?.current_participants || 0);
    setVal('progEdApplyUrl',    prog?.apply_url   || '');
    setVal('progEdDeadline',    prog?.apply_deadline || '');
    setVal('progEdDesc',        prog?.description || '');
    setVal('progEdCurriculum',  prog?.curriculum  || '');
    const tags = Array.isArray(prog?.tags) ? prog.tags.join(', ') : (prog?.tags || '');
    setVal('progEdTags',        tags);
    setVal('progEdSortOrder',   prog?.sort_order  || 99);
    setChk('progEdFeatured',    prog?.is_featured);
    setChk('progEdPublished',   prog?.published !== false);

    // 코칭진 렌더
    this.renderCoachEditor(prog?.coaches);

    this.openModal('programEditorModal');

    // 버튼 이벤트
    const saveBtn   = document.getElementById('progEdSaveBtn');
    const cancelBtn = document.getElementById('progEdCancelBtn');
    const addCoach  = document.getElementById('progEdAddCoach');
    if (saveBtn)   saveBtn.onclick   = () => this.saveProgramEditor();
    if (cancelBtn) cancelBtn.onclick = () => this.closeModal('programEditorModal');
    if (addCoach)  addCoach.onclick  = () => this.addCoachRow();
    document.getElementById('programEditorClose').onclick = () => this.closeModal('programEditorModal');

    // ── 썸네일 이미지 업로드 ──
    this.initProgThumbUpload();
    // 기존 썸네일 URL 있으면 미리보기 표시
    const existThumb = prog?.thumbnail_url || '';
    if (existThumb) {
      const prev = document.getElementById('progThumbPreview');
      const img  = document.getElementById('progThumbPreviewImg');
      if (prev && img) { img.src = existThumb; prev.style.display = 'block'; }
    } else {
      const prev = document.getElementById('progThumbPreview');
      if (prev) prev.style.display = 'none';
    }
  },

  /* 프로그램 썸네일 업로드 초기화 */
  initProgThumbUpload() {
    const uploadBtn  = document.getElementById('progThumbUploadBtn');
    const fileInput  = document.getElementById('progThumbFile');
    const removeBtn  = document.getElementById('progThumbRemoveBtn');
    const urlInput   = document.getElementById('progEdThumbUrl');
    const preview    = document.getElementById('progThumbPreview');
    const previewImg = document.getElementById('progThumbPreviewImg');

    if (!uploadBtn || !fileInput) return;

    // 파일 선택 버튼
    uploadBtn.onclick = () => fileInput.click();

    // 파일 선택 시
    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { this.showToast('이미지 파일만 업로드 가능합니다.'); return; }
      if (file.size > 5 * 1024 * 1024) { this.showToast('이미지 크기는 5MB 이하여야 합니다.'); return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        if (urlInput)   urlInput.value = dataUrl;
        if (previewImg) previewImg.src = dataUrl;
        if (preview)    preview.style.display = 'block';
        this.showToast('썸네일이 업로드되었습니다.');
      };
      reader.readAsDataURL(file);
    };

    // URL 직접 입력 시 미리보기 갱신
    if (urlInput) {
      urlInput.oninput = () => {
        const url = urlInput.value.trim();
        if (url) { if (previewImg) previewImg.src = url; if (preview) preview.style.display = 'block'; }
        else { if (preview) preview.style.display = 'none'; }
      };
    }

    // 이미지 제거
    if (removeBtn) {
      removeBtn.onclick = () => {
        if (urlInput)   { urlInput.value = ''; }
        if (fileInput)  fileInput.value = '';
        if (preview)    preview.style.display = 'none';
        if (previewImg) previewImg.src = '';
      };
    }
  },

  renderCoachEditor(coachesRaw) {
    const container = document.getElementById('progEdCoachList');
    if (!container) return;
    let coaches = [];
    try { coaches = typeof coachesRaw === 'string' ? JSON.parse(coachesRaw) : (coachesRaw || []); } catch(e) {}
    if (coaches.length === 0) {
      container.innerHTML = '<div class="prog-coach-empty" style="color:var(--mid-gray);font-size:.85rem;padding:.5rem 0">코치를 추가하세요.</div>';
      return;
    }
    container.innerHTML = coaches.map((c, i) => this.coachRowHtml(c, i)).join('');
  },

  coachRowHtml(c, i) {
    const avatarSrc = c.avatar || c.photo || '';
    const avatarHtml = avatarSrc
      ? `<img class="prog-coach-avatar-preview" id="coachAvatar_${i}" src="${avatarSrc}" alt="프로필">`
      : `<div class="prog-coach-avatar-placeholder" id="coachAvatarPh_${i}">👤</div>`;

    return `
      <div class="prog-coach-row" data-idx="${i}">
        <!-- 프로필 사진 + 기본 정보 행 -->
        <div class="prog-coach-avatar-row">
          <div class="prog-coach-avatar-wrap" data-idx="${i}">
            ${avatarHtml}
          </div>
          <div class="prog-coach-avatar-btns">
            <button type="button" class="btn-upload" onclick="AdminApp.openCoachAvatarUpload(${i})">📷 사진 업로드</button>
            <input type="file" id="coachAvatarFile_${i}" accept="image/*" style="display:none" onchange="AdminApp.handleCoachAvatarFile(${i}, this)">
            <span class="prog-coach-avatar-url" id="coachAvatarUrl_${i}" title="${avatarSrc}">${avatarSrc ? '✓ 이미지 있음' : '사진 없음 (선택)'}</span>
          </div>
          <div style="flex:1;">
            <input class="mform-input" id="coachAvatarData_${i}" type="hidden" value="${avatarSrc}">
          </div>
          <button type="button" class="adm-action-btn adm-action-btn--del" onclick="AdminApp.removeCoachRow(${i})" style="margin-left:auto;flex-shrink:0">✕ 삭제</button>
        </div>
        <!-- 이름 / 역할 -->
        <div class="mform-row" style="gap:.5rem;margin-top:.4rem">
          <input class="mform-input" placeholder="이름 *" value="${c.name||''}" data-field="name" data-idx="${i}" style="flex:1">
          <input class="mform-input" placeholder="역할 (예: 가반사 파트너 · GTM 전문가)" value="${c.role||''}" data-field="role" data-idx="${i}" style="flex:2">
        </div>
        <input class="mform-input" placeholder="한 줄 소개 (선택)" value="${c.note||''}" data-field="note" data-idx="${i}" style="margin-top:.35rem">
      </div>`;
  },

  openCoachAvatarUpload(idx) {
    const fileInput = document.getElementById(`coachAvatarFile_${idx}`);
    if (fileInput) fileInput.click();
  },

  handleCoachAvatarFile(idx, input) {
    const file = input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { this.showToast('이미지 파일만 업로드 가능합니다.'); return; }
    if (file.size > 2 * 1024 * 1024) { this.showToast('프로필 사진은 2MB 이하여야 합니다.'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      // hidden input에 저장
      const dataInput = document.getElementById(`coachAvatarData_${idx}`);
      if (dataInput) dataInput.value = dataUrl;
      // 미리보기 교체
      const wrap = document.querySelector(`.prog-coach-avatar-wrap[data-idx="${idx}"]`);
      if (wrap) {
        wrap.innerHTML = `<img class="prog-coach-avatar-preview" id="coachAvatar_${idx}" src="${dataUrl}" alt="프로필">`;
      }
      // 라벨 업데이트
      const label = document.getElementById(`coachAvatarUrl_${idx}`);
      if (label) { label.textContent = '✓ 이미지 업로드 완료'; label.title = dataUrl; }
      this.showToast('코치 프로필 사진이 업로드되었습니다.');
    };
    reader.readAsDataURL(file);
  },

  addCoachRow() {
    const container = document.getElementById('progEdCoachList');
    if (!container) return;
    const rows = container.querySelectorAll('.prog-coach-row');
    const i = rows.length;
    const emptyDiv = container.querySelector('.prog-coach-empty');
    if (emptyDiv) emptyDiv.remove();
    const div = document.createElement('div');
    div.innerHTML = this.coachRowHtml({ name:'', role:'', note:'' }, i);
    container.appendChild(div.firstElementChild);
  },

  removeCoachRow(idx) {
    const container = document.getElementById('progEdCoachList');
    if (!container) return;
    const row = container.querySelector(`.prog-coach-row[data-idx="${idx}"]`);
    if (row) row.remove();
    if (container.querySelectorAll('.prog-coach-row').length === 0) {
      container.innerHTML = '<div class="prog-coach-empty" style="color:var(--mid-gray);font-size:.85rem;padding:.5rem 0">코치를 추가하세요.</div>';
    }
  },

  collectCoaches() {
    const container = document.getElementById('progEdCoachList');
    if (!container) return [];
    const coaches = [];
    container.querySelectorAll('.prog-coach-row').forEach((row, idx) => {
      const name   = row.querySelector('[data-field="name"]')?.value.trim()  || '';
      const role   = row.querySelector('[data-field="role"]')?.value.trim()  || '';
      const note   = row.querySelector('[data-field="note"]')?.value.trim()  || '';
      const rowIdx = row.dataset.idx ?? idx;
      const avatarInput = document.getElementById(`coachAvatarData_${rowIdx}`);
      const avatar = avatarInput?.value || '';
      if (name) coaches.push({ name, role, note, avatar });
    });
    return coaches;
  },

  async saveProgramEditor() {
    const progId = document.getElementById('progEdId').value;
    const title = document.getElementById('progEdTitle_').value.trim();
    if (!title) { this.showToast('프로그램 제목을 입력해주세요.'); return; }

    const rawTags = document.getElementById('progEdTags').value;
    const tags = rawTags ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const coaches = this.collectCoaches();

    const payload = {
      title,
      cohort:      document.getElementById('progEdCohort').value.trim(),
      subtitle:    document.getElementById('progEdSubtitle').value.trim(),
      category:    document.getElementById('progEdCategory').value,
      status:      document.getElementById('progEdStatus').value,
      thumbnail_url:   document.getElementById('progEdThumbUrl').value.trim(),
      thumbnail_color: document.getElementById('progEdThumbColor').value,
      target:      document.getElementById('progEdTarget').value.trim(),
      schedule:    document.getElementById('progEdSchedule').value.trim(),
      duration:    document.getElementById('progEdDuration').value.trim(),
      format:      document.getElementById('progEdFormat').value,
      price:       document.getElementById('progEdPrice').value.trim(),
      max_participants:     parseInt(document.getElementById('progEdMaxP').value) || 0,
      current_participants: parseInt(document.getElementById('progEdCurP').value) || 0,
      apply_url:       document.getElementById('progEdApplyUrl').value.trim(),
      apply_deadline:  document.getElementById('progEdDeadline').value.trim(),
      description:     document.getElementById('progEdDesc').value.trim(),
      curriculum:      document.getElementById('progEdCurriculum').value.trim(),
      tags,
      coaches:         JSON.stringify(coaches),
      sort_order:      parseInt(document.getElementById('progEdSortOrder').value) || 99,
      is_featured:     document.getElementById('progEdFeatured').checked,
      published:       document.getElementById('progEdPublished').checked,
    };

    const saveBtn = document.getElementById('progEdSaveBtn');
    saveBtn.textContent = '저장 중…';
    saveBtn.disabled = true;

    try {
      if (progId) {
        await this.api('PATCH', `tables/pe_programs/${progId}`, payload);
        this.showToast('프로그램이 수정됐습니다 ◎');
      } else {
        await this.api('POST', 'tables/pe_programs', payload);
        this.showToast('프로그램이 등록됐습니다 ◎');
      }
      setTimeout(() => {
        this.closeModal('programEditorModal');
        this.loadPrograms();
      }, 600);
    } catch(e) {
      this.showToast('저장 실패: ' + e.message);
      saveBtn.textContent = '저장하기';
      saveBtn.disabled = false;
    }
  },

  async toggleProgramPublish(progId, currentlyPublished) {
    try {
      await this.api('PATCH', `tables/pe_programs/${progId}`, { published: !currentlyPublished });
      this.showToast(currentlyPublished ? '비공개로 변경됐습니다.' : '공개됐습니다.');
      this.loadPrograms();
    } catch(e) {
      this.showToast('변경 실패: ' + e.message);
    }
  },

  async deleteProgram(progId) {
    if (!confirm('이 프로그램을 삭제하시겠습니까?')) return;
    try {
      await this.api('DELETE', `tables/pe_programs/${progId}`);
      this.showToast('프로그램이 삭제됐습니다.');
      this.loadPrograms();
    } catch(e) {
      this.showToast('삭제 실패: ' + e.message);
    }
  },

  /* ─────────────────────────────────────────────
     NEWSLETTER TAB
  ───────────────────────────────────────────── */
  async loadNewsletter() {
    const tbody    = document.getElementById('newsletterBody');
    const statsEl  = document.getElementById('nlAdminStats');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">불러오는 중…</td></tr>';

    try {
      const res  = await this.api('GET', 'tables/pe_newsletter_subscribers?limit=500');
      const rows = res.data || [];

      // 통계
      const activeCount = rows.filter(r => r.status === 'active').length;
      const unsubCount  = rows.filter(r => r.status === 'unsubscribed').length;
      if (statsEl) {
        statsEl.innerHTML = `
          <div class="nl-stat-box"><span class="nl-stat-num">${rows.length}</span><span class="nl-stat-label">전체</span></div>
          <div class="nl-stat-box nl-stat-box--active"><span class="nl-stat-num">${activeCount}</span><span class="nl-stat-label">구독 중</span></div>
          <div class="nl-stat-box nl-stat-box--unsub"><span class="nl-stat-num">${unsubCount}</span><span class="nl-stat-label">구독 해지</span></div>
        `;
      }

      const filter = this.state.nlFilter || 'all';
      const filtered = filter === 'all' ? rows : rows.filter(r => r.status === filter);

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="6">구독자가 없습니다.</td></tr>';
      } else {
        tbody.innerHTML = filtered.map(s => {
          const date = s.subscribed_at
            ? new Date(s.subscribed_at).toLocaleDateString('ko-KR')
            : (s.created_at ? new Date(s.created_at).toLocaleDateString('ko-KR') : '—');
          const statusClass = s.status === 'active' ? 'status-badge--ok' : 'status-badge--err';
          const statusLabel = s.status === 'active' ? '구독 중' : '해지';
          return `<tr>
            <td>${date}</td>
            <td>${s.email || '—'}</td>
            <td>${s.name || '—'}</td>
            <td><span style="font-family:var(--font-mono);font-size:.65rem">${s.source || 'footer'}</span></td>
            <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
            <td>
              ${s.status === 'active'
                ? `<button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.unsubscribeNl('${s.id}')">해지</button>`
                : `<button class="adm-action-btn adm-action-btn--ok" onclick="AdminApp.resubscribeNl('${s.id}')">재구독</button>`}
              <button class="adm-action-btn adm-action-btn--del" onclick="AdminApp.deleteNlSubscriber('${s.id}')">삭제</button>
            </td>
          </tr>`;
        }).join('');
      }

    } catch(e) {
      tbody.innerHTML = `<tr class="admin-loading-row"><td colspan="6">오류: ${e.message}</td></tr>`;
    }

    // 필터 버튼
    document.querySelectorAll('#tab-newsletter .adm-filter').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('#tab-newsletter .adm-filter').forEach(b => b.classList.remove('adm-filter--active'));
        btn.classList.add('adm-filter--active');
        this.state.nlFilter = btn.dataset.filter;
        this.loadNewsletter();
      };
    });

    // 발송 내역
    this.loadNlSends();
  },

  async loadNlSends() {
    const tbody = document.getElementById('nlSendsBody');
    if (!tbody) return;
    tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="4">불러오는 중…</td></tr>';
    try {
      const res  = await fetch('tables/pe_newsletter_sends?limit=50&sort=sent_at');
      const json = await res.json();
      const rows = json.data || [];
      if (rows.length === 0) {
        tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="4">발송 내역이 없습니다.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(r => {
        const date = r.sent_at ? new Date(r.sent_at).toLocaleDateString('ko-KR') : '—';
        return `<tr>
          <td>${date}</td>
          <td style="max-width:240px">${r.subject || r.story_title || '—'}</td>
          <td>${r.recipient_count || 0}명</td>
          <td><span class="status-badge status-badge--ok">발송완료</span></td>
        </tr>`;
      }).join('');
    } catch(e) {
      if (tbody) tbody.innerHTML = '<tr class="admin-loading-row"><td colspan="4">내역 없음</td></tr>';
    }
  },

  async unsubscribeNl(id) {
    if (!confirm('이 구독자를 해지 처리하시겠습니까?')) return;
    try {
      await this.api('PATCH', `tables/pe_newsletter_subscribers/${id}`, { status: 'unsubscribed' });
      this.showToast('구독이 해지됐습니다.'); this.loadNewsletter();
    } catch(e) { this.showToast('오류: ' + e.message); }
  },

  async resubscribeNl(id) {
    try {
      await this.api('PATCH', `tables/pe_newsletter_subscribers/${id}`, { status: 'active' });
      this.showToast('재구독 처리됐습니다.'); this.loadNewsletter();
    } catch(e) { this.showToast('오류: ' + e.message); }
  },

  async deleteNlSubscriber(id) {
    if (!confirm('이 구독자를 완전히 삭제하시겠습니까?')) return;
    try {
      await this.api('DELETE', `tables/pe_newsletter_subscribers/${id}`);
      this.showToast('삭제됐습니다.'); this.loadNewsletter();
    } catch(e) { this.showToast('오류: ' + e.message); }
  },

  /* ─────────────────────────────────────────────
     MODAL HELPERS
  ───────────────────────────────────────────── */
  openModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.add('open'); document.body.style.overflow = 'hidden'; }
  },
  closeModal(id) {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('open'); document.body.style.overflow = ''; }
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
  }
};
