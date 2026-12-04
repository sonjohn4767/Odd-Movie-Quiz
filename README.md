# 영화 이상하게 설명하기 퀴즈

송년회용 퀴즈 사이트예요. 참가자 결과와 퀴즈 평가는 Vercel 함수가 Upstash Redis에 저장해요.

## 구성
- `index.html`: 퀴즈 화면. 진행자 집계는 `사이트주소/#admin`에서 볼 수 있어요.
- `api/save.js`: 풀이 결과와 평가를 저장해요.
- `api/stats.js`: 진행자 비밀번호가 맞을 때 전체 기록을 돌려줘요.
- `api/_redis.js`: Redis 호출을 담당해요. 이 파일은 함수로 배포되지 않아요.

## 배포 순서
1. 이 폴더를 GitHub 저장소에 올리고, Vercel에서 **Add New → Project**를 눌러 그 저장소를 가져와요. 빌드 설정은 기본값 그대로 두면 돼요.
2. Vercel 프로젝트에서 **Storage → Create Database → Upstash for Redis**(무료 요금제)를 만들고 이 프로젝트에 연결해요. `KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어가요.
3. **Settings → Environment Variables**에 `ADMIN_PASSWORD`를 추가해요. 진행자 화면 비밀번호예요.
4. **Deployments**에서 다시 배포(Redeploy)해요. 환경 변수는 다시 배포해야 적용돼요.
5. `사이트주소/#admin`에 들어가서 비밀번호를 넣고 집계가 보이는지 확인해요.

## 문제 바꾸기
`index.html` 안의 `const Q=[ ... ]` 목록을 고치면 돼요. 문제마다 아래 항목이 있어요.
- `t`: 정답 화면에 보이는 제목
- `a`: 정답으로 인정할 표기들 (띄어쓰기, 기호, 대소문자는 무시돼요)
- `q`: 이상한 설명
- `h`: 힌트 3단계
