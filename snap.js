/* snap.js — ปุ่ม "บันทึกภาพ / แชร์เข้า LINE" + "พิมพ์ A4" สำหรับหน้าสรุปสถิติ
   ใช้: SnapDash({ snapBtn, printBtn, root:()=>el, keep:child=>bool, end:()=>el, ensure:async()=>{}, title, sub:()=>'', file:'ชื่อไฟล์' })
   - คอม: ดาวน์โหลด PNG · มือถือ: เปิดหน้าแชร์ (เลือก LINE ได้)
   - พิมพ์ A4: จัดความกว้างให้พอดี A4 แนวนอน 1 หน้า */
(function(){
  let h2iP = null, fontP = null;
  const loadH2I = ()=> window.htmlToImage ? Promise.resolve() : (h2iP = h2iP || new Promise((res, rej)=>{ const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js'; sc.onload = res; sc.onerror = ()=>{ h2iP = null; rej(new Error('load')); }; document.head.appendChild(sc); }));
  const toData = u=>fetch(u).then(r=>r.blob()).then(b=>new Promise(res=>{ const fr = new FileReader(); fr.onload = ()=>res(fr.result); fr.readAsDataURL(b); }));
  const fontCSS = ()=> fontP = fontP || fetch('https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap').then(r=>r.text()).then(async css=>{
    const out = [];
    for(const b of css.split(/(?=\/\* )/).filter(b=>/\/\* (thai|latin) \*\//.test(b))){ const m = b.match(/url\((https:[^)]+)\)/); out.push(m ? b.replace(m[1], await toData(m[1])) : b); }
    return out.join('\n');
  }).catch(()=>{ fontP = null; return undefined; });
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const PC = !IOS && !matchMedia('(pointer:coarse)').matches;
  const wait = ms=>new Promise(r=>setTimeout(r, ms));
  const thDate = ()=>new Date().toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'});
  const esc = s=>String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const st = document.createElement('style');
  st.textContent = `.snapping *,.snapping *::before,.snapping *::after{animation:none!important;transition:none!important}
#snapBusy{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:rgba(15,23,42,.35);color:#fff;font:600 16px 'Prompt',sans-serif}
#snapBusy span{background:#1e3a8a;padding:14px 22px;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.3)}
.snap-hdr{text-align:center;margin:0 0 16px;padding:4px 0 12px;border-bottom:2px solid #0f172a;font-family:'Prompt',sans-serif;color:#0f172a}
.snap-hdr h1{font-size:20px;font-weight:700;margin:0 0 4px}.snap-hdr p{font-size:12.5px;color:#475569;margin:0}
#snapDlg{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:16px;font-family:'Prompt',sans-serif}
#snapDlg .bx{background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:92vh;display:flex;flex-direction:column;overflow:hidden}
#snapDlg .im{overflow:auto;padding:10px;background:#f1f5f9}#snapDlg img{width:100%;display:block;border-radius:8px}
#snapDlg .ac{display:flex;gap:8px;padding:12px}#snapDlg button{flex:1;border:0;border-radius:10px;padding:12px;font:600 15px 'Prompt',sans-serif;cursor:pointer}
#snapDlg .go{background:#06c755;color:#fff}#snapDlg .cl{background:#e2e8f0;color:#0f172a}`;
  document.head.appendChild(st);

  const busy = on=>{ let b = document.getElementById('snapBusy'); if(on){ if(!b){ b = document.createElement('div'); b.id = 'snapBusy'; b.innerHTML = '<span>⏳ กำลังสร้างภาพสรุป…</span>'; document.body.appendChild(b); } } else if(b) b.remove(); };

  async function makeBlob(cfg, kind){
    if(cfg.ensure) await cfg.ensure();
    const title = typeof cfg.title === 'function' ? cfg.title() : cfg.title;
    await Promise.all([loadH2I(), fontCSS()]);
    try{ await document.fonts.ready; }catch(_){}
    const root = cfg.root();
    const hdr = document.createElement('div'); hdr.className = 'snap-hdr';
    hdr.innerHTML = `<h1>${esc(title)}</h1><p>${esc(cfg.sub ? cfg.sub() : '')}</p>`;
    root.insertBefore(hdr, root.firstChild);
    const hid = [...root.children].filter(n=>n !== hdr && !cfg.keep(n) && n.style.display !== 'none').map(n=>[n, n.style.display]);
    if(cfg.skip) root.querySelectorAll(cfg.skip).forEach(n=>{ if(n.style.display !== 'none') hid.push([n, n.style.display]); });
    hid.forEach(([n])=>{ n.style.display = 'none'; });       // ซ่อนส่วนที่ไม่เอา เพื่อให้วัดความสูงได้พอดี
    document.body.classList.add('snapping');
    const oldW = root.style.width, oldMax = root.style.maxWidth;
    await wait(80);
    try{
      /* พิมพ์ A4 แนวนอน: ลองความกว้างหลายค่า แล้วเลือกค่าที่สัดส่วนภาพใกล้กระดาษที่สุด (283×196 มม.) */
      const widths = kind === 'print' ? (typeof cfg.printWidths === 'function' ? cfg.printWidths() : cfg.printWidths) : null;
      if(widths && widths.length){
        const TARGET = 283/196; let best = null;
        for(const w of widths){
          root.style.maxWidth = 'none'; root.style.width = w + 'px';
          window.dispatchEvent(new Event('resize')); await wait(cfg.resizeWait || 300);
          const h = cfg.end().getBoundingClientRect().bottom - root.getBoundingClientRect().top;
          const d = Math.abs(Math.log(root.offsetWidth / h / TARGET));
          if(!best || d < best.d) best = {w, d};
        }
        root.style.width = best.w + 'px'; window.dispatchEvent(new Event('resize')); await wait(cfg.resizeWait || 300);
      }
      const top = root.getBoundingClientRect().top, bottom = cfg.end().getBoundingClientRect().bottom;
      const bg = getComputedStyle(document.body).backgroundColor || '#ffffff';
      const pad = cfg.pad || 0;
      const opt = { pixelRatio: 2, backgroundColor: bg, imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', fontEmbedCSS: await fontCSS(), width: root.offsetWidth + pad*2, height: Math.ceil(bottom - top + 6 + pad*2),
        style: pad ? { padding: pad + 'px', margin: '0', boxSizing: 'content-box' } : undefined,
        filter: n => !(n.nodeType === 1 && ((n.parentElement === root && n !== hdr && !cfg.keep(n)))) };
      await htmlToImage.toBlob(root, opt);                     // รอบแรก: โหลดฟอนต์/รูป
      const out = await htmlToImage.toBlob(root, opt); out._title = title; return out;
    } finally {
      document.body.classList.remove('snapping'); hdr.remove(); hid.forEach(([n, d])=>{ n.style.display = d; });
      if(root.style.width !== oldW || root.style.maxWidth !== oldMax){ root.style.width = oldW; root.style.maxWidth = oldMax; window.dispatchEvent(new Event('resize')); }
    }
  }
  const fileName = (cfg, t)=>(((typeof cfg.file === 'function' ? cfg.file() : cfg.file) || 'สรุป') + '_' + thDate()).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,'_') + '.png';
  const download = (blob, name)=>{ const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u), 8000); };

  /* มือถือบางรุ่น (โดยเฉพาะ iPhone) ไม่ยอมเปิดหน้าแชร์หลังรอสร้างภาพนาน → แสดงภาพพร้อมปุ่มแชร์ให้กดอีกครั้ง */
  function shareDialog(file, blob, title){
    document.getElementById('snapDlg')?.remove();
    const u = URL.createObjectURL(blob), d = document.createElement('div'); d.id = 'snapDlg';
    d.innerHTML = `<div class="bx"><div class="im"><img src="${u}" alt="ภาพสรุป"></div><div class="ac"><button class="go" type="button">📤 แชร์เข้า LINE</button><button class="cl" type="button">ปิด</button></div></div>`;
    const close = ()=>{ d.remove(); URL.revokeObjectURL(u); };
    d.querySelector('.cl').onclick = close;
    d.addEventListener('click', e=>{ if(e.target === d) close(); });
    d.querySelector('.go').onclick = async ()=>{ try{ await navigator.share({files:[file], title}); close(); }catch(err){ if(!err || err.name !== 'AbortError') download(blob, file.name); } };
    document.body.appendChild(d);
  }

  function printImg(blob, cfg){
    const fr = new FileReader();
    fr.onload = ()=>{
      document.getElementById('snapPrintFrame')?.remove();
      const f = document.createElement('iframe'); f.id = 'snapPrintFrame'; f.title = 'พิมพ์';
      f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
      document.body.appendChild(f);
      const d = f.contentDocument;
      d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileName(cfg).replace(/\.png$/,''))}</title><style>@page{size:A4 landscape;margin:7mm}html,body{margin:0;background:#fff}img{display:block;width:auto;height:auto;max-width:100%;max-height:194mm;margin:0 auto;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body><img src="${fr.result}"></body></html>`); d.close();
      const go = ()=>{ f.contentWindow.focus(); f.contentWindow.print(); };
      const im = d.querySelector('img'); if(im.complete) setTimeout(go, 200); else im.onload = ()=>setTimeout(go, 200);
    };
    fr.readAsDataURL(blob);
  }

  async function run(cfg, btn, kind){
    if(btn.disabled) return;
    btn.disabled = true; busy(true);
    try{
      const blob = await makeBlob(cfg, kind); if(!blob) throw new Error('blob');
      if(kind === 'print'){ printImg(blob, cfg); return; }
      const name = fileName(cfg, blob._title);
      let f = null; try{ f = new File([blob], name, {type:'image/png'}); }catch(_){}
      if(!PC && f && navigator.canShare && navigator.canShare({files:[f]})){
        try{ await navigator.share({files:[f], title: blob._title}); }
        catch(err){ if(!err || err.name !== 'AbortError'){ busy(false); shareDialog(f, blob, blob._title); } }
        return;
      }
      download(blob, name);
    }catch(err){ console.error('snap', err); alert('สร้างภาพไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    finally{ busy(false); btn.disabled = false; }
  }

  window.SnapDash = function(cfg){
    const sb = cfg.snapBtn && document.getElementById(cfg.snapBtn), pb = cfg.printBtn && document.getElementById(cfg.printBtn);
    if(sb){
      if(!PC){ sb.innerHTML = '📤 แชร์เข้า LINE'; sb.title = 'แชร์ภาพสรุปเข้า LINE หรือแอปอื่น'; }
      sb.addEventListener('click', ()=>run(cfg, sb, 'snap'));
    }
    if(pb) pb.addEventListener('click', ()=>run(cfg, pb, 'print'));
  };
})();
