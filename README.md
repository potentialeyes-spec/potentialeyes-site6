# potential.eyes — 신사업 가능성 검증 플랫폼

> **"가능성에 반응하는 사람들"**  
> 새로운 서비스·솔루션의 가능성을 스토리로 만들고, 파일럿으로 검증하고, 레퍼런스로 전환하는 플랫폼

---

## 🔐 관리자 모드 로그인

### 마스터 계정
```
아이디: pemaster
비밀번호: pe2006master!@
```

### 접근 방법
- 메인 사이트 Footer 우측 하단 → "관리자모드" 링크
- 또는 직접 `admin.html` 접속

### 권한 구조
- **마스터 (Master)**: 모든 권한 + 가반사 계정 관리
- **스토리텔러 (Storyteller)**: 초안/스토리/파일럿/멤버십 관리

---

## 📁 파일 구조

```
index.html          # 메인 싱글페이지
membership.html     # 가반사 빌더 파트너십 페이지
admin.html          # 스토리텔러 어드민 대시보드 (로그인 필수)
images/
  logo.png          # potential.eyes 로고
css/
  editorial.css     # 메인 에디토리얼 스타일 (v3)
  membership.css    # 멤버십 페이지 전용 스타일
  admin.css         # 어드민 페이지 스타일 (v3 - 로그인 화면 포함)
  admin-bar.css     # 어드민 링크 바
  pe.css            # 구 스타일 (레거시)
js/
  pe-data.js        # 콘텐츠 데이터 + 생성 유틸리티
  pe-app.js         # 메인 페이지 인터랙션
  admin.js          # 어드민 대시보드 로직 (v2 - 인증 포함)
```

---

## ✅ 현재 완성된 기능

### 메인 페이지 (index.html) — 옵션 2 재설계 완료 ✅

#### 새로운 구조 (2025-04-08 업데이트)
- **Top Menu**: WHY / PILOTS / STORY / MEMBERSHIP (4개 메뉴)
- **Hero CTA**: 
  - 주 CTA: "파일럿 의뢰하기 →" (공급자용)
  - 보조 CTA: "파일럿 참여하기 →" (수요자용)
- **Footer**: "관리자모드" 링크 추가 (우측 하단, 연한 회색)

#### 섹션 순서
1. **PILOTS (최상단 배치)** — 현재 시장 가능성
   - 상태 기반 필터: 🔵 Waiting / 🟡 Reacting / 🟢 Opportunity
   - 도메인 필터: 기술·제품 / 사회·임팩트 / 크리에이티브 / 비즈니스
   - **🆕 카드뉴스 썸네일 그리드** (16:10 비율, 배지 오버레이, "카드뉴스 보기" 버튼)
   - **파일럿 상세 팝업 (6개 섹션)**:
     1. 문제 (Problem)
     2. 가능성 (Possibility)
     3. 파일럿 설계 (Design) — 가설, 기간, 형식, KPI
     4. 필요 인력 (Who is Needed)
     5. 반응 신호 (Reaction Signal)
     6. 참여하기 (Join CTA)

2. **WHY** — 왜 포텐셜아이즈인가
3. **VALUE** — 고객 가치
4. **STORY** — 매거진 스토리
5. **REACTION ARCHIVE** — 통계 & 테스티모니얼
6. **Final CTA** — 파일럿 의뢰하기
7. **Footer** — © 2006 + 관리자모드 링크

---

### 관리자 모드 (admin.html) — 로그인 인증 시스템 ✅

#### 로그인 시스템
- **세션 관리**: sessionStorage 기반
- **권한 검증**: 모든 페이지 접근 전 인증 확인
- **자동 로그아웃**: 세션 만료 또는 로그아웃 버튼

#### 탭 구성 (권한별)
1. **고객 초안 관리** (전체)
2. **스토리 작성·게재** (전체)
3. **파일럿 관리** (전체) — 🆕 카드뉴스 링크 등록·수정 모달 편집기
   - 카드뉴스 URL 붙여넣기 → PILOTS 즉시 게시
   - 썸네일 URL 미리보기
   - 전체 필드 편집 (제목/도메인/상태/날짜/가설 등)
4. **멤버십 신청 관리** (전체)
5. **Trigger Lab 프로그램 관리** 🆕 (전체)
6. **관리자 계정 관리** (마스터 전용) ✅
   - 가반사 스토리텔러 계정 생성
   - 계정 활성화/정지
   - 비밀번호 재설정
   - 계정 삭제

