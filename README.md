# 특수 임용 2차 면접 연습 (학생용 공개 주소)

주소(학생 안내용): https://imyong2-practice.netlify.app/

이 저장소는 원본 보관용입니다. 배포는 Netlify 프로젝트 imyong2-practice(86loading's team)에 index.html·config.js를 zip으로 올려서 합니다.

| 파일 | 역할 |
|---|---|
| `index.html` | 앱 전체. Claude 연습실(아티팩트) 원본을 `tools/build.py`로 변환한 것 |
| `config.js` | Supabase 연결값(동행 기록과 같은 프로젝트, 브라우저 공개용 anon 키) |
| `supabase.sql` | 답안 저장 테이블(mj_users, mj_docs)과 함수. 데이터 보호는 RLS와 학번·비밀번호 확인 함수가 담당 |
| `tools/build.py` | 아티팩트 원본 → 공개용 index.html 변환 |

## 저장 방식
- 학번 + 비밀번호(4자 이상)로 입장. 처음 입력한 비밀번호가 등록되며 bcrypt 해시로 저장, 5회 틀리면 10분 잠금.
- 답안·채점 기록(answers)은 본인만 쓰고, 다른 수험생에게는 동물 별칭으로만 보임. 학번은 공개되지 않음.
- 모범 답안(models)·답안 근거(insights)는 입장한 누구나 갱신, 의견(feedback)은 본인만 읽기.
- 30초마다 새 기록을 불러옴.

## 갱신(자동 연계)
Claude 연습실을 고칠 때마다 `python3 tools/build.py <원본>` 후 main 에 올리고, 같은 두 파일을 zip으로 Netlify imyong2-practice 의 Deploys 화면에 올립니다(배포 1회 15크레딧).

## Claude 연습실에서만 되는 것
AI 채점·AI 피드백·받아쓰기: https://claude.ai/artifact/KhMHQhR4S63VNEbjaxtEQe

## 원본과 매일 점검 (2026-12-11)
- 화면 원본: `src/app-source.html` (Claude 연습실 아티팩트와 같은 내용). 고친 뒤 `python3 tools/build.py src/app-source.html` 로 루트 `index.html` 을 만든다.
- 매일 점검: `.github/workflows/daily-check.yml` 이 한국 시간 16:17 에 GitHub 서버에서 사이트·서버 집계(mj_health)·AI 응답(mj-ai 점검 모드)을 확인해 `.github/last-check.txt` 에 남긴다. 교수님 컴퓨터가 꺼져 있어도 돈다.
- 카페 새 글: `.github/cafe-sources.txt` 의 게시판을 확인하고, 반영한 글은 `.github/cafe-seen.txt` 에 적는다. 반영 내용은 `data/cafe-updates.md` 에 쌓는다.
