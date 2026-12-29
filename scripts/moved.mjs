import { mkdir, writeFile } from 'node:fs/promises';
import { origin, pages } from './site.mjs';

// An ordinary link keeps the old host available for future GitHub Pages projects.
for (const { path, label, title } of pages) {
  const dir = 'moved' + path;
  const url = origin + path;
  await mkdir(dir, { recursive: true });
  await writeFile(dir + 'index.html', `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}｜移転のお知らせ｜UNITED FOOTBALL TIMES</title>
  <link rel="canonical" href="${url}">
  <style>
    body{margin:0;background:#121318;color:#fafafa;font:1rem/1.8 system-ui,sans-serif}
    main{max-width:40rem;margin:14vh auto;padding:2rem}
    b{border-left:.35rem solid #ef3340;padding-left:.8rem;letter-spacing:.07em}
    h1{font-size:clamp(1.6rem,5vw,2.6rem);line-height:1.4}
    a{color:white;text-underline-offset:.25em;overflow-wrap:anywhere}
    .go{display:inline-block;background:#c61a32;padding:.8rem 1.5rem;text-decoration:none;font-weight:700}
    .go:hover,.go:focus{background:#a20f24}
  </style>
</head>
<body><main>
  <b>UNITED FOOTBALL TIMES</b>
  <h1>サイトを移転しました</h1>
  <p>「${title}」は新しいアドレスでご覧いただけます。ブックマークの変更をお願いします。</p>
  <p><a class="go" href="${url}">新サイトの${label}へ →</a></p>
  <p><a href="${url}">${url}</a></p>
</main></body>
</html>\n`);
}
