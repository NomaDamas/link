# link

NomaDamas의 GitHub와 SNS 채널을 한 장에 모은 페이지입니다. 한국어, 영어, 중국어(간체), 일본어로 냅니다.

https://link.nomadamas.org

## 구성

- `src/page.html`이 언어별 페이지의 틀이고, 언어마다 달라지는 문구는 `src/strings.json`에 있습니다.
- 색과 글꼴 토큰은 `src/tokens.css` 한 곳에 있고, 빌드가 링크 페이지와 안내 페이지 틀의 `{{tokens}}` 자리에 넣습니다. 색을 바꿀 때는 이 파일만 고치면 됩니다.
- `node build.mjs`가 이것들을 합쳐 언어 폴더 `ko/`, `en/`, `cn/`, `jp/`와 그 아래 방문 분석 안내(`privacy/`), 채널 폴더(`threads/`, `x/` 등, 아래 "프로필에 거는 주소"), 첫 화면 `index.html`, 안내 주소 `privacy/index.html`을 만듭니다. Node만 있으면 되고 설치할 패키지는 없습니다.
- 만든 파일도 커밋합니다. GitHub Pages가 빌드 단계 없이 `main` 브랜치 루트를 그대로 배포하기 때문입니다.
- 머지하면 보통 1분 안에 배포가 시작됩니다. 몇 분이 지나도 `gh api repos/NomaDamas/link/pages/builds/latest`의 `commit`이 그대로면, GitHub 장애로 웹훅이 밀렸을 수 있습니다(githubstatus.com에서 확인). 그때는 `gh api -X POST repos/NomaDamas/link/pages/builds`로 배포를 직접 겁니다. 이 저장소는 Actions가 아니라 브랜치에서 바로 배포하는 방식이라, 이 요청이 main의 최신 커밋을 배포합니다.
- 만든 파일을 직접 고치면 다음 빌드에서 덮어써집니다. `src/`를 고치고 `node build.mjs`를 돌린 뒤, `node build.mjs --check`가 통과하는지 보면 됩니다.
- 커스텀 도메인은 Pages 설정에서 걸며, 걸면 GitHub이 `CNAME` 파일을 main에 커밋합니다. `.nojekyll`은 Jekyll 처리를 끄는 빈 파일입니다.
- DNS는 Cloudflare에서 `link` CNAME을 `nomadamas.github.io`로 두고 프록시는 끕니다. blog.nomadamas.org와 같은 방식입니다.
- 커스텀 도메인을 빼면 GitHub Pages가 조직 사이트 도메인 아래 `blog.nomadamas.org/link/`로 보여 줍니다.

## 언어

- 첫 화면 `/`는 내용 없이 언어만 골라 해당 페이지로 옮깁니다. 고르는 순서는 다음과 같습니다.
    1. 방문자가 페이지 오른쪽 위 언어 토글에서 직접 고른 언어 (`localStorage`의 `nd-lang`)
    2. 브라우저 언어 (`ko`는 `ko/`, `en`은 `en/`, `zh`는 `cn/`, `ja`는 `jp/`)
    3. 둘 다 없으면 `en/`
- 옮길 때 쿼리와 해시를 그대로 붙이므로 프로필 주소의 UTM이 남습니다. 주소는 상대 경로라 임시 주소에서도 맞게 갑니다.
- 언어 페이지는 `hreflang`으로 서로를 가리키고, `x-default`는 첫 화면입니다.
- 슬로건 `build fun things`는 모든 언어에서 영어 그대로 둡니다. 그 아래 한 줄 소개만 언어별로 씁니다.
- 언어를 더하려면 `src/strings.json`의 `pages`에 항목을 하나 넣고, `match`에 브라우저 언어 코드를 이은 뒤 다시 빌드하면 됩니다. 그 언어의 안내 본문 `src/privacy/<언어>.html`이 없으면 빌드가 멈춥니다.

## 링크 고치기

