import type { APIRoute } from 'astro';

export const prerender = true;

export const GET: APIRoute = async () => {
  const site = 'https://ttalkkak.com';

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>딸깍 - AI 소식을 누구보다 빠르게</title>
    <description>AI 소식, 바이브코딩 팁, 연구자료를 누구보다 빠르게 전하는 큐레이션 사이트</description>
    <link>${site}</link>
    <language>ko</language>
    <atom:link href="${site}/feed.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  </channel>
</rss>`;

  return new Response(rss.trim(), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
