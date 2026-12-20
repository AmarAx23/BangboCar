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
#snapDlg .bx{background:#fff;border-radius:16px;max-width:760px;width:100%;max-height:92vh;display:flex;flex-direction:column;overflow:hidden}
#snapDlg .im{overflow:auto;padding:10px;background:#f1f5f9}#snapDlg img{width:100%;display:block;border-radius:8px}
#snapDlg .ac{display:flex;gap:8px;padding:12px}#snapDlg button{flex:1;border:0;border-radius:10px;padding:12px;font:600 15px 'Prompt',sans-serif;cursor:pointer}
#snapDlg .go{background:#06c755;color:#fff}#snapDlg .cl{background:#e2e8f0;color:#0f172a}`;
  document.head.appendChild(st);

  const busy = on=>{ let b = document.getElementById('snapBusy'); if(on){ if(!b){ b = document.createElement('div'); b.id = 'snapBusy'; b.innerHTML = '<span>⏳ กำลังสร้างภาพสรุป…</span>'; document.body.appendChild(b); } } else if(b) b.remove(); };

  async function makeBlob(cfg, kind, theme){
    if(cfg.ensure) await cfg.ensure();
    const title = typeof cfg.title === 'function' ? cfg.title() : cfg.title;
    await Promise.all([loadH2I(), fontCSS()]);
    try{ await document.fonts.ready; }catch(_){}
    const root = cfg.root();
    const hdr = document.createElement('div'); hdr.className = theme ? 'snap-hdr snap-th' : 'snap-hdr';
    const subTxt = cfg.sub ? cfg.sub() : '';
    const rangeTxt = cfg.range ? cfg.range() : '';
    hdr.innerHTML = theme
      ? `<div class="sh-badge">${theme.logo ? '<img src="logo.webp" alt="">' : esc(cfg.icon || '📊')}</div><div class="sh-txt"><div class="sh-org">สถานีตำรวจภูธรบางบ่อ · อำเภอบางบ่อ · จังหวัดสมุทรปราการ</div><h1>${esc(title)}</h1>${rangeTxt ? `<div class="sh-range">📅 ช่วงข้อมูล ${esc(rangeTxt)}</div>` : ''}<p>${esc(subTxt.replace(/^สถานีตำรวจภูธรบางบ่อ · /,'').replace(/ · ช่วง [^·]*/,''))}</p></div><div class="sh-date"><small>ข้อมูล ณ</small><b>${new Date().getDate()}</b><span>${new Date().toLocaleDateString('th-TH',{month:'short',year:'2-digit'})}</span></div>`
      : `<h1>${esc(title)}</h1><p>${esc(subTxt)}</p>`;
    let darkSwap = false;
    if(theme && typeof setTheme === 'function' && typeof isDark === 'function' && !!theme.dark !== isDark()){
      darkSwap = true; setTheme(theme.dark ? 'dark' : 'light', false); await wait(700);   // กราฟวาดใหม่ตามโทนสี
    }
    if(theme) document.body.classList.add('snap-t-' + theme.id);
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
      const bg = theme ? theme.bgc : (getComputedStyle(document.body).backgroundColor || '#ffffff');
      const pad = theme ? (cfg.pad || 0) + 22 : (cfg.pad || 0);
      const cs = getComputedStyle(root), P = k=>parseFloat(cs['padding' + k]) || 0;
      const sty = pad ? { margin: '0', boxSizing: 'content-box', width: (root.offsetWidth - P('Left') - P('Right')) + 'px',
        padding: `${P('Top') + pad}px ${P('Right') + pad}px ${P('Bottom') + pad}px ${P('Left') + pad}px` } : {};
      if(theme){ sty.background = theme.bg; sty.borderRadius = '0'; }
      const opt = { pixelRatio: 2, backgroundColor: bg, imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', fontEmbedCSS: await fontCSS(), width: root.offsetWidth + pad*2, height: Math.ceil(bottom - top + 6 + pad*2),
        style: (pad || theme) ? sty : undefined,
        filter: n => !(n.nodeType === 1 && ((n.parentElement === root && n !== hdr && !cfg.keep(n)))) };
      await htmlToImage.toBlob(root, opt);                     // รอบแรก: โหลดฟอนต์/รูป
      const out = await htmlToImage.toBlob(root, opt); out._title = title; return out;
    } finally {
      document.body.classList.remove('snapping'); hdr.remove(); hid.forEach(([n, d])=>{ n.style.display = d; });
      if(theme) document.body.classList.remove('snap-t-' + theme.id);
      if(darkSwap) setTheme(theme.dark ? 'light' : 'dark', false);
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


  /* ---------- ภาพสวย: แบบดีไซน์ให้เลือก ---------- */
  const THEMES = [
    {id:'doc',    name:'ราชการ เอกสารขาว-กรมท่า', off:true, logo:true, dark:false, bgc:'#ffffff', bg:'#ffffff', sw:['#ffffff','#0b2559','#0b2559']},
    {id:'police', name:'ราชการ ตำรวจ น้ำตาล-ทอง', off:true, logo:true, dark:false, bgc:'#f6f1e8', bg:'#f6f1e8', sw:['#4a2c12','#c9a227','#f6f1e8']},
    {id:'flag',   name:'ราชการ แถบไตรรงค์',      off:true, logo:true, dark:false, bgc:'#ffffff', bg:'#ffffff', sw:['#a51931','#2d2a4a','#ffffff']},
    {id:'navyoff',name:'ราชการ กรมท่าเต็มหัว',    off:true, logo:true, dark:false, bgc:'#eef2f8', bg:'#eef2f8', sw:['#0b2559','#c9a227','#ffffff']},
    {id:'mono',   name:'ราชการ ขาวดำ ประหยัดหมึก', off:true, logo:true, dark:false, bgc:'#ffffff', bg:'#ffffff', sw:['#ffffff','#111111','#d4d4d4']},
    {id:'navy',   name:'ทางการ กรมท่า-ทอง', dark:false, bgc:'#e9eef6', bg:'#e9eef6', sw:['#0b2559','#d4a017','#ffffff']},
    {id:'ocean',  name:'ฟ้าไล่สี',           dark:false, bgc:'#dbeafe', bg:'linear-gradient(135deg,#dbeafe 0%,#e0e7ff 50%,#fae8ff 100%)', sw:['#3b82f6','#8b5cf6','#f0abfc']},
    {id:'night',  name:'กลางคืน (Dark)',     dark:true,  bgc:'#070d1a', bg:'radial-gradient(1200px 500px at 10% 0%,#1e3a8a55,transparent),radial-gradient(900px 500px at 100% 100%,#0e749055,transparent),#070d1a', sw:['#070d1a','#22d3ee','#3b82f6']},
    {id:'line',   name:'LINE เขียว',         dark:false, bgc:'#ecfdf3', bg:'linear-gradient(180deg,#ecfdf3,#f7fef9)', sw:['#06c755','#ecfdf3','#ffffff']},
    {id:'minimal',name:'มินิมอลขาว',         dark:false, bgc:'#ffffff', bg:'#ffffff', sw:['#ffffff','#111827','#e5e7eb']},
    {id:'alert',  name:'แดงเตือนภัย',        dark:false, bgc:'#fff7ed', bg:'linear-gradient(180deg,#fff1e6,#fffaf5)', sw:['#b91c1c','#f97316','#fff7ed']},
    {id:'gold',   name:'พรีเมียมทอง',        dark:true,  bgc:'#0b1020', bg:'linear-gradient(160deg,#0b1020 0%,#1a1640 60%,#0b1020 100%)', sw:['#0b1020','#f5c542','#1a1640']},
    {id:'pastel', name:'พาสเทลนุ่ม',         dark:false, bgc:'#fdf2f8', bg:'linear-gradient(135deg,#fdf2f8 0%,#eff6ff 55%,#f0fdfa 100%)', sw:['#f9a8d4','#93c5fd','#5eead4']},
    {id:'sunset', name:'ส้มพระอาทิตย์ตก',    dark:true,  bgc:'#1c1117', bg:'linear-gradient(160deg,#1c1117 0%,#2a1420 55%,#3b1d14 100%)', sw:['#1c1117','#fb923c','#f43f5e']},
  ];
  const st2 = document.createElement('style');
  st2.textContent = `
.snap-th{display:flex!important;align-items:center;gap:16px;text-align:left;border:0;margin:0 0 18px;padding:18px 22px;border-radius:18px}
.snap-th .sh-badge{width:58px;height:58px;flex:none;border-radius:16px;display:grid;place-items:center;font-size:30px}
.snap-th .sh-txt{flex:1;min-width:0}.snap-th .sh-org{font-size:12px;font-weight:600;letter-spacing:.3px;opacity:.85}
.snap-th h1{font-size:24px;font-weight:700;margin:2px 0 3px;line-height:1.25}.snap-th p{font-size:12.5px;margin:0;opacity:.85;color:inherit}
.snap-th .sh-date{flex:none;text-align:center;border-radius:14px;padding:8px 14px;line-height:1.1}.snap-th .sh-date b{display:block;font-size:26px}.snap-th .sh-date small{display:block;font-size:10px;font-weight:600;opacity:.8;margin-bottom:2px}
.snap-th .sh-range{display:inline-block;font-size:13.5px;font-weight:600;padding:3px 12px;border-radius:99px;margin:2px 0 5px;background:rgba(127,127,127,.16)}
.snap-th .sh-badge img{width:48px;height:56px;object-fit:contain}.snap-th .sh-date span{font-size:12px;font-weight:600}
/* navy */
.snap-t-navy{--bg:#e9eef6;--surface:#fff;--border:#d6deea;--text-strong:#0b2559}
.snap-t-navy .snap-th{background:linear-gradient(120deg,#0b2559,#1e3a8a);color:#fff;border-bottom:4px solid #d4a017;box-shadow:0 8px 24px rgba(11,37,89,.25)}
.snap-t-navy .snap-th .sh-badge{background:#d4a017;color:#0b2559}.snap-t-navy .snap-th .sh-date{background:rgba(255,255,255,.12);color:#fde68a}
.snap-t-navy .card,.snap-t-navy .kpi{border-top:3px solid #1e3a8a!important;box-shadow:0 4px 14px rgba(11,37,89,.08)!important}
/* ocean */
.snap-t-ocean{--surface:rgba(255,255,255,.82);--border:rgba(255,255,255,.9)}
.snap-t-ocean .snap-th{background:rgba(255,255,255,.7);color:#1e1b4b;box-shadow:0 10px 30px rgba(99,102,241,.18)}
.snap-t-ocean .snap-th h1{background:linear-gradient(90deg,#2563eb,#7c3aed,#db2777);-webkit-background-clip:text;background-clip:text;color:transparent}
.snap-t-ocean .snap-th .sh-badge{background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff}.snap-t-ocean .snap-th .sh-date{background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff}
.snap-t-ocean .card,.snap-t-ocean .kpi{border-radius:18px!important;box-shadow:0 8px 24px rgba(99,102,241,.12)!important}
/* night */
.snap-t-night{--surface:rgba(17,26,46,.85);--border:#1f2d4a}
.snap-t-night .snap-th{background:linear-gradient(120deg,#0f1b33,#10284a);color:#e2e8f0;border:1px solid #1e3a5f;box-shadow:0 0 0 1px rgba(34,211,238,.15),0 10px 30px rgba(0,0,0,.4)}
.snap-t-night .snap-th h1{color:#fff}.snap-t-night .snap-th .sh-badge{background:#0e7490;box-shadow:0 0 18px rgba(34,211,238,.45)}.snap-t-night .snap-th .sh-date{background:#0b1324;color:#67e8f9;border:1px solid #155e75}
.snap-t-night .card,.snap-t-night .kpi{box-shadow:0 0 0 1px rgba(59,130,246,.12)!important}
/* line */
.snap-t-line{--bg:#ecfdf3;--surface:#fff;--border:#c9f2d9;--text-strong:#064e3b}
.snap-t-line .snap-th{background:#06c755;color:#fff;box-shadow:0 8px 22px rgba(6,199,85,.3)}
.snap-t-line .snap-th .sh-badge{background:#fff;color:#06c755}.snap-t-line .snap-th .sh-date{background:#fff;color:#047857}
.snap-t-line .card,.snap-t-line .kpi{border-radius:16px!important;box-shadow:0 4px 12px rgba(6,199,85,.08)!important}
/* minimal */
.snap-t-minimal{--bg:#fff;--surface:#fff;--border:#e5e7eb;--shadow:none}
.snap-t-minimal .snap-th{background:transparent;color:#111827;border-radius:0;padding:6px 2px 16px;border-bottom:2px solid #111827}
.snap-t-minimal .snap-th h1{font-size:28px}.snap-t-minimal .snap-th .sh-badge{background:#111827;color:#fff;border-radius:50%}.snap-t-minimal .snap-th .sh-date{border:1.5px solid #111827;color:#111827}
.snap-t-minimal .card,.snap-t-minimal .kpi{box-shadow:none!important;border:1px solid #e5e7eb!important}
/* alert */
.snap-t-alert{--bg:#fff7ed;--surface:#fff;--border:#fed7aa;--text-strong:#7c2d12}
.snap-t-alert .snap-th{background:repeating-linear-gradient(135deg,rgba(255,255,255,.07) 0 14px,transparent 14px 28px),linear-gradient(120deg,#b91c1c,#ea580c);color:#fff;box-shadow:0 8px 24px rgba(185,28,28,.3)}
.snap-t-alert .snap-th .sh-badge{background:#fde047;color:#7f1d1d}.snap-t-alert .snap-th .sh-date{background:rgba(0,0,0,.18);color:#fff}
.snap-t-alert .card,.snap-t-alert .kpi{border-left:4px solid #ea580c!important;box-shadow:0 4px 14px rgba(234,88,12,.08)!important}
/* gold */
.snap-t-gold{--surface:#121a33;--border:#2a2f55;--text-strong:#fdf6e3}
.snap-t-gold .snap-th{background:linear-gradient(120deg,#151b3a,#231d4d);color:#f5e7c0;border:1px solid #b8912f}
.snap-t-gold .snap-th h1{color:#f5c542}.snap-t-gold .snap-th .sh-badge{background:linear-gradient(135deg,#f5c542,#b8912f);color:#1a1640}.snap-t-gold .snap-th .sh-date{background:#0b1020;color:#f5c542;border:1px solid #b8912f}
.snap-t-gold .card,.snap-t-gold .kpi{border-top:2px solid #b8912f!important}
/* pastel */
.snap-t-pastel{--surface:rgba(255,255,255,.9);--border:#fbe4f0}
.snap-t-pastel .snap-th{background:#fff;color:#4c1d95;box-shadow:0 10px 30px rgba(236,72,153,.12)}
.snap-t-pastel .snap-th .sh-badge{background:linear-gradient(135deg,#fbcfe8,#bfdbfe);}.snap-t-pastel .snap-th .sh-date{background:linear-gradient(135deg,#fce7f3,#dbeafe);color:#6d28d9}
.snap-t-pastel .card,.snap-t-pastel .kpi{border-radius:22px!important;box-shadow:0 8px 22px rgba(147,197,253,.18)!important}
/* sunset */
.snap-t-sunset{--surface:rgba(38,20,28,.9);--border:#4a2632;--text-strong:#fff7ed}
.snap-t-sunset .snap-th{background:linear-gradient(120deg,#f43f5e,#fb923c);color:#fff;box-shadow:0 10px 30px rgba(244,63,94,.3)}
.snap-t-sunset .snap-th .sh-badge{background:rgba(0,0,0,.2)}.snap-t-sunset .snap-th .sh-date{background:rgba(0,0,0,.22);color:#fff}

/* ===== ราชการ ===== */
.snap-t-doc{--bg:#fff;--surface:#fff;--border:#cfd8e6;--text-strong:#0b2559;--shadow:none}
.snap-t-doc .snap-th{background:#fff;color:#0b2559;border-radius:0;padding:10px 4px 16px;border-bottom:4px double #0b2559}
.snap-t-doc .snap-th .sh-date{border:1.5px solid #0b2559;color:#0b2559}.snap-t-doc .snap-th .sh-range{background:#e8eef8;color:#0b2559}
.snap-t-doc .card,.snap-t-doc .kpi{box-shadow:none!important;border:1px solid #cfd8e6!important;border-radius:8px!important}
.snap-t-doc .card-title,.snap-t-doc .kpi-lbl{color:#0b2559!important}
.snap-t-police{--bg:#f6f1e8;--surface:#fff;--border:#e4d6bf;--text-strong:#3b230d}
.snap-t-police .snap-th{background:linear-gradient(120deg,#3b230d,#6b4218);color:#fbf3df;border-bottom:4px solid #c9a227;box-shadow:0 8px 22px rgba(59,35,13,.25)}
.snap-t-police .snap-th h1{color:#fff}.snap-t-police .snap-th .sh-badge{background:#fbf3df}.snap-t-police .snap-th .sh-date{background:#c9a227;color:#3b230d}.snap-t-police .snap-th .sh-range{background:rgba(201,162,39,.25);color:#fde68a}
.snap-t-police .card,.snap-t-police .kpi{border-top:3px solid #6b4218!important;box-shadow:0 3px 10px rgba(59,35,13,.07)!important;border-radius:10px!important}
.snap-t-police .card-title{color:#5a3714!important}
.snap-t-flag{--bg:#fff;--surface:#fff;--border:#dfe3ea;--text-strong:#1f1d3a;--shadow:none}
.snap-t-flag .snap-th{background:linear-gradient(#a51931 0 5px,#fff 5px 8px,#2d2a4a 8px 16px,#fff 16px 19px,#a51931 19px 24px,#fff 24px);color:#1f1d3a;border-radius:0;padding:38px 6px 16px;border-bottom:2px solid #2d2a4a}
.snap-t-flag .snap-th .sh-date{border:1.5px solid #2d2a4a;color:#2d2a4a}.snap-t-flag .snap-th .sh-range{background:#f1eff8;color:#2d2a4a}
.snap-t-flag .card,.snap-t-flag .kpi{box-shadow:none!important;border:1px solid #dfe3ea!important;border-radius:8px!important}
.snap-t-flag .card-title{color:#2d2a4a!important}
.snap-t-navyoff{--bg:#eef2f8;--surface:#fff;--border:#d3dbe8;--text-strong:#0b2559}
.snap-t-navyoff .snap-th{background:#0b2559;color:#fff;border-radius:6px;border-bottom:5px solid #c9a227;padding:20px 24px}
.snap-t-navyoff .snap-th .sh-badge{background:#fff;border-radius:50%;width:64px;height:64px}.snap-t-navyoff .snap-th .sh-date{background:#c9a227;color:#0b2559;border-radius:6px}.snap-t-navyoff .snap-th .sh-range{background:rgba(255,255,255,.14);color:#fde68a}
.snap-t-navyoff .card,.snap-t-navyoff .kpi{border-radius:6px!important;box-shadow:0 2px 6px rgba(11,37,89,.08)!important;border-left:4px solid #0b2559!important}
.snap-t-navyoff .card-title{color:#0b2559!important}
.snap-t-mono{--bg:#fff;--surface:#fff;--border:#bdbdbd;--text-strong:#000;--text:#111;--muted:#444;--faint:#666;--shadow:none}
.snap-t-mono .snap-th{background:#fff;color:#000;border-radius:0;padding:8px 2px 14px;border-bottom:2px solid #000}
.snap-t-mono .snap-th .sh-badge img{filter:grayscale(1)}.snap-t-mono .snap-th .sh-date{border:1.5px solid #000;color:#000}.snap-t-mono .snap-th .sh-range{background:#eee;color:#000}
.snap-t-mono .card,.snap-t-mono .kpi{box-shadow:none!important;border:1px solid #bdbdbd!important;border-radius:4px!important;filter:grayscale(1)}
#snapPick .grp{font-size:13px;font-weight:700;color:#334155;margin:4px 0 8px}#snapPick .grp+.grid{margin-bottom:14px}
#snapPick .mk img{width:18px;height:20px;object-fit:contain;vertical-align:middle}
/* picker */
#snapPick{position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:'Prompt',sans-serif}
#snapPick .bx{background:#fff;color:#0f172a;border-radius:18px;max-width:760px;width:100%;max-height:92vh;overflow:auto;padding:18px}
#snapPick h3{font-size:18px;margin:0 0 4px}#snapPick .hint{font-size:13px;color:#64748b;margin:0 0 14px}
#snapPick .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
#snapPick .tile{border:2px solid #e2e8f0;border-radius:14px;padding:8px;cursor:pointer;background:#fff;text-align:left;font:inherit}
#snapPick .tile:hover,#snapPick .tile.last{border-color:#2563eb}
#snapPick .mk{height:84px;border-radius:9px;padding:7px;display:flex;flex-direction:column;gap:5px;overflow:hidden}
#snapPick .mk i{display:block;height:16px;border-radius:5px}#snapPick .mk u{display:flex;gap:5px;flex:1}#snapPick .mk u s{flex:1;border-radius:5px;text-decoration:none}
#snapPick .nm{font-size:13.5px;font-weight:600;margin-top:7px}
#snapPick .x{margin-top:14px;width:100%;border:0;border-radius:10px;padding:11px;background:#e2e8f0;font:600 15px 'Prompt',sans-serif;cursor:pointer}
#snapDlg .back{background:#e0e7ff;color:#3730a3}`;
  document.head.appendChild(st2);
  const LS = 'snap-theme';
  function pickTheme(cfg, btn){
    document.getElementById('snapPick')?.remove();
    let last = ''; try{ last = localStorage.getItem(LS) || ''; }catch(_){}
    const d = document.createElement('div'); d.id = 'snapPick';
    const mk = t=>{ const [a,b,c] = t.sw, card = t.dark ? 'rgba(255,255,255,.1)' : '#fff';
      const hb = t.id==='flag' ? 'linear-gradient(#a51931 0 3px,#fff 3px 5px,#2d2a4a 5px 10px,#fff 10px 12px,#a51931 12px 15px,#fff 15px)' : (t.id==='doc'||t.id==='mono') ? '#fff' : t.id==='minimal' ? '#111827' : (t.id==='ocean'||t.id==='pastel') ? '#fff' : a;
      const hx = (t.id==='doc'||t.id==='mono') ? `border-bottom:3px double ${b};border-radius:0` : (t.id==='navy'||t.id==='navyoff'||t.id==='police') ? 'border-bottom:3px solid ' + b : '';
      return `<div class="mk" style="background:${t.bg};${t.off?'border:1px solid #e2e8f0':''}"><i style="background:${hb};${hx};height:${t.off?22:16}px"></i><u><s style="background:${card}"></s><s style="background:${card}"></s><s style="background:${card}"></s></u><u><s style="background:linear-gradient(90deg,${b},${c})"></s><s style="background:${card}"></s></u></div>`; };
    d.innerHTML = `<div class="bx"><h3>🎨 เลือกแบบภาพ</h3><p class="hint">เลือกแบบแล้วระบบจะสร้างภาพให้ดูก่อน · ${PC ? 'บันทึกลงเครื่อง' : 'แชร์เข้า LINE'}ได้จากหน้าตัวอย่าง</p>${[['🏛️ แบบทางการ', THEMES.filter(t=>t.off)], ['🎨 แบบสีสัน', THEMES.filter(t=>!t.off)]].map(([g, list])=>`<div class="grp">${g}</div><div class="grid">${list.map(t=>`<button class="tile${t.id===last?' last':''}" type="button" data-id="${t.id}">${mk(t)}<div class="nm">${esc(t.name)}${t.id===last?' · ล่าสุด':''}</div></button>`).join('')}</div>`).join('')}<button class="x" type="button">ปิด</button></div>`;
    d.querySelector('.x').onclick = ()=>d.remove();
    d.addEventListener('click', e=>{ if(e.target === d) d.remove(); });
    d.querySelectorAll('.tile').forEach(b=>b.onclick = ()=>{ const t = THEMES.find(x=>x.id === b.dataset.id); try{ localStorage.setItem(LS, t.id); }catch(_){} d.remove(); runTheme(cfg, btn, t); });
    document.body.appendChild(d);
  }
  async function runTheme(cfg, btn, t){
    if(btn.disabled) return;
    btn.disabled = true; busy(true);
    try{
      const blob = await makeBlob(cfg, 'snap', t); if(!blob) throw new Error('blob');
      busy(false);
      const name = fileName(cfg, blob._title).replace(/\.png$/, '_' + t.id + '.png');
      let f = null; try{ f = new File([blob], name, {type:'image/png'}); }catch(_){}
      previewDialog(blob, f, name, blob._title, ()=>pickTheme(cfg, btn));
    }catch(err){ console.error('snap', err); alert('สร้างภาพไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    finally{ busy(false); btn.disabled = false; }
  }
  function previewDialog(blob, file, name, title, back){
    document.getElementById('snapDlg')?.remove();
    const canShare = !PC && file && navigator.canShare && navigator.canShare({files:[file]});
    const u = URL.createObjectURL(blob), d = document.createElement('div'); d.id = 'snapDlg';
    d.innerHTML = `<div class="bx"><div class="im"><img src="${u}" alt="ภาพสรุป"></div><div class="ac"><button class="back" type="button">↩ แบบอื่น</button><button class="go" type="button">${canShare ? '📤 แชร์เข้า LINE' : '💾 บันทึกภาพ'}</button><button class="cl" type="button">ปิด</button></div></div>`;
    const close = ()=>{ d.remove(); URL.revokeObjectURL(u); };
    d.querySelector('.cl').onclick = close;
    d.querySelector('.back').onclick = ()=>{ close(); back(); };
    d.addEventListener('click', e=>{ if(e.target === d) close(); });
    d.querySelector('.go').onclick = async ()=>{
      if(canShare){ try{ await navigator.share({files:[file], title}); return; }catch(err){ if(err && err.name === 'AbortError') return; } }
      download(blob, name);
    };
    document.body.appendChild(d);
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
    const db = cfg.designBtn && document.getElementById(cfg.designBtn);
    if(db) db.addEventListener('click', ()=>pickTheme(cfg, db));
  };
})();