- `src/page.html`의 `<ul class="links">` 안에서 `<a>` 하나가 채널 하나입니다. 고친 뒤 다시 빌드합니다.
- 목록은 두 칸 bento입니다. GitHub와 블로그처럼 한 줄을 다 쓰는 칸은 `<li class="wide">`, 반 칸 타일은 `<a class="lk tile">`입니다. 타일 수가 홀수면 빌드가 마지막 타일에 `wide`를 붙여 빈칸을 남기지 않습니다.
- 언어 페이지에는 그 언어로 운영하는 계정만 보여 줍니다. `<li data-accounts="ko">`는 한국어로 운영하는 계정(블로그, Threads, Instagram과 YouTube의 `@nomadamas_korea`, LinkedIn, Facebook)이고, `<li data-accounts="en">`은 영어로 운영하는 계정(X, Instagram과 YouTube의 `@nomadamas_global`, TikTok)입니다. 표시가 없는 칸(GitHub)은 모든 언어에 나옵니다.
- 어느 쪽을 보여 줄지는 `src/strings.json`의 언어 페이지 `accounts`가 정합니다. 한국어 페이지는 `ko`, 영어와 중국어, 일본어 페이지는 `en`입니다. 다른 쪽 계정은 오른쪽 위 언어 토글로 페이지를 바꿔서 봅니다.
- 계정의 운영 언어가 바뀌거나 계정을 더하면 `data-accounts`와 언어 페이지의 `description`을 함께 고칩니다. `description`에는 그 페이지에 나오는 채널만 적습니다.
- `style="--i:N"`(나타나는 순서)은 빌드가 언어 페이지마다 위에서부터 다시 매깁니다. 틀에는 위에서부터 차례로 적어 두면 됩니다.
- 같은 주소가 `<head>`의 JSON-LD `sameAs`에도 있으니 함께 고치면 됩니다.
- `<a>`의 `id`는 GA에서 링크를 가르는 값이라, 기존 링크의 `id`는 바꾸지 않는 편이 좋습니다.

### AutoRAG와 GitHub 칸

- 채널 목록 위에는 AutoRAG 카드를 둡니다. 제목 바로 아래 모든 언어에서 같은 영어 원라이너를 보여 줍니다. 첫 링크(`id="gh-autorag"`)는 `Marker-Inc-Korea/AutoRAG` 저장소를 엽니다. 보조 링크(`id="dazzi"`)는 AutoRAG를 써 볼 수 있는 Dazzi 사이트를 엽니다.
- AutoRAG 커뮤니티 초대는 카드나 채널 목록에 넣지 않고 화면 오른쪽 아래의 유리 Discord 로고 버튼(`id="autorag-discord"`) 하나로 연결합니다. 주소와 로고는 `src/page.html`, 네 언어의 접근성 이름은 `discordLabel`에 있습니다. 새 위젯이나 스크립트는 부르지 않습니다.
- 버튼은 뒤 내용이 비쳐 보이는 반투명 유리입니다. 밝은 테마는 옅은 유리에 Discord 파란색(`#5865F2`) 로고, 어두운 테마는 어두운 유리에 흰 로고이고, 색은 `src/tokens.css`의 `--glass`, `--glass-line`, `--glass-mark`, `--glass-shadow`, `--glass-shine`, `--glass-filter`, `--glass-halo`에 있습니다. `--glass-shine`은 왼쪽 위에 비치는 빛으로, 뒤에 아무것도 없는 빈 배경에서도 유리로 보이게 합니다. 반투명이라 뒤 배경에 따라 로고 대비가 달라지므로, `--glass-filter`가 뒤 배경을 밝은 테마에서는 조금 밝게, 어두운 테마에서는 조금 어둡게 하고, 로고 둘레의 `--glass-halo`(밝은 테마는 흰 테두리, 어두운 테마는 어두운 그림자)가 윤곽을 남깁니다. 유리 값을 바꾸면 흰 배경, 노란 버튼, 행사 버튼 위에서 로고가 보이는지 다시 확인합니다. 흐림 효과를 못 쓰는 브라우저와 투명도를 줄여 달라는 설정에서는 불투명한 면으로 채웁니다.
- AutoRAG 카드 위에는 행사 카드를 둘 수 있습니다. 언어 페이지의 `conference`(`when`, `title`, `where`, `cta`, `href`)가 있을 때만 붙고, 신청 버튼의 `id`는 `autorag-conference`입니다. 지금은 한국어 페이지에만 2026-12-14 AutoRAG Agent 오픈소스 컨퍼런스 Luma 신청 페이지를 둡니다. 한국어 행사라 다른 언어에는 넣지 않았습니다. 행사가 끝나면 `conference`를 지우고 다시 빌드합니다.
- 저장소로 바로 보내면 조직 페이지를 거치지 않습니다. GitHub 쪽에서 유입 사이트를 볼 수 있는 저장소라면 조직 페이지를 거쳐 `github.com`으로 덮이지 않고 `link.nomadamas.org`에서 온 방문을 구분할 수 있습니다.
- `src/strings.json`의 `repos`에 보이는 이름, 저장소 경로(`repo`, 조직이 달라도 됩니다), 별 수, 언어별 한 줄 소개를 둡니다. `repos.AutoRAG.tagline`은 공통 원라이너이며, 언어 페이지의 `autoragGitHubLabel`, `dazziLabel`은 AutoRAG 카드의 링크 문구입니다.
- 채널 목록 첫 칸은 GitHub 조직 링크(`id="github"`)와 대표 저장소 줄을 묶습니다. 언어 페이지의 `featured`가 저장소 순서를 정합니다. 한국어 페이지는 k-skill, CozyClay 순이고, 다른 언어는 역순입니다.
- 한 줄 소개는 320px 폭에서 한 줄에 들어가게 씁니다. 일본어는 같은 글자 수여도 한국어보다 넓어 더 짧게 써야 합니다.
- 별 수는 `repos.<이름>.stars` 값을 먼저 보여 주고, 페이지가 열리면 GitHub API(로그인 없이 IP당 시간당 60회)에서 지금 값으로 바꿉니다. 응답이 없으면 적어 둔 값이 남으니, 저장소를 더하거나 바꿀 때 `gh api repos/<소유자>/<저장소> --jq .stargazers_count`로 그 자리에서 조회한 값을 넣습니다.
- 저장소 링크의 `id`는 `gh-<보이는 이름 소문자>`입니다(`gh-autorag`, `gh-k-skill`, `gh-cozyclay`).

