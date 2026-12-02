(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const n of s)if(n.type==="childList")for(const c of n.addedNodes)c.tagName==="LINK"&&c.rel==="modulepreload"&&i(c)}).observe(document,{childList:!0,subtree:!0});function r(s){const n={};return s.integrity&&(n.integrity=s.integrity),s.referrerPolicy&&(n.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?n.credentials="include":s.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function i(s){if(s.ep)return;s.ep=!0;const n=r(s);fetch(s.href,n)}})();const a={articles:[],videos:[],visibleArticles:6},p=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}),o=(e="")=>e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"),d=e=>{const t=new Date(e);return Number.isNaN(t.getTime())?"":p.format(t)},h=(e,t)=>`
  <article class="news-card ${t===0?"news-card--lead":""}">
    <a href="${o(e.url)}" target="_blank" rel="noopener noreferrer">
      <div class="news-card__media">
        ${e.image?`<img src="${o(e.image)}" alt="" loading="lazy" />`:'<div class="news-card__fallback">FOOTBALL</div>'}
        <span class="news-card__category">${o(e.category||"NEWS")}</span>
      </div>
      <div class="news-card__body">
        <p class="news-card__meta"><span>${o(e.source)}</span><time datetime="${o(e.publishedAt)}">${d(e.publishedAt)}</time></p>
        <h3>${o(e.title)}</h3>
        ${t===0&&e.summary?`<p class="news-card__summary">${o(e.summary)}</p>`:""}
        <span class="text-link">記事を読む</span>
      </div>
    </a>
  </article>`,u=()=>{const e=document.querySelector("#news-grid"),t=document.querySelector("#show-more"),r=a.articles.slice(0,a.visibleArticles);e.innerHTML=r.map(h).join(""),t.hidden=a.visibleArticles>=a.articles.length},f=e=>{const t=[...e];for(let r=t.length-1;r>0;r-=1){const i=Math.floor(Math.random()*(r+1));[t[r],t[i]]=[t[i],t[r]]}return t},m=()=>{const e=document.querySelector("#video-grid"),t=f(a.videos).slice(0,3);e.innerHTML=t.map((r,i)=>`
    <article class="video-card">
      <a href="${o(r.url)}" target="_blank" rel="noopener noreferrer">
        <div class="video-card__media">
          <img src="${o(r.thumbnail)}" alt="" loading="lazy" />
          <span class="play-button" aria-hidden="true"></span>
          <span class="video-card__number">0${i+1}</span>
        </div>
        <div class="video-card__body">
          <p>${o(r.channel)}</p>
          <h3>${o(r.title)}</h3>
          <time datetime="${o(r.publishedAt)}">${d(r.publishedAt)}</time>
        </div>
      </a>
    </article>`).join("")},g=()=>{document.querySelector("#news-grid").innerHTML='<div class="error-card"><strong>最新情報を読み込めませんでした。</strong><span>少し時間をおいて再読み込みしてください。</span></div>',document.querySelector("#video-grid").innerHTML='<div class="error-card error-card--dark"><strong>動画を読み込めませんでした。</strong></div>',document.querySelector("#last-updated").textContent="取得エラー"},l=async e=>{const t=await fetch(e,{cache:"no-store",signal:AbortSignal.timeout(5e3)});if(!t.ok)throw new Error(`Content request failed: ${t.status}`);const r=await t.json();if(!Array.isArray(r.articles)||!r.articles.length||!Array.isArray(r.videos)||r.videos.length<3)throw new Error("Content is incomplete");return r},y=async()=>{try{const e="./data/content.json",t="https://raw.githubusercontent.com/riki-develop/riki-develop.github.io/master/public/data/content.json",r=location.hostname==="riki-develop.github.io"?await l(t).catch(()=>l(e)):await l(e);a.articles=r.articles,a.videos=r.videos,document.querySelector("#last-updated").textContent=`${d(r.generatedAt)} JST`,u(),m()}catch(e){console.error(e),g()}};document.querySelector("#show-more").addEventListener("click",()=>{a.visibleArticles+=6,u()});document.querySelector("#shuffle-videos").addEventListener("click",m);y();
