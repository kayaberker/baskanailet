function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderSharePage(data, cardUrl) {
  const escapedTitle = esc(data.title);
  const ogTitle = `${escapedTitle}${
    data.days_count > 0
      ? ` — ${data.days_count} gündür çözülmedi`
      : ' — bugün bildirildi'
  }`;
  const escapedDesc = esc([data.location_text, `${data.total_reporters ?? 1} kişi bildirdi`]
    .filter(Boolean)
    .join(' · '));

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${ogTitle} — Baskana İlet</title>
  <meta property="og:title" content="${ogTitle}">
  <meta property="og:description" content="${escapedDesc}">
  <meta property="og:image" content="${esc(cardUrl)}">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${esc(cardUrl)}">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#0f0f1a;color:#fff;font-family:system-ui,sans-serif;min-height:100vh;
      display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;gap:16px}
    .logo{color:#aaa;font-size:11px;letter-spacing:2px}
    img{max-width:600px;width:100%;border-radius:8px}
    .meta{color:#888;font-size:13px;text-align:center}
    button{background:#e74c3c;color:#fff;border:none;padding:14px 36px;border-radius:8px;
      font-size:17px;font-weight:700;cursor:pointer}
    button:hover{background:#c0392b}
  </style>
</head>
<body>
  <div class="logo">BASKANA İLET</div>
  <img src="${esc(cardUrl)}" alt="${esc(data.title)}">
  <div class="meta">${escapedDesc}</div>
  <button id="btn">📤 Paylaş</button>
  <script>
    (function(){
      var btn=document.getElementById('btn');
      var cardUrl=${JSON.stringify(cardUrl)};
      var title=${JSON.stringify(ogTitle)};
      var text=${JSON.stringify(escapedDesc)};
      function download(){var a=document.createElement('a');a.href=cardUrl;a.download='sorun.png';a.click();}
      if(!navigator.share){btn.textContent='⬇️ Görseli İndir';}
      btn.addEventListener('click',async function(){
        try{
          var res=await fetch(cardUrl);
          var blob=await res.blob();
          var file=new File([blob],'sorun.png',{type:'image/png'});
          if(navigator.canShare&&navigator.canShare({files:[file]})){
            await navigator.share({files:[file],title:title,text:text});
          }else if(navigator.share){
            await navigator.share({title:title,text:text,url:location.href});
          }else{
            download();
          }
        }catch(e){
          if(e.name!=='AbortError') download();
        }
      });
    })();
  </script>
</body>
</html>`;
}