## 측정 (GA4)

- 링크 페이지 전용 속성 `NomaDamas 링크`를 씁니다. 측정 ID는 `G-MFW4Z6SCDS`(`src/strings.json`의 `gaId`)이고, 블로그 속성(`G-DQ27HZKST3`)과 데이터가 섞이지 않습니다.
- 2026-10-13에 이전 조직 Google 계정을 쓸 수 없게 되어, 그 계정 하나만 관리자였던 속성(`G-QG2DERJBRQ`)을 새 계정으로 다시 만들었습니다. 이전 데이터는 옮기지 못했습니다. 같은 일을 막으려면 관리자를 둘 이상 두어야 합니다.
- 스트림 설정은 로그인 없이 공개 태그로 확인할 수 있습니다. `curl -s "https://www.googletagmanager.com/gtag/js?id=<측정 ID>"`에 향상된 측정(`__ccd_em_*`), 맞춤 이벤트(`__ogt_event_create`), 주요 이벤트(`__ccd_conversion_marking`) 설정이 실려 나옵니다.
- 태그는 `link.nomadamas.org`에서 열렸을 때만 불러옵니다. 임시 주소 `blog.nomadamas.org/link/`와 로컬 미리보기는 집계하지 않습니다.
- 첫 화면 `/`에는 태그가 없습니다. 첫 화면이 원래 리퍼러를 `sessionStorage`의 `nd-ref`에 남기고, 옮겨 간 언어 페이지가 그 값을 `page_referrer`로 보냅니다. 그래서 유입 경로가 `link.nomadamas.org` 자신으로 덮이지 않습니다.
- 데이터 보관 기간은 14개월입니다(기본값 2개월에서 바꿈).
- 링크 클릭은 향상된 측정의 이탈 클릭이 `click` 이벤트(`outbound` = true)로 남깁니다. 어느 링크인지는 `link_id`(gh-autorag, dazzi, autorag-conference, autorag-discord, github, gh-k-skill, gh-cozyclay, blog, threads, x, instagram-korea, instagram, youtube, youtube-global, linkedin, tiktok, facebook)와 `link_url`로 볼 수 있습니다. 언어 페이지마다 나오는 채널이 달라 한국어 계정 클릭은 `/ko/`에서만, 영어 계정 클릭은 나머지 언어 페이지에서만 쌓입니다. 계정을 이어서 세려고 `instagram`은 영어 `@nomadamas_global`(옛 `@n0madamas`), `threads`는 `@nomadamas_korea`(2026-10-21에 `@n0madamas`에서 핸들만 바뀐 같은 계정), `youtube`는 한국어 `@nomadamas_korea`를 가리킵니다.
- GitHub로 나간 클릭은 맞춤 이벤트 `github_click`(`event_name` 같음 `click`, `link_domain` 같음 `github.com`)으로 따로 세고 주요 이벤트로 표시해 두었습니다. 블로그 속성과 같은 정의입니다. AutoRAG 카드, 조직 링크와 다른 저장소 줄 클릭이 모두 들어갑니다. AutoRAG만 볼 때는 이탈 클릭의 `link_id=gh-autorag`로 좁힙니다. 이 값으로 GitHub에서 실제로 누른 스타를 세지는 못합니다.
- 저장소 줄로 나간 방문은 GitHub 쪽에서도 `gh api repos/NomaDamas/<저장소>/traffic/popular/referrers`의 `link.nomadamas.org`로 볼 수 있습니다. 최근 14일, 상위 10개 사이트만 나오므로 방문이 적으면 목록에 오르지 않습니다. AutoRAG는 `Marker-Inc-Korea` 저장소라 읽기 권한만 있고, 이 API가 403을 돌려줍니다. AutoRAG로 나간 클릭은 GA로만 셉니다.
- 언어별로 보려면 페이지 경로 `/ko/`, `/en/`, `/cn/`, `/jp/`로 거르면 됩니다.