---

### 멤버십 페이지 (membership.html) — 가반사 파트너십 전면 개편 ✅

#### 핵심 컨셉
- **가반사 = 시장 파트너 (파일럿 연결 → 레퍼런스 확보 → 수익 공유)**
  - 단순 커뮤니티가 아닌, **파일럿 연결 기반 수익 파트너십**
  - 스타트업이 얻는 레퍼런스 가치 명확화 (지불가능성 증거 / 영업 레퍼런스 / 투자 트랙션)

#### 가반사의 3가지 역할
1. **파일럿 테스트 운영 지원 (Connect)** — 수요처 발굴·파일럿 연결
2. **레퍼런스 확보 동행 (Convert)** — 계약 성사 지원 → 커미션 발생
3. **파트너십 수익 지속 (Compound)** — 재계약·추가 파일럿·정식 계약 전환 수익

#### 파트너십 플랜 (가격 인상 및 커미션 구조 강화)
| 플랜 | 월 멤버십 | 연결 커미션 | 재계약 커미션 | 정식 계약 전환 |
|---|---|---|---|---|
| Associate | ₩149,000 | 7% | — | — |
| Connector (추천) | ₩390,000 | 10% | 7% 지속 | — |
| Strategic | ₩790,000 | 15% | 10% 지속 | 별도 협의 |

#### 신규 컴포넌트
- **Hero 통계 bar**: 73건 레퍼런스 / 1,847회 반응 / 128개 파일럿 스토리
- **수익 시뮬레이션 예시**: Connector / Strategic 실제 계산 예시
- **WHY REFERENCE MATTERS 섹션**: 레퍼런스 3가지 가치 (지불가능성 / 영업 레퍼런스 / 투자 트랙션)

---

## 🗄️ 데이터 모델 (REST Table API)

