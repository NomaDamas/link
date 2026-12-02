// src/의 템플릿과 문구로 언어별 정적 페이지를 만든다. 의존성 없이 Node만 있으면 된다.
//   node build.mjs          index.html, 언어 폴더(ko/ en/ cn/ jp/)와 그 아래 방문 분석 안내(privacy/),
//                           채널 폴더(threads/ x/ ...), 안내 주소(privacy/)를 다시 쓴다
//   node build.mjs --check  다시 쓰지 않고, 커밋된 파일이 src/와 어긋나면 실패한다
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SITE = "https://link.nomadamas.org";
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");

// 색과 글꼴 토큰은 src/tokens.css 한 곳에 두고, 링크 페이지와 안내 페이지 틀의 {{tokens}} 자리에 넣는다
const tokens = read("src/tokens.css").trimEnd();
const withTokens = (rel) => {
	const tpl = read(rel);
	if (!tpl.includes("{{tokens}}")) throw new Error(`${rel}: {{tokens}} 자리가 없습니다`);
	return tpl.replace("{{tokens}}", () => tokens);
};

const cfg = JSON.parse(read("src/strings.json"));
const page = withTokens("src/page.html");
const privacy = withTokens("src/privacy.html");
const root = read("src/root.html");
const langs = Object.keys(cfg.pages);
const favicon = page.match(/<link rel="icon"[^>]*>/)[0];
// GA4 쿠키 이름은 측정 ID에서 나온다. 안내 본문의 {{gaCookie}} 자리에 넣어 측정 ID를 바꾸면 네 언어 안내도 따라 바뀐다
const gaCookie = `_ga_${cfg.gaId.replace(/^G-/, "")}`;

// 빠진 값이 있으면 빈칸으로 두지 않고 멈춘다
function fill(tpl, vars, name) {
	return tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => {
		if (vars[key] === undefined) throw new Error(`${name}: {{${key}}}에 넣을 값이 없습니다`);
		return vars[key];
	});
}

const hreflang = [
	...langs.map((l) => `<link rel="alternate" hreflang="${cfg.pages[l].lang}" href="${SITE}/${l}/">`),
	`<link rel="alternate" hreflang="x-default" href="${SITE}/">`,
].join("\n");

// 언어 링크는 상대 경로라 임시 주소와 로컬 서버에서도 그대로 동작한다. tail은 언어 폴더 뒤에 붙는 경로와 쿼리다
const langLink = (l, from, current, tail = "") =>
	`<a href="${from}${l}/${tail}" hreflang="${cfg.pages[l].lang}" lang="${cfg.pages[l].lang}" data-lang="${l}"${current ? ' aria-current="page"' : ""}>${cfg.pages[l].name}</a>`;
const queryOf = (utm) =>
	Object.keys(utm).length ? `?${new URLSearchParams(utm).toString().replace(/&/g, "&amp;")}` : "";

// AutoRAG와 GitHub 칸의 별 수는 strings.json 값을 먼저 쓰고,
// 페이지가 열리면 GitHub API에서 지금 값으로 바꾼다. 페이지 스크립트의 같은 표기 규칙과 맞춘다
const STAR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>';
const starText = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));
const starBadge = (r, l) =>
	`<span class="star">${STAR}<span class="vh">${cfg.pages[l].starsLabel}</span><span data-stars="${r.repo}">${starText(r.stars)}</span></span>`;
const autorag = cfg.repos.AutoRAG;
const repoList = (l) =>
	cfg.pages[l].featured
		.map((name) => {
			const r = cfg.repos[name];
			if (!r) throw new Error(`${l}: featured의 ${name}이 repos에 없습니다`);
			return `<li><a class="repo" id="gh-${name.toLowerCase()}" href="https://github.com/${r.repo}"><span class="t"><b>${name}</b><em>${r.desc[l]}</em></span>${starBadge(r, l)}</a></li>`;
		})
		.join("\n          ");

