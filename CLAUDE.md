# 홈페이지 작업 가이드

## 사이트 정보
- URL: https://deokgoo1202.github.io/Homepage/
- GitHub: https://github.com/deokgoo1202/Homepage
- Google Analytics: G-D1BEYHSFY3

## 로컬 경로
- 소스: `C:/Users/deokgoo/OneDrive/바탕 화면/OneDrive/05. AX(2026~)/3_Homepage/`
  (옛 표기 `G:/내 드라이브/1_Game Design/20260303_홈페이지/` 는 2026-10-31 확인 시 없다)
  ⚠️ git 저장소가 OneDrive 안에 있다 — 동기화 충돌 사본(`이름-PC이름.webp`)이 실제로 커밋된 적이 있다(2026-10-31 정리)
- 이미지/작업 임시 폴더: `C:/Users/deokgoo/Desktop/홈페이지/`

## UI 레퍼런스 (archive.html) — 🔴 정본은 `data/archive.json`
- 사이트는 `data/archive.json` + `archive/{카테고리}/{게임}/NNN.webp` 만 읽는다
- **분류된 원본은 없다** — 2026-06-22 webp 가 Git 에 있으니 원본 43GB 를 지우고 `_Unmapped` 만 남겼다.
  그 뒤 `archive.json` 을 손으로 고쳐 왔다(개명 · 합치기 · note · 영상). **그래서 목록을 처음부터 다시 만들면 안 된다**
- `python build_archive.py` — **검사만** 한다(깨진 그림 · 목록에 없는 파일 · 개수). 어긋나면 exit 1
- `python build_archive.py --fix-counts` — 개수 숫자만 고친다
- `python build_archive.py --add` — `{작업 폴더}/References/references/{카테고리}/{게임}/` 의 새 그림을 **뒤에 붙인다**(지우지 않음 · 중복 안 붙임)
  - 올리기 전에 그림을 훑어 **계정 번호(UID) · 친구 목록 · 채팅 · 바탕화면 알림**을 가리거나 뺀다. 젠레스 존 제로는 오른쪽 아래와 프로필 화면에 UID 가 찍힌다(2027-01-01 205장 가림)
- 카테고리를 옮기거나 합칠 때는 **목록과 파일을 같이** 옮긴다(`git mv`). 목록만 고쳐서 깨진 그림이 6장 있었다(2026-10-31 정리)
- 🔴 **카테고리 이름 = 분류 정본의 영문 키** — `{작업 폴더}/Studio/.claude/instructions/design/system/system_classification.md`(작업 폴더 위치 = git 에 안 올리는 `local_paths.py` 의 `WORKSPACE`)
  - 2026-10-31 40개를 정본 키로 개명했다(`Settings`→`GameOption` · `BMGacha`→`BMSummon` 등, 합침 2: `CharacterSkill`→`Skill` · `PerkPoint`→`TraitPoint`)
  - 2027-01-01 정본의 11월 개명을 따라갔다: `Mission`→`Assignment` · `TitleQueue`→`ServerQueue` · `Rune`→`SkillTraitImbue` · `BMProductTypeStepUp`→`BMProductTypeStepup` · `RingMenu`→`ShortcutPalette` · `Trait`+`TraitPoint`→`NodeGrowth` · `Alchemy`+`Cooking`→`Craft`
  - 정본에 없는 카테고리는 **검사에서 실패한다.** 새 화면 유형이면 **정본에 먼저 넣고** 그 키로 만든다
  - 예외(게임 시스템이 아님): `detail` · `meme` · `monsterref`(갤러리 탭) · `level_art`(숨김) — `build_archive.py` 의 `NON_SYSTEM`
- 메뉴의 그룹 · 한글 이름은 `archive.js` 에 **손으로 적지 않는다** — `python build_archive.py --groups` 가 정본에서 `data/archive_groups.json` 을 만든다.
  정본을 고쳤으면 이걸 다시 돌린다(안 돌리면 검사 [6] 이 실패한다)

## 핵심 파일
- `build.py` — content/ 스캔 → data/projects.json, data/playing.json 생성. 실행 후 git push 필요
- `steam_config.py` — Steam API Key/ID (gitignore됨). Steam 플레이타임 자동 동기화
- `data/playing.json` — Playlist 데이터
- `data/projects.json` — Projects 데이터
- `content/playing/{게임폴더}/info.txt` — 게임 메타데이터
- `content/projects/{프로젝트폴더}/` — 프로젝트 데이터

## info.txt 주요 필드 (playing)
- `name`, `developer`, `release`, `platform`
- `package: Yes` — 패키지 게임 탭
- `childhood: yes` — 유년시절 탭
- `tasting: yes` — 찍먹 탭 (라이브/패키지 제외)
- `current: yes` + `current_order: N` — NOW PLAYING 섹션
- `playtime: N` — 플레이 시간(시간), Steam 자동 동기화 시 덮어씀
- `payment: N` — 과금액(원)
- `comment: ...` — 카드에 표시될 한 줄 코멘트
- `appid: N` — Steam AppID (자동 동기화용)

## 페이지 구성
- `index.html` — About Me
- `projects.html` — Projects 목록
- `project.html` — Project 상세 (킹스로드, 제노니아)
- `playing.html` + `playing.js` + `playing.css` — Playlist

## Playlist 탭 & 정렬
- 패키지 (플레이시간 내림차순)
- 라이브 (과금액 내림차순)
- 찍먹 (과금액 내림차순)
- 유년시절 (출시연도 내림차순)

## 작업 플로우
1. `content/playing/{폴더}/info.txt` 편집 또는 생성
2. 썸네일 이미지 → `content/playing/{폴더}/thumbnail.{ext}`
3. `python build.py` 실행
4. `git add -A && git commit && git push`

## 알려진 이슈 및 처리
- avif 이미지 → PIL로 jpg 변환 후 사용
- Windows CP949 환경에서 build.py 한글 출력 깨짐 (기능엔 무관)
- 모바일 기타 팝업: position fixed + 화면 중앙 고정으로 처리됨 (detail.css)
