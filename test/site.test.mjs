// 커밋된 페이지가 지켜야 할 약속을 브라우저 없이 확인한다. node --test test/site.test.mjs로 돌린다.
// 레이아웃, 테마, 클릭 같은 브라우저 동작은 여기서 보지 않는다
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const cfg = JSON.parse(read("src/strings.json"));
const langs = Object.keys(cfg.pages);
const channels = cfg.profiles.sources;

const langPages = langs.map((l) => `${l}/index.html`);
const privacyPages = langs.map((l) => `${l}/privacy/index.html`);
const channelPages = channels.map((c) => `${c}/index.html`);
const redirectPages = ["index.html", "privacy/index.html", ...channelPages];
const all = [...langPages, ...privacyPages, ...redirectPages];

// 분석 도구를 부르는 코드. 안내 본문에 나오는 도메인 이름과 헷갈리지 않게 스크립트 주소와 호출만 본다
const LOADER = /googletagmanager\.com\/gtag\/js|clarity\.ms\/tag\/|gtag\(|window\.clarity/;
const GUARD = 'if (location.hostname !== "link.nomadamas.org") return;';
const NOINDEX = '<meta name="robots" content="noindex">';

test("채워지지 않은 {{자리}}가 없다", () => {
	for (const rel of all) assert.doesNotMatch(read(rel), /\{\{\w+\}\}/, rel);
});

test("분석 도구는 언어 페이지에서만, 실제 주소일 때만 부른다", () => {
	for (const rel of langPages) {
		const scripts = [...read(rel).matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
		const withLoader = scripts.filter((s) => LOADER.test(s));
		assert.ok(withLoader.length > 0, `${rel}: 분석 코드가 없음`);
		for (const s of withLoader) {
			const guard = s.indexOf(GUARD);
			assert.ok(guard > -1, `${rel}: 실제 주소 확인 없이 분석 코드를 부름`);
			assert.ok(guard < s.search(LOADER), `${rel}: 주소 확인보다 분석 코드가 먼저 나옴`);
		}
	}
	for (const rel of [...privacyPages, ...redirectPages]) assert.doesNotMatch(read(rel), LOADER, rel);
});

test("안내 페이지와 채널 주소는 검색에서 빼고, 언어 페이지와 첫 화면은 남긴다", () => {
	for (const rel of [...privacyPages, "privacy/index.html", ...channelPages]) assert.ok(read(rel).includes(NOINDEX), rel);
	for (const rel of [...langPages, "index.html"]) assert.ok(!read(rel).includes(NOINDEX), rel);
});

test("언어 페이지는 서로를 hreflang으로 가리키고, 하단에서 안내로 이어진다", () => {
	for (const rel of langPages) {
		const html = read(rel);
		for (const l of langs) {
			assert.ok(html.includes(`hreflang="${cfg.pages[l].lang}" href="https://link.nomadamas.org/${l}/"`), `${rel}: ${l}`);
		}
		assert.ok(html.includes('hreflang="x-default" href="https://link.nomadamas.org/"'), `${rel}: x-default`);
		assert.ok(html.includes('href="privacy/"'), `${rel}: 하단 안내 링크`);
	}
});

test("안내 페이지의 GA 쿠키 이름은 지금 쓰는 측정 ID와 맞다", () => {
	const cookie = `<code>_ga_${cfg.gaId.replace(/^G-/, "")}</code>`;
	for (const rel of privacyPages) assert.ok(read(rel).includes(cookie), `${rel}: ${cookie} 없음`);
});

test("안내 페이지는 갱신일을 적고, 바깥 링크는 모두 https다", () => {
	for (const l of langs) {
		const html = read(`${l}/privacy/index.html`);
		assert.ok(html.includes(`<time datetime="${cfg.privacyDate}">${cfg.pages[l].privacyUpdated}</time>`), l);
		for (const [, href] of html.matchAll(/<a href="(https?:[^"]+)"/g)) assert.ok(href.startsWith("https://"), `${l}: ${href}`);
	}
});

test("상대 링크가 모두 실제 파일을 가리킨다", () => {
	for (const rel of all) {
		for (const [, href] of read(rel).matchAll(/href="([^"]+)"/g)) {
			if (/^(https?:|data:|#|mailto:)/.test(href)) continue;
			let target = normalize(join(dirname(rel), href.split(/[?#]/)[0]));
			if (target.endsWith("/") || target === ".") target = join(target, "index.html");
			assert.ok(existsSync(join(ROOT, target)), `${rel}: ${href} -> ${target}`);
		}
	}
});

test("행사 카드가 있으면 맨 위에, 그다음 AutoRAG 저장소 링크 하나를 Dazzi와 채널보다 먼저 보여 준다", () => {
	for (const l of langs) {
		const html = read(`${l}/index.html`);
		const main = html.match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? "";
		const links = [...main.matchAll(/<a\b[^>]*\bid="([^"]+)"[^>]*\bhref="([^"]+)"/g)];
		const conference = cfg.pages[l].conference;
		const head = [
			...(conference ? [["autorag-conference", conference.href]] : []),
			["gh-autorag", "https://github.com/Marker-Inc-Korea/AutoRAG"],
			["dazzi", "https://dazziapp.com/"],
			["github", "https://github.com/NomaDamas"],
		];
		assert.deepEqual(links.slice(0, head.length).map(([, id, href]) => [id, href]), head, l);
		assert.equal(main.includes('id="autorag-conference"'), Boolean(conference), l);
		if (conference) {
			for (const key of ["when", "title", "where", "cta"]) assert.ok(main.includes(`>${conference[key]}</`), `${l} ${key}`);
			assert.ok(main.indexOf('class="event"') < main.indexOf('class="feature"'), l);
		}
		assert.equal([...html.matchAll(/\bid="gh-autorag"/g)].length, 1, l);
		assert.ok(main.includes('<p lang="en">Stop organizing. Ask your files.</p>'), l);
		assert.ok(main.includes(`<span>${cfg.pages[l].autoragGitHubLabel}</span>`), l);
		assert.ok(main.includes('data-stars="Marker-Inc-Korea/AutoRAG"'), l);
	}
});

test("언어 페이지마다 채널 목록 밖에 이름이 있는 Discord 초대 링크를 하나만 둔다", () => {
	for (const l of langs) {
		const html = read(`${l}/index.html`);
		const invites = [...html.matchAll(/<a\b[^>]*\bhref="https:\/\/discord\.gg\/[^"\s]+"[^>]*>[\s\S]*?<\/a>/g)];
		assert.equal(invites.length, 1, l);
		const [link] = invites[0];
		assert.ok(link.includes('id="autorag-discord"') && link.includes('href="https://discord.gg/P4DYXfmSAs"'), l);
		assert.ok(link.includes(`aria-label="${cfg.pages[l].discordLabel}"`) && cfg.pages[l].discordLabel, l);
		assert.doesNotMatch(html.match(/<main>([\s\S]*?)<\/main>/)[1], /id="autorag-discord"/, l);
		// 로고는 장식이라 보조기술에는 숨기고, 이름은 링크의 aria-label이 진다. 유리 배경은 CSS가 그리므로 이미지 파일을 부르지 않는다
		assert.match(link, /<svg viewBox="0 0 65 48" aria-hidden="true"><path d="M[^"]+"\/><\/svg>/, `${l}: 로고`);
		assert.doesNotMatch(link, /<img\b/, `${l}: 이미지 파일`);
	}
	for (const rel of [...privacyPages, ...redirectPages]) assert.doesNotMatch(read(rel), /id="autorag-discord"/, rel);
});

test("Instagram과 YouTube는 한 칸에 한국어 계정과 영어 계정 링크를 함께 둔다", () => {
	const pairs = [
		["Instagram", "instagram-korea", "instagram"],
		["YouTube", "youtube", "youtube-global"],
	];
	for (const l of langs) {
		const html = read(`${l}/index.html`);
		const cards = [...html.matchAll(/<li><div class="duo rise"[^>]*>([\s\S]*?)<\/div><\/li>/g)].map((m) => m[1]);
		assert.equal(cards.length, pairs.length, `${l}: 묶은 칸 수`);
		pairs.forEach(([name, koId, enId], i) => {
			assert.ok(cards[i].includes(`<b>${name}</b>`), `${l}: ${name} 칸 이름`);
			const links = [...cards[i].matchAll(/<a id="([^"]+)" href="([^"]+)" rel="me" lang="(\w+)" aria-label="([^"]+)">([^<]+)</g)];
			assert.deepEqual(links.map((m) => m[1]), [koId, enId], `${l}: ${name} 링크 순서`);
			const [ko, en] = links;
			assert.ok(ko[2].includes("nomadamas_korea") && en[2].includes("nomadamas_global"), `${l}: ${name} 계정`);
			// 보이는 글자가 접근성 이름에 들어 있어야 하고, 화면에 없는 계정 이름은 접근성 이름이 알려 준다
			assert.deepEqual([ko[5], en[5]], ["한국어", "English"], `${l}: ${name} 링크 글자`);
			assert.deepEqual([ko[4], en[4]], [`${name} 한국어 @nomadamas_korea`, `${name} English @nomadamas_global`], `${l}: ${name} 접근성 이름`);
			for (const id of [koId, enId]) assert.equal(html.split(`id="${id}"`).length, 2, `${l}: ${id}는 한 번만`);
		});
	}
});

test("채널 주소는 폴더 이름을 utm_source로 붙인다", () => {
	for (const c of channels) assert.ok(read(`${c}/index.html`).includes(`"utm_source":"${c}"`), c);
});