// 언어 페이지에는 그 언어로 운영하는 계정만 남긴다. page.html의 <li data-accounts="ko">는 한국어로,
// <li data-accounts="en">은 영어로 운영하는 계정이고, 표시가 없는 칸은 모든 언어에 나온다.
// 남은 타일 수가 홀수면 마지막 타일을 한 줄로 넓히고, 나타나는 순서(--i)를 위에서부터 다시 매긴다
const ACCOUNT_LI = /^[ \t]*<li\b[^>]*\sdata-accounts="([a-z]+)"[^>]*>[\s\S]*?<\/li>\n/gm;
const accountSets = new Set([...page.matchAll(ACCOUNT_LI)].map((m) => m[1]));
function pageFor(accounts, name) {
	if (!accountSets.has(accounts)) throw new Error(`${name}: accounts "${accounts}"에 해당하는 칸이 src/page.html에 없습니다`);
	let html = page.replace(ACCOUNT_LI, (li, set) => (set === accounts ? li.replace(/\sdata-accounts="[a-z]+"/, "") : ""));
	const tiles = [...html.matchAll(/<li>(?=<a class="lk tile )/g)];
	if (tiles.length % 2) {
		const at = tiles.at(-1).index;
		html = `${html.slice(0, at)}<li class="wide">${html.slice(at + "<li>".length)}`;
	}
	let order = 0;
	return html.replace(/style="--i:\d+"/g, () => `style="--i:${order++}"`);
}

const outputs = {};
for (const l of langs) {
	const p = cfg.pages[l];
	outputs[`${l}/index.html`] = fill(
		pageFor(p.accounts, `${l}/index.html`),
		{
			...p,
			dir: l,
			gaId: cfg.gaId,
			clarityId: cfg.clarityId,
			hreflang,
			ogLocaleAlternates: langs
				.filter((x) => x !== l)
				.map((x) => `<meta property="og:locale:alternate" content="${cfg.pages[x].ogLocale}">`)
				.join("\n"),
			langCode: l.toUpperCase(),
			langNav: langs.map((x) => langLink(x, "../", x === l)).join("\n        "),
			autoragTagline: autorag.tagline,
			autoragHref: `https://github.com/${autorag.repo}`,
			autoragStars: starBadge(autorag, l),
			repoList: repoList(l),
			// 행사 카드는 conference가 있는 언어 페이지에만 AutoRAG 카드 위에 붙는다. 한국어 행사라 지금은 ko만 있다
			conferenceCard: p.conference
				? `
    <section class="event" aria-labelledby="event-title">
      <p class="event-when">${p.conference.when}</p>
      <h2 id="event-title">${p.conference.title}</h2>
      <p class="event-where">${p.conference.where}</p>
      <a class="event-action" id="autorag-conference" href="${p.conference.href}">
        <span>${p.conference.cta}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5"/></svg>
      </a>
    </section>`
				: "",
		},
		`${l}/index.html`,
	);
	// 방문 분석 안내는 언어 폴더 아래 privacy/에 둔다. 본문은 src/privacy/<언어>.html에 있다
	outputs[`${l}/privacy/index.html`] = fill(
		privacy,
		{
			...p,
			favicon,
			privacyDate: cfg.privacyDate,
			privacyBody: fill(read(`src/privacy/${l}.html`).trimEnd(), { gaCookie }, `src/privacy/${l}.html`),
		},
		`${l}/privacy/index.html`,
	);
}
// 첫 화면, 채널 주소, 안내 주소는 같은 틀을 쓴다. 한 단계 아래 폴더는 ../로 나가고,
// 채널 주소는 그 채널의 UTM을 덧씌우며, 안내 주소는 고른 언어 폴더 뒤에 privacy/를 붙인다
const rootPage = (rel, { base = "", utm = {}, path = "" } = {}) =>
	fill(
		root,
		{
			...cfg.root,
			hreflang,
			favicon,
			langs: JSON.stringify(langs),
			match: JSON.stringify(cfg.match),
			fallback: cfg.fallback,
			base,
			path,
			utm: JSON.stringify(utm),
			robots: base ? '\n<meta name="robots" content="noindex">' : "",
			fallbackLinks: langs.map((x) => langLink(x, base, false, path + queryOf(utm))).join("\n    "),
		},
		rel,
	);
outputs["index.html"] = rootPage("index.html");
outputs["privacy/index.html"] = rootPage("privacy/index.html", { base: "../", path: "privacy/" });

// 프로필에 거는 채널 주소. 폴더 이름이 곧 utm_source 값이다
const taken = new Set([...langs, "src", "privacy"]);
for (const source of cfg.profiles.sources) {
	if (taken.has(source)) throw new Error(`채널 이름 ${source}이 다른 폴더와 겹칩니다`);
	taken.add(source);
	outputs[`${source}/index.html`] = rootPage(`${source}/index.html`, {
		base: "../",
		utm: { utm_source: source, ...cfg.profiles.utm },
	});
}

if (process.argv.includes("--check")) {
	const stale = Object.entries(outputs)
		.filter(([rel, html]) => !existsSync(join(ROOT, rel)) || read(rel) !== html)
		.map(([rel]) => rel);
	if (stale.length) {
		console.error(`src/와 어긋난 파일: ${stale.join(", ")}. node build.mjs로 다시 만드세요.`);
		process.exit(1);
	}
	console.log("모든 페이지가 src/와 일치합니다.");
} else {
	for (const [rel, html] of Object.entries(outputs)) {
		mkdirSync(dirname(join(ROOT, rel)), { recursive: true });
		writeFileSync(join(ROOT, rel), html);
		console.log(`wrote ${rel}`);
	}
}