## 측정 (Clarity)

- 히트맵과 방문 재생은 Microsoft Clarity 프로젝트 `NomaDamas 링크`가 맡습니다. 프로젝트 ID는 `ytxqbp0xlk`(`src/strings.json`의 `clarityId`)이고, 블로그 프로젝트(`ymsihkybmh`)와 따로 둡니다.
- 2026-10-13에 이전 조직 계정이 새 조직 계정을 팀에 초대해 두 프로젝트를 넘겼습니다. GA4와 달리 프로젝트 ID와 쌓인 데이터는 그대로입니다. 관리자도 GA4처럼 둘 이상 두어야 합니다.
- 불러오는 조건은 GA와 같습니다. `link.nomadamas.org`의 언어 페이지에서만 불러오고, 첫 화면과 채널 주소, 안내 페이지에는 없습니다.
- 언어 페이지는 첫 화면에서 넘어오므로 Clarity가 보는 리퍼러는 첫 화면 주소입니다. 그래서 `nd-ref`의 원래 리퍼러에서 사이트 이름만 뽑아 맞춤 태그 `entry_referrer`로 남깁니다(리퍼러가 비었으면 `(direct)`). 대시보드 필터의 맞춤 태그에서 고를 수 있습니다. 채널 주소로 들어온 방문은 UTM이 주소에 남아 있어 따로 손댈 것이 없습니다.
- 설정은 블로그 프로젝트와 같습니다. 쿠키 켜짐, 봇 감지 켜짐, 마스킹 "균형 잡힘"(기본)이고, 업계는 "기타"입니다.
- 유럽경제지역, 영국, 스위스 방문자에게는 Clarity가 동의 신호를 기다리는 동의 모드가 기본으로 켜져 있습니다. 이 사이트는 동의 신호를 보내지 않으므로 그 지역 방문은 쿠키 없이 페이지마다 따로 기록됩니다.
- 보관 기간은 Clarity가 정합니다. 방문 재생 30일, 히트맵과 클릭 9개월입니다.

## 방문 분석 안내

GA4 약관은 사이트에 Google 애널리틱스를 쓴다는 사실과 쿠키 사용을 알리도록 요구합니다. Clarity 약관은 Microsoft 같은 제3자가 방문자의 개인정보를 모을 수 있다는 것, Microsoft가 Microsoft Advertising 제공을 위해 그 정보를 모으거나 받는다는 것, 거부 방법, Microsoft 개인정보처리방침 링크를 안내하도록 요구합니다. 그래서 언어마다 안내 페이지를 둡니다.

