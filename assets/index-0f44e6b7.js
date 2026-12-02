(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))a(s);new MutationObserver(s=>{for(const o of s)if(o.type==="childList")for(const c of o.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&a(c)}).observe(document,{childList:!0,subtree:!0});function r(s){const o={};return s.integrity&&(o.integrity=s.integrity),s.referrerPolicy&&(o.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?o.credentials="include":s.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function a(s){if(s.ep)return;s.ep=!0;const o=r(s);fetch(s.href,o)}})();const p=[{title:"谷村海那が語る日本代表デビューと横浜FMでの目標",url:"https://number.bunshun.jp/articles/-/872849",publishedAt:"2026-11-28T17:03:00+09:00"},{title:"写真で振り返る、鎌田大地との対戦前に見せた久保建英のプレー",url:"https://number.bunshun.jp/articles/-/872853",publishedAt:"2026-11-28T17:00:00+09:00"},{title:"ブラジル人記者が振り返る森保ジャパンの最終戦",url:"https://number.bunshun.jp/articles/-/872818",publishedAt:"2026-11-26T06:02:00+09:00"}].map(e=>({...e,source:"Number Web",category:"コラム"})),i={articles:[...p],videos:[],visibleArticles:6},h=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}),n=(e="")=>e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"),d=e=>{const t=new Date(e);return Number.isNaN(t.getTime())?"":h.format(t)},f=(e,t)=>`
  <article class="news-card ${t===0?"news-card--lead":""}">
    <a href="${n(e.url)}" target="_blank" rel="noopener noreferrer">
      <div class="news-card__media">
        ${e.image?`<img src="${n(e.image)}" alt="" loading="lazy" />`:'<div class="news-card__fallback">FOOTBALL</div>'}
        <span class="news-card__category">${n(e.category||"NEWS")}</span>
      </div>
      <div class="news-card__body">
        <p class="news-card__meta"><span>${n(e.source)}</span><time datetime="${n(e.publishedAt)}">${d(e.publishedAt)}</time></p>
        <h3>${n(e.title)}</h3>
        ${t===0&&e.summary?`<p class="news-card__summary">${n(e.summary)}</p>`:""}
        <span class="text-link">記事を読む</span>
      </div>
    </a>
  </article>`,u=()=>{const e=document.querySelector("#news-grid"),t=document.querySelector("#show-more"),r=i.articles.slice(0,i.visibleArticles);e.innerHTML=r.map(f).join(""),t.hidden=i.visibleArticles>=i.articles.length},g=e=>{const t=[...e];for(let r=t.length-1;r>0;r-=1){const a=Math.floor(Math.random()*(r+1));[t[r],t[a]]=[t[a],t[r]]}return t},m=()=>{const e=document.querySelector("#video-grid"),t=g(i.videos).slice(0,3);e.innerHTML=t.map((r,a)=>`
    <article class="video-card">
      <a href="${n(r.url)}" target="_blank" rel="noopener noreferrer">
        <div class="video-card__media">
          <img src="${n(r.thumbnail)}" alt="" loading="lazy" />
          <span class="play-button" aria-hidden="true"></span>
          <span class="video-card__number">0${a+1}</span>
        </div>
        <div class="video-card__body">
          <p>${n(r.channel)}</p>
          <h3>${n(r.title)}</h3>
          <time datetime="${n(r.publishedAt)}">${d(r.publishedAt)}</time>
        </div>
      </a>
    </article>`).join("")},b=()=>{u(),document.querySelector("#news-grid").insertAdjacentHTML("afterbegin",'<div class="error-card"><strong>自動更新の記事を読み込めませんでした。</strong><span>選んだ記事は引き続き読めます。</span></div>'),document.querySelector("#video-grid").innerHTML='<div class="error-card error-card--dark"><strong>動画を読み込めませんでした。</strong></div>',document.querySelector("#last-updated").textContent="取得エラー"},l=async e=>{const t=await fetch(e,{cache:"no-store",signal:AbortSignal.timeout(5e3)});if(!t.ok)throw new Error(`Content request failed: ${t.status}`);const r=await t.json();if(!Array.isArray(r.articles)||!r.articles.length||!Array.isArray(r.videos)||r.videos.length<3)throw new Error("Content is incomplete");return r},y=async()=>{try{const e="./data/content.json",t="https://raw.githubusercontent.com/riki-develop/riki-develop.github.io/master/public/data/content.json",r=location.hostname==="riki-develop.github.io"?await l(t).catch(()=>l(e)):await l(e);i.articles=[...r.articles,...p].sort((a,s)=>Date.parse(s.publishedAt)-Date.parse(a.publishedAt)),i.videos=r.videos,document.querySelector("#last-updated").textContent=`${d(r.generatedAt)} JST`,u(),m()}catch(e){console.error(e),b()}};document.querySelector("#show-more").addEventListener("click",()=>{i.visibleArticles+=6,u()});document.querySelector("#shuffle-videos").addEventListener("click",m);y();
