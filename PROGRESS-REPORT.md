# 재설계 작업 진행 상황 보고서
## 2025-04-08

---

## ✅ 완료된 작업 (Option 2 핵심 재설계 진행 중)

### 1. 문서 작성
- ✅ `LAUNCH-GUIDE.md` — 비전문가용 www.potentialeyes.com 론칭 단계별 가이드
- ✅ `REDESIGN-PLAN.md` — 비즈니스 모델 재정의 및 재설계 마스터플랜
- ✅ `WORK-SUMMARY.md` — 작업 완료 요약 및 옵션 제시

### 2. 상단 메뉴 재구성 ✅
**변경 전:**
```
How it Works | Stories | Pilots | Membership | 파일럿 의뢰하기
```

**변경 후:**
```
WHY | PILOTS | STORY | MEMBERSHIP | 파일럿 의뢰하기
```

- 메뉴 순서 변경 (PILOTS 강조)
- "How it Works" → "WHY"
- "Stories" → "STORY"

### 3. Hero 섹션 개선 ✅
- 헤드라인 변경: "신사업 레퍼런스, 고객이 참여하는 파일럿으로 확보하라"
- 서브텍스트에 **가반사(파트너)** 언급 추가
- **CTA 버튼 2개 추가:**
  - 🟦 **파일럿 의뢰하기** (Primary Button, 공급자용)
  - ⬜ **파일럿 참여하기** (Secondary Button, 수요자용)
- CSS 스타일 추가 (`.btn-hero-primary`, `.btn-hero-secondary`)

### 4. 데이터베이스 스키마 업데이트 ✅
**pe_pilots 테이블에 5개 필드 추가:**
| 필드 | 타입 | 설명 |
|---|---|---|
| `pilot_status` | text | Waiting / Reacting / Opportunity |
| `participant_count` | number | 참여자 수 |
| `reaction_score` | number | 반응 점수 (0~100) |
| `opportunity_id` | text | 연결된 기회 ID |
| `builder_id` | text | 연결한 가반사(Builder) ID |

---

## 🔄 진행 중 작업 (높은 우선순위)

### 5. PILOTS 섹션 상태 시스템 구현 (예상 2~3시간)
**필요 작업:**
- pe-data.js의 모든 파일럿에 `pilot_status` 필드 추가
- 파일럿 카드에 상태 뱃지 표시:
  - 🔵 **Waiting** — "참여 대기 중"
  - 🟡 **Reacting** — "N명 참여 중"
  - 🟢 **Opportunity** — "기회 연결됨"
- CSS 뱃지 스타일 추가 (`.pilot-badge--waiting`, `--reacting`, `--opportunity`)

### 6. PILOTS 섹션 최상단 배치 (예상 30분)
- index.html 섹션 순서 변경:
  - Hero → **PILOTS** → Problem → VALUE/WHY 통합 → STORY → CTA
- PILOTS가 홈페이지 최상단 콘텐츠로 배치

### 7. 파일럿 상세 팝업 재구성 (예상 2시간)
**기존 구조:**
- 단순한 상세 설명

**신규 구조 (6섹션):**
1. **Problem** — 어떤 문제를 해결하는가
2. **Possibility** — 왜 이 솔루션이 가능한가
3. **Pilot Design** — 파일럿 실험 방식
4. **Who is Needed** — 어떤 참여자가 필요한가
5. **Reaction Signal** — 현재 반응 데이터
6. **Join CTA** — 참여 신청 (2개 버튼)

### 8. 가반사 페이지 재작성 (예상 2~3시간)
**현재 membership.html 수정 필요:**
- "커뮤니티" → "파트너십" 개념 강화
- 역할 명확화: "파일럿을 매출기회로 연결하는 파트너"
- 수익 모델 명시: "계약 성사 시 커미션 (수익쉐어)"
- 가입 조건 재정의:
  1. 파일럿 직접 참여 경험
  2. 수요처 네트워크 보유
  3. 파트너십 의지

### 9. HOW IT WORKS 섹션 삭제 (예상 15분)
- HTML에서 `#section-how` 전체 삭제
- VALUE 섹션의 핵심 내용을 Problem 섹션 아래로 이동

### 10. 어드민 파일럿 상태 관리 추가 (예상 1~2시간)
**admin.html 수정:**
- 파일럿 관리 탭에 상태 변경 드롭다운 추가
- `participant_count`, `reaction_score` 입력 필드
- `builder_id` 연결 기능

---

## 📊 작업 진행률

| 카테고리 | 완료 | 진행률 |
|---|---|---|
| 문서 작성 | 3/3 | 100% ✅ |
| 메뉴 재구성 | 1/1 | 100% ✅ |
| Hero CTA | 1/1 | 100% ✅ |
| DB 스키마 | 1/1 | 100% ✅ |
| PILOTS 상태 시스템 | 0/4 | 0% ⏳ |
| 팝업 재구성 | 0/1 | 0% ⏳ |
| 가반사 재작성 | 0/1 | 0% ⏳ |
| 어드민 강화 | 0/1 | 0% ⏳ |
| **전체 진행률** | **6/13** | **46%** |

---

## 🎯 다음 단계 제안

### 즉시 진행 가능 (1~2시간 소요)
1. PILOTS 섹션 최상단 배치
2. HOW IT WORKS 삭제
3. pe-data.js 파일럿 데이터에 상태 추가
4. 파일럿 카드 뱃지 디자인 & CSS

### 중기 작업 (4~6시간 소요)
5. 파일럿 상세 팝업 6섹션 재구조화
6. 가반사 페이지 완전 재작성

### 후순위 (추후 진행)
7. 어드민 상태 관리 UI
8. STORY 매거진 구조 (INSIGHT/ESSAY)
9. Opportunities 테이블 & 커미션 관리

---

## 🚀 Option 2 완료 예상 시간

- **최소 작업 (1~4)**: 약 2~3시간
- **핵심 작업 완료 (1~6)**: 약 8~10시간
- **전체 완료 (1~9)**: 약 12~14시간

---

## 💡 사용자 결정 필요 사항

**Q1. 어디까지 먼저 진행할까요?**
- A. 최소 작업 (PILOTS 배치 + 상태 시스템만)
- B. 핵심 작업 (팝업 재구성까지)
- C. 전체 완료 (어드민까지)

**Q2. 기존 샘플 데이터를 어떻게 할까요?**
- pe-data.js의 6개 파일럿에 `pilot_status` 추가 필요
- 추천: 2개 Waiting / 3개 Reacting / 1개 Opportunity

**Q3. 가반사 페이지 톤은?**
- 현재: "멤버십 가입 혜택" 중심
- 변경: "파트너십 수익 모델" 중심

---

*작성일: 2025-04-08 05:00 KST*  
*다음 작업 시작 전 피드백 필요*