- 주소는 `/ko/privacy/`, `/en/privacy/`, `/cn/privacy/`, `/jp/privacy/`이고, 각 언어 페이지 하단 링크에서 들어갑니다. `/privacy/`는 첫 화면처럼 언어를 골라 해당 안내로 옮깁니다.
- 틀은 `src/privacy.html`, 본문은 `src/privacy/<언어>.html`입니다. 제목, 하단 링크 문구, 갱신일 표기는 `src/strings.json`의 `privacyLabel`, `privacyTitle`, `privacyDescription`, `privacyUpdated`에, 기계가 읽는 갱신일은 `privacyDate`에 있습니다.
- 안내 페이지에는 GA와 Clarity를 싣지 않고 `noindex`를 겁니다.
- 측정 ID, 프로젝트 ID, 이벤트, 쿠키, 보관 기간, 브라우저 저장 값(`nd-lang`, `nd-theme`, `nd-ref`) 가운데 하나라도 바뀌면 네 언어 본문과 갱신일을 함께 고칩니다. 실제로 켜진 도구만 적습니다.
- GA 쿠키 이름(`_ga_` 뒤에 측정 ID의 `G-` 뒷부분)은 빌드가 `gaId`에서 만들어 본문의 `{{gaCookie}}` 자리에 넣습니다. 측정 ID만 바꿀 때는 본문은 그대로 두고 갱신일만 고치면 됩니다.
- 본문의 쿠키 만료 기간은 2026-10-07에 실제 브라우저로 잰 값입니다(`_clck` 365일, `_clsk` 1일, Microsoft 쪽 `MUID` 390일, `CLID` 365일). Clarity 쿠키 문서에는 만료 기간이 없습니다.

## 프로필에 거는 주소

인앱 브라우저는 리퍼러를 비우는 경우가 많습니다. 프로필마다 채널 주소를 걸어 두면 GA4의 세션 소스가 채널별로 갈립니다. 언어는 채널 주소가 골라 주므로 채널마다 주소 하나씩만 걸면 됩니다.

| 프로필 | 거는 주소 |
|---|---|
| Threads | `https://link.nomadamas.org/threads` |
| X | `https://link.nomadamas.org/x` |
| LinkedIn | `https://link.nomadamas.org/linkedin` |
| Instagram 영어 `@nomadamas_global` | `https://link.nomadamas.org/instagram` |
| Instagram 한국어 `@nomadamas_korea` | `https://link.nomadamas.org/instagram-korea` |
| YouTube 한국어 `@nomadamas_korea` | `https://link.nomadamas.org/youtube` |
| YouTube 영어 `@nomadamas_global` | `https://link.nomadamas.org/youtube-global` |
| TikTok | `https://link.nomadamas.org/tiktok` |
| Facebook | `https://link.nomadamas.org/facebook` |

- 채널 주소는 첫 화면과 똑같이 언어를 골라 옮기면서 `utm_source=<폴더 이름>&utm_medium=social&utm_campaign=profile`을 붙입니다. 들어올 때 붙어 있던 다른 쿼리(Meta가 덧붙이는 `utm_content`, `fbclid` 등)는 그대로 넘깁니다.
- 채널 주소는 검색에 잡히지 않게 `noindex`를 겁니다.
- YouTube와 Instagram은 언어별로 계정이 둘이라 주소도 둘입니다. 폴더 이름은 페이지의 `link_id`와 같게 맞췄습니다(`instagram`은 영어, `youtube`는 한국어 계정).
- 채널을 더하려면 `src/strings.json`의 `profiles.sources`에 이름을 넣고 다시 빌드합니다. 언어 폴더와 같은 이름이면 빌드가 멈춥니다.
- 예전 형식인 `https://link.nomadamas.org/?utm_source=<채널>&utm_medium=social&utm_campaign=profile`도 그대로 동작합니다.

## 검사

- `node build.mjs --check`는 커밋된 페이지가 `src/`와 같은지 봅니다.
- `node --test test/site.test.mjs`는 브라우저 없이 페이지가 지켜야 할 약속을 봅니다. 채워지지 않은 자리, 분석 도구가 언어 페이지에서 실제 주소일 때만 불리는지, 안내 페이지의 GA 쿠키 이름이 측정 ID와 맞는지, 안내 페이지와 채널 주소의 `noindex`, hreflang, 상대 링크가 실제 파일을 가리키는지, 채널 주소의 `utm_source`를 확인합니다. 레이아웃이나 클릭 같은 브라우저 동작은 보지 않습니다.
- PR과 main 푸시마다 GitHub Actions(`.github/workflows/check.yml`)가 둘을 돌립니다. GitHub Pages는 이 검사와 상관없이 main을 그대로 배포하므로, main에서 실패하면 바로 고칩니다.