### `pe_programs` — Trigger Lab 코호트 프로그램 ✅ 신규
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| title | text | 프로그램 제목 |
| subtitle | text | 부제목 / 한 줄 설명 |
| cohort | text | 코호트 기수 (예: Cohort #1) |
| category | text | GTM / Pilot Design / Validation / Growth / Investment |
| status | text | 모집중 / 모집마감 / 진행중 / 완료 |
| thumbnail_url | text | 썸네일 이미지 URL |
| thumbnail_color | text | 썸네일 배경색 CSS 값 |
| target | text | 대상 설명 |
| description | rich_text | 프로그램 상세 소개 |
| curriculum | rich_text | 커리큘럼 구성 |
| coaches | text | 코칭진 JSON 배열 [{name, role, note}] |
| schedule | text | 일정 텍스트 |
| duration | text | 기간 |
| format | text | 온라인 / 오프라인 / 하이브리드 |
| max_participants | number | 최대 인원 |
| current_participants | number | 현재 신청 인원 |
| price | text | 참가비 |
| apply_url | text | 신청 링크 URL |
| apply_deadline | text | 신청 마감일 |
| tags | array | 태그 목록 |
| sort_order | number | 정렬 순서 |
| is_featured | bool | 주요 프로그램 강조 여부 |
| published | bool | 공개 여부 |

### `admin_accounts` — 관리자 계정 ✅
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| username | text | 로그인 아이디 |
| password | text | 비밀번호 (평문 - ⚠️ 프로덕션에서는 해시 필요) |
| name | text | 이름 |
| role | text | master / storyteller |
| status | text | active / suspended |
| created_at | datetime | 생성일시 |
| last_login | datetime | 마지막 로그인 |

### `pe_drafts` — 고객 초안
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| submitted_at | datetime | 제출 시각 |
| possibility | rich_text | 가능성 확신 |
| timing | text | 타이밍 근거 |
| link | text | 근거 자료 링크 |
| domain | text | 도메인 영역 |
| linkedin | text | LinkedIn URL |
| sns | text | Instagram / 기타 SNS |
| pilot_name | text | 선택된 가능성 이름 |
| story_format | text | essay / article / sns |
| generated_story | rich_text | 자동 생성 스토리 초안 |
| hypothesis | text | 파일럿 가설 |
| target_chips | array | 목표 고객군 |
| kpi_chips | array | KPI 지표 |
| duration | text | 파일럿 기간 |
| pilot_format | text | 온라인/오프라인/하이브리드 |
| status | text | pending/in_review/published/rejected |

### `pe_stories` — 게재 스토리
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| draft_id | text | 연결 초안 ID |
| title | text | 스토리 제목 |
| excerpt | text | 리드 문장 |
| body | rich_text | 본문 |
| format | text | essay/article/sns |
| author | text | 작성자 |
| outcome | text | 파일럿 결과 한 줄 |
| pilot_ref | text | 연결 파일럿 ID |
| publish_date | datetime | 게재 일시 |
| status | text | draft/published/archived |

### `pe_pilots` — 파일럿 아카이브 ✅ 업데이트 (2026-04-09)
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| draft_id | text | 연결 초안 ID |
| title | text | 파일럿 제목 |
| subtitle | text | 부제목 / 한 줄 설명 |
| excerpt | text | 파일럿 요약 |
| story | rich_text | 전체 스토리 |
| domain | text | 도메인 레이블 |
| domain_key | text | tech/social/creative/business/edu/health |
| status | text | ACTIVE/VERIFIED/CLOSED/PENDING |
| **pilot_status** ✅ | text | **Waiting/Reacting/Opportunity** |
| **participant_count** ✅ | number | **참여자 수** |
| **reaction_score** ✅ | number | **반응 점수** |
| reactions | text | JSON (interest/feedback/collab/deal) |
| hypothesis | text | 검증 가설 |
| outcome | text | 성과 요약 |
| kpi | array | KPI 목록 |
| pilot_duration | text | 파일럿 기간 |
| pilot_format | text | 온라인/오프라인/하이브리드 |
| date | text | 시작 날짜 |
| color_class | text | 책표지 CSS 클래스 |
| **card_news_url** 🆕 | text | **카드뉴스 공유 링크 URL (붙여넣기 → PILOTS에 게시)** |
| **card_news_thumbnail** 🆕 | text | **카드뉴스 썸네일 이미지 URL** |
| thumbnail | text | 일반 썸네일 이미지 URL |
| is_featured | bool | FEATURED 강조 표시 여부 |
| published | bool | 공개 여부 (false = 비공개) |

### `pe_members` — 멤버십 신청
| 필드 | 타입 | 설명 |
|---|---|---|
| id | text | UUID |
| name | text | 이름 |
| email | text | 이메일 |
| role | text | 직업·역할 |
| plan | text | basic/pro/founding |
| motivation | rich_text | 신청 동기 |
| linkedin | text | LinkedIn URL |
| sns | text | SNS URL |
| status | text | pending/approved/rejected |
| applied_at | datetime | 신청 시각 |
| approved_at | datetime | 승인 시각 |

---

## 🔗 주요 경로

| URL | 설명 |
|---|---|
| `index.html` | 메인 싱글 페이지 |
| `index.html#section-pilot` | PILOTS (최상단 배치) |
| `index.html#section-triggerlab` | PILOT-Trigger Lab. 섹션 |
| `index.html#section-why` | WHY |
| `index.html#section-value` | 고객 가치 |
| `index.html#section-story` | 스토리 매거진 |
| `index.html#section-archive` | Reaction Archive |
| `membership.html` | 가반사 빌더 파트너십 |
| `membership.html#about` | 빌더/연결자/파트너 소개 |
| `membership.html#how` | 활동 방법 |
| `membership.html#benefits` | 멤버십 혜택 |
| `membership.html#pricing` | 플랜 & 가격 |
| `membership.html#join` | 가입 신청 폼 |
| `membership.html#faq` | FAQ |
| **`admin.html`** | **스토리텔러 어드민 (로그인 필요)** |
| `admin.html` → 탭 `drafts` | 고객 초안 관리 |
| `admin.html` → 탭 `stories` | 스토리 작성·게재 |
| `admin.html` → 탭 `pilots` | 파일럿 관리 (상태 관리 포함) |
| `admin.html` → 탭 `members` | 멤버십 신청 관리 |
| `admin.html` → 탭 `programs` | **Trigger Lab 프로그램 관리 (신규)** |
| `admin.html` → 탭 `accounts` | **관리자 계정 관리 (마스터 전용)** |

---

## 🚀 www.potentialeyes.com 도메인 론칭 가이드

### 1단계 – 사이트 배포 (Publish 탭)

1. 우측 상단 **Publish 탭** 클릭
2. **"Publish"** 버튼 클릭 → 자동으로 `*.genspark.ai` 도메인에 배포
3. 배포된 URL을 확인합니다 (예: `https://abc123.genspark.ai`)

---

### 2단계 – 커스텀 도메인 연결 (www.potentialeyes.com)

#### A. 도메인 구매 (미구매 시)
- [cafe24](https://www.cafe24.com), [가비아](https://www.gabia.com), [Cloudflare](https://www.cloudflare.com/products/registrar/) 등에서 `potentialeyes.com` 구매

#### B. DNS 설정
도메인 관리 패널 (DNS 설정)에서 아래를 추가합니다:

| 레코드 | 이름 | 값 |
|---|---|---|
| CNAME | www | Publish 탭에서 제공하는 배포 URL |
| CNAME | @ 또는 (빈 값) | 위와 동일 (또는 A 레코드로 IP 지정) |

> ※ Publish 탭에서 제공하는 정확한 DNS 설정 값을 참고하세요.

#### C. SSL/HTTPS
- Genspark 플랫폼이 자동으로 SSL 인증서를 발급합니다.
- DNS 전파에 최대 48시간이 소요될 수 있습니다.

---

### 3단계 – 론칭 전 체크리스트

- [ ] `contact@potentialeyes.com` 이메일 계정 개설
- [ ] **마스터 계정 비밀번호 변경** (보안)
- [ ] **추가 스토리텔러 계정 생성** (admin.html → 관리자 계정 관리)
- [ ] 개인정보처리방침 페이지 작성 및 링크 연결
- [ ] 이용약관 페이지 작성 및 링크 연결
- [ ] Google Analytics 또는 Plausible 추적 코드 삽입 (index.html `<head>`)
- [ ] 샘플 파일럿 6개, 샘플 스토리 4개 어드민에서 DB에 실데이터로 등록
- [ ] 소셜 미디어 계정 개설 및 bio에 `www.potentialeyes.com` 링크 추가
- [ ] OG 메타태그 확인 (index.html `<head>` 내 og:image 이미지 업로드 권장)

---

### 4단계 – 론칭 후 운영 워크플로우

```
고객 방문 → 파일럿 설계 모달 입력
    ↓
pe_drafts DB 자동 저장
    ↓
admin.html 로그인 → 고객 초안 관리 탭에서 검토
    ↓
스토리 작성·게재 탭에서 정식 스토리 작성
    ↓
게재 상태 "published" → 메인 STORIES 섹션 노출
    ↓
파일럿 관리 탭에서 공식 파일럿 등록
    ↓ (상태 관리: Waiting → Reacting → Opportunity)
Pilot Archive 섹션 노출 → 잠재고객 반응 수집
```

---

## 📋 업데이트 히스토리

### 2025-04-08 (Option 2 Redesign)
- PILOTS 섹션 최상단 배치
- 파일럿 상태 시스템 (Waiting/Reacting/Opportunity)
- 파일럿 상세 팝업 6개 섹션
- HOW IT WORKS 섹션 제거
- 가반사 페이지 빌더 개념 강화
- Admin 파일럿 상태 관리

### 2025-04-09 (PILOT-Trigger Lab. 섹션 추가) ✅
- **메인 페이지에 PILOT-Trigger Lab. 섹션 신규 추가** (WHY ~ CLIENT VALUE 사이)
  - 코호트 프로그램 목록 (썸네일 + 상태 배지 + 태그)
  - 프로그램 클릭 → 상세 팝업 (개요·소개·커리큘럼·코칭진·신청 CTA)
  - 가반사 파트너 코칭진 안내 footer note
- **US-GTM Trigger Lab Cohort #1기 샘플 데이터 등록**
  - 8주, 하이브리드, 모집중, ₩490,000, 최대 12명
  - 코칭진 3명 (가반사 파트너 구성)
- **어드민에 Trigger Lab 관리 탭 추가**
  - 프로그램 목록 카드 뷰 (썸네일·배지·편집·삭제·공개 토글)
  - Program Editor 전용 모달 (썸네일·일정·커리큘럼·코칭진·공개 설정)
  - 코칭진 다이나믹 추가/삭제
- **DB**: `pe_programs` 테이블 신규 생성 (24개 필드)

### 2025-04-09 (Membership Page Major Revision) ✅
- **가반사 역할 명확화**
  - 파일럿 테스트 운영 지원 / 레퍼런스 확보 동행 / 파트너십 수익 지속 (3단계)
  - 스타트업 가치 명확화: 지불가능성 증거 / 영업 레퍼런스 / 투자 트랙션
- **파트너십 플랜 가격 인상 및 구조 강화**
  - Associate: ₩99K → ₩149K, 커미션 5% → 7%
  - Connector: ₩290K → ₩390K, 커미션 8% → 10%, 재계약 5% → 7%
  - Strategic: ₩590K → ₩790K, 커미션 12% → 15%, 재계약 8% → 10%
- **신규 섹션 추가**
  - Hero 통계 bar (레퍼런스 / 반응 / 파일럿 수)
  - 수익 시뮬레이션 예시 카드
  - WHY REFERENCE MATTERS (레퍼런스 3가지 가치 명시)
- **CSS 개선**: 신규 컴포넌트 스타일 (sim-card, mhs-item, mem-value-cta 등)

### 2025-04-09 (Admin Auth & Account Management) ✅
- **관리자 로그인 시스템 구현**
  - 마스터 계정 생성 (pemaster / pe2006master!@)
  - sessionStorage 기반 세션 관리
  - 권한별 메뉴 표시 (master/storyteller)
- **가반사 계정 관리 기능** (마스터 전용)
  - 스토리텔러 계정 생성/삭제
  - 계정 활성화/정지
  - 비밀번호 재설정
- **Footer 재구성**
  - "스토리텔러 어드민" 링크 Footer 우측 하단으로 이동
  - "관리자모드" 라벨로 변경
- **년도 표기 변경**
  - 모든 copyright 및 Vol. 표기를 2006으로 통일

---

## ⚠️ 보안 주의사항

### 🔴 프로덕션 배포 전 필수 조치
1. **비밀번호 해싱**: 현재 평문 저장 → bcrypt 등으로 해시 필요
2. **HTTPS 강제**: admin.html 접근 시 HTTPS 필수
3. **세션 타임아웃**: 장시간 미사용 시 자동 로그아웃
4. **IP 화이트리스트**: 관리자 페이지 접근 IP 제한 (선택)
5. **2FA 추가**: 마스터 계정 2단계 인증 권장

---

## ⚠️ 미구현 항목 (향후 개발 권장)

1. **서버사이드 인증**: 현재 클라이언트 기반 → JWT 토큰 방식 전환
2. **비밀번호 해싱**: bcrypt 또는 Argon2 적용
3. **이메일 알림**: 멤버십 신청·파일럿 등록 시 관리자에게 이메일 발송
4. **스토리 에디터 리치텍스트**: WYSIWYG 에디터 (Quill.js 등)
5. **파일 업로드**: 사업계획서·뉴스레터 등
6. **OG 이미지 생성**: 파일럿별 SNS 공유 카드 자동 생성
7. **개인정보처리방침 / 이용약관 페이지**: 법적 문서 작성 필요
8. **결제 연동**: 멤버십 플랜 월정액 자동 결제 (Toss Payments 등)
9. **STORIES/PILOTS 섹션 DB 연동**: pe-data.js 정적 → DB 연동
10. **STORY 섹션 매거진 재설계**: INSIGHT / ESSAY 2개 카테고리
11. **Newsletter 구독 CTA**: 이메일 수집 폼 추가

---

## 🔄 다음 단계 권장사항

### Phase 1: 보안 강화 (최우선)
- [ ] 비밀번호 해싱 (bcrypt)
- [ ] JWT 토큰 기반 인증
- [ ] 세션 타임아웃 구현
- [ ] HTTPS 강제

### Phase 2: 데이터 연동
- [ ] STORIES 섹션 → pe_stories DB 연동
- [ ] PILOTS 섹션 → pe_pilots DB 연동
- [ ] 반응 수집 자동화

### Phase 3: UX 개선
- [ ] Newsletter 구독 폼
- [ ] STORY 섹션 INSIGHT/ESSAY 재분류
- [ ] Pilot 참여 신청 폼

### Phase 4: 수익화
- [ ] 결제 연동 (Toss Payments)
- [ ] 멤버십 자동 갱신
- [ ] 커미션 정산 시스템

---

*last updated: 2025-04-09 (Admin Auth & Account Management Completed)*  
*copyright: © 2006 potential.eyes*
