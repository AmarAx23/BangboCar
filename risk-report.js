/* risk-report.js — รายงานบุคคลกลุ่มเสี่ยง A4 (แบบ 1 ทางการ กรมท่า · แบบ 2 แบบฟอร์มตาราง ขาวดำ · แบบ 3 แบบฟอร์มตาราง สี)
   ใช้ข้อมูลที่โหลดแล้วในหน้า (R + STAFF หลังใส่รหัสเจ้าหน้าที่) · สร้างในเครื่อง ไม่ส่งข้อมูลออก
   เปิดหน้าพิมพ์ → เลือก "บันทึกเป็น PDF" ได้ */
(function(){
  const TH_MF = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  const TH_MS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const e = s=>String(s == null ? '' : s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const v = s=>{ s = String(s == null ? '' : s).trim(); return s && s !== '-' ? s : ''; };
  const dLong  = d=>{ if(!d) return ''; const [y,m,dd] = d.split('-').map(Number); return `${dd} ${TH_MS[m-1]} ${y+543}`; };
  const dShort = d=>{ if(!d) return ''; const [y,m,dd] = d.split('-').map(Number); return `${dd} ${TH_MS[m-1]} ${String(y+543).slice(-2)}`; };
  const fmtId = s=>{ s = String(s||''); const d = s.replace(/\D/g,''); return d.length === 13 ? `${d[0]}-${d.slice(1,5)}-${d.slice(5,10)}-${d.slice(10,12)}-${d[12]}` : s; };
  const fmtTel = p=>{ p = String(p||'').replace(/\D/g,''); if(p.length === 9 && p[0] !== '0') p = '0' + p; return p.length === 10 ? `${p.slice(0,3)}-${p.slice(3,6)}-${p.slice(6)}` : String(p||''); };
  const fmtTime = t=>{ const m = String(t||'').match(/(\d{1,2})[:.](\d{2})/); return m ? `${m[1].padStart(2,'0')}.${m[2]} น.` : ''; };
  const lvKey = t=>/แดง/.test(t||'') ? 'r' : /เหลือง/.test(t||'') ? 'y' : /เขียว/.test(t||'') ? 'g' : 'n';
  const LVC = {r:'#dc2626', y:'#f59e0b', g:'#16a34a', n:'#94a3b8'};
  const LVN = {r:'สีแดง', y:'สีเหลือง', g:'สีเขียว', n:'ไม่ระบุ'};
  const now = ()=>{ const d = new Date(); return `${d.getDate()} ${TH_MS[d.getMonth()]} ${d.getFullYear()+543} ${String(d.getHours()).padStart(2,'0')}.${String(d.getMinutes()).padStart(2,'0')} น.`; };
  const normName = s=>String(s||'').replace(/^(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง)\s*/,'').replace(/\s+/g,'');
  const SIL = c=>`<svg viewBox="0 0 120 150" style="width:62%;height:auto"><circle cx="60" cy="52" r="28" fill="${c}"/><path d="M10 150c0-34 22-56 50-56s50 22 50 56z" fill="${c}"/></svg>`;

  /* ประวัติทั้งหมดของบุคคล: เทียบเลขบัตร 13 หลัก ถ้าไม่มีเทียบชื่อ-สกุล */
  function history(row){
    const s = STAFF[row.row] || {}, id = String(s.idno||'').replace(/\D/g,''), nm = normName(s.name);
    return R.filter(r=>{ const t = STAFF[r.row] || {}; const tid = String(t.idno||'').replace(/\D/g,'');
      return r.row === row.row || (id.length === 13 ? tid === id : (nm && normName(t.name) === nm)); })
      .sort((a,b)=>(b.date + (STAFF[b.row]||{}).time).localeCompare(a.date + (STAFF[a.row]||{}).time));
  }
  async function photos(s){
    const ids = [...new Set((s.files||[]).map(driveId).filter(Boolean))].slice(0, 5), out = [];
    for(const id of ids){
      if(!(id in IMG_CACHE)){
        try{ const j = await api({action:'img', pin:PIN, id}); if(!j.ok && j.auth) throw Object.assign(new Error('auth'), {j}); IMG_CACHE[id] = j.ok ? `data:${j.mime};base64,${j.data}` : null; }
        catch(err){ if(err.message === 'auth') throw err; IMG_CACHE[id] = null; }
      }
      if(IMG_CACHE[id]) out.push(IMG_CACHE[id]);
    }
    return out;
  }

  const FONT = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap" rel="stylesheet">`;
  const BASE = `@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Sarabun',sans-serif;color:#1e293b}.page{width:210mm;min-height:296mm;position:relative;display:flex;flex-direction:column}
table{width:100%;border-collapse:collapse}tr{break-inside:avoid}.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:middle}
img.ph{width:100%;height:100%;object-fit:cover;display:block}`;

  /* ---------- แบบ 1 ทางการ กรมท่า ---------- */
  function style1(d){
    const css = `.page{padding:11mm 12mm 9mm}
.top{display:flex;align-items:center;gap:12px;border-bottom:3px double #0b2559;padding-bottom:8px}.top img{width:52px;height:60px;object-fit:contain}
.top .t{flex:1}.top .org{font-size:12px;font-weight:600;color:#0b2559}.top h1{font-size:21px;color:#0b2559;line-height:1.35;margin:1px 0}.top .sub{font-size:11px;color:#64748b}
.top .meta{text-align:right;font-size:10.5px;color:#334155;line-height:1.55}.top .meta b{color:#0b2559}
.secret{display:inline-block;margin-bottom:3px;border:1.6px solid #b91c1c;color:#b91c1c;font-weight:700;font-size:10.5px;padding:1px 8px;border-radius:4px;letter-spacing:.5px}
.wm{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;overflow:hidden}.wm span{transform:rotate(-30deg);font-size:84px;font-weight:800;color:rgba(11,37,89,.045);white-space:nowrap}
.body{display:grid;grid-template-columns:48mm 1fr;gap:6mm;margin-top:5mm}
.photo{width:48mm;height:60mm;border:1px solid #cbd5e1;border-radius:6px;background:#f1f5f9;display:grid;place-items:center;overflow:hidden}
.lv{margin-top:3mm;border-radius:8px;padding:7px 10px;text-align:center;color:#fff;font-weight:700}.lv small{display:block;font-weight:500;font-size:10px;opacity:.9}.lv .big{font-size:17px}
.tag{margin-top:2.5mm;border:1px solid #fed7aa;background:#fff7ed;color:#9a3412;border-radius:8px;padding:6px 9px;font-size:11.5px;font-weight:600;text-align:center}
.mini{margin-top:3mm;border:1px solid #e2e8f0;border-radius:8px;padding:7px 9px;font-size:10.5px;line-height:1.65}.mini b{color:#0b2559}
.sec{margin-bottom:4mm}.sec h2{font-size:13px;color:#0b2559;display:flex;align-items:center;gap:6px;border-bottom:1.5px solid #0b2559;padding-bottom:2px;margin-bottom:5px}
.sec h2 i{font-style:normal;width:18px;height:18px;border-radius:5px;background:#0b2559;color:#fff;display:grid;place-items:center;font-size:10px}
.name{font-size:19px;font-weight:700;color:#0f172a}.name span{font-size:14px;font-weight:500;color:#475569}
.kv{display:grid;grid-template-columns:31mm 1fr;row-gap:3px;column-gap:8px;font-size:12px;line-height:1.45}.kv dt{color:#64748b}.kv dd{color:#0f172a;font-weight:500}.kv dd.hl{color:#b91c1c;font-weight:700}
table{font-size:10.5px}th{background:#0b2559;color:#fff;font-weight:600;padding:4px 5px;text-align:left}td{border-bottom:1px solid #e2e8f0;padding:4px 5px;vertical-align:top}tr:nth-child(even) td{background:#f8fafc}
.photos{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}.photos div{height:24mm;border:1px solid #cbd5e1;border-radius:6px;background:#f1f5f9;overflow:hidden}
.note{font-size:10px;color:#64748b;margin-top:3px}.lines div{border-bottom:1px dotted #94a3b8;height:7mm}
.sign{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:12mm;font-size:11.5px;text-align:center;padding-top:3mm;break-inside:avoid}.sign .ln{border-bottom:1px dotted #475569;height:10mm;margin:0 6mm 3px}
.foot{margin-top:4mm;border-top:1px solid #cbd5e1;padding-top:3px;font-size:9.5px;color:#94a3b8;display:flex;justify-content:space-between}`;
    const kv = (k, val, cls)=> val ? `<dt>${k}</dt><dd${cls ? ` class="${cls}"` : ''}>${e(val)}</dd>` : `<dt>${k}</dt><dd style="color:#94a3b8">–</dd>`;
    const more = d.ph.slice(1, 5);
    const body = `<div class="wm"><span>ใช้ภายในราชการ</span></div>
<div class="top"><img src="${d.logo}" alt=""><div class="t"><div class="org">สถานีตำรวจภูธรบางบ่อ · อำเภอบางบ่อ · จังหวัดสมุทรปราการ</div><h1>แบบรายงานข้อมูลบุคคลกลุ่มเสี่ยง</h1><div class="sub">ข้อมูลจากระบบกลุ่มเสี่ยงในพื้นที่ (BangboCar)</div></div>
<div class="meta"><span class="secret">ลับ · ใช้ภายในราชการ</span><br>เลขที่รายการ <b>${e(d.no)}</b><br>วันที่บันทึก <b>${e(d.dateL)}</b>${d.time ? ` เวลา ${e(d.time)}` : ''}<br>พิมพ์เมื่อ ${e(d.printed)}</div></div>
<div class="body"><div>
 <div class="photo">${d.ph[0] ? `<img class="ph" src="${d.ph[0]}" alt="">` : SIL('#cbd5e1')}</div>
 <div class="lv" style="background:${LVC[d.lk]}"><small>ระดับความเสี่ยง</small><div class="big">${LVN[d.lk]}</div></div>
 ${d.type ? `<div class="tag">ประเภท: ${e(d.type)}</div>` : ''}
 <div class="mini"><b>สรุปประวัติ</b><br>บันทึกในระบบ <b>${d.hist.length}</b> ครั้ง<br>ครั้งแรก ${e(d.first)}<br>ล่าสุด ${e(d.last)}<br>พบอาวุธ <b style="color:${d.wCount ? '#b91c1c' : '#0b2559'}">${d.wCount}</b> ครั้ง</div>
</div><div>
 <div class="sec"><h2><i>1</i>ข้อมูลบุคคล</h2><div class="name">${e(d.name || '–')}${d.nick ? ` <span>(${e(d.nick)})</span>` : ''}</div>
  <dl class="kv" style="margin-top:4px">${kv('เลขประจำตัวประชาชน', d.idno)}${kv('อายุ', d.age)}${kv('เบอร์โทรศัพท์', d.phone)}${kv('ที่อยู่ปัจจุบัน', d.addr)}</dl></div>
 <div class="sec"><h2><i>2</i>การศึกษา / การทำงาน</h2><dl class="kv">${kv('ระดับการศึกษา', d.edu)}${kv('สถานศึกษา / ที่ทำงาน', d.work)}</dl></div>
 <div class="sec"><h2><i>3</i>ข้อมูลการพบครั้งนี้</h2><dl class="kv">${kv('วันที่ / เวลา', d.dateL + (d.time ? ' · ' + d.time : ''))}${kv('สถานที่ที่พบ / จับกุม', d.place)}${kv('ข้อหา / พฤติกรรม', d.behave)}${kv('อาวุธ / สิ่งผิดกฎหมาย', d.weapon || 'ไม่มี', d.weapon ? 'hl' : '')}</dl></div>
</div></div>
<div class="sec" style="margin-top:4mm"><h2><i>4</i>ประวัติการบันทึกทั้งหมดของบุคคลนี้ (เทียบจาก${d.byId ? 'เลขบัตร' : 'ชื่อ-สกุล'})</h2>
 <table><thead><tr><th style="width:19mm">วันที่</th><th style="width:31mm">ประเภท</th><th style="width:16mm">ระดับ</th><th>สถานที่</th><th>พฤติกรรม</th><th style="width:20mm">อาวุธ</th></tr></thead>
 <tbody>${d.rows.map(h=>`<tr${h.cur ? ' style="font-weight:600"' : ''}><td>${e(h.date)}</td><td>${e(h.type)}</td><td><span class="dot" style="background:${LVC[h.lk]}"></span>${e(h.lv)}</td><td>${e(h.place)}</td><td>${e(h.behave)}</td><td>${e(h.weapon)}</td></tr>`).join('')}</tbody></table>
 ${d.hist.length > d.rows.length ? `<div class="note">แสดง ${d.rows.length} รายการล่าสุด จากทั้งหมด ${d.hist.length} รายการ</div>` : ''}</div>
<div class="sec"><h2><i>5</i>รูปถ่ายประกอบ</h2><div class="photos">${[0,1,2,3].map(i=>`<div>${more[i] ? `<img class="ph" src="${more[i]}" alt="">` : ''}</div>`).join('')}</div>
 <div class="note">${more.length ? `รูปเพิ่มเติม ${more.length} รูปจากการบันทึกครั้งนี้` : 'ไม่มีรูปเพิ่มเติม'}</div></div>
<div class="sec"><h2><i>6</i>ความเห็น / การดำเนินการของเจ้าหน้าที่</h2><div class="lines"><div></div><div></div></div></div>
<div class="sign"><div><div class="ln"></div>(.............................................)<br>ผู้รายงาน</div><div><div class="ln"></div>(.............................................)<br>ผู้ตรวจสอบ / ผู้บังคับบัญชา</div></div>
<div class="foot"><span>เอกสารนี้สร้างจากระบบ BangboCar · ข้อมูลส่วนบุคคล ห้ามเผยแพร่</span><span>${e(d.no)}</span></div>`;
    return {css, body};
  }

  /* ---------- แบบ 4 แบบฟอร์มตารางราชการ ขาวดำ ---------- */
  function style4(d, color){
    const css = `.page{padding:12mm 14mm 10mm;font-size:12.5px;color:#000}
.c{text-align:center}.c img{width:46px;height:53px;object-fit:contain;filter:grayscale(1)}.c h1{font-size:18px;margin-top:2px}.c p{font-size:12px}
.secret{position:absolute;top:9mm;right:14mm;border:1.5px solid #000;padding:1px 8px;font-weight:700;font-size:11px}
.no{display:flex;justify-content:space-between;font-size:11.5px;margin:3mm 0 2mm}
table.f td,table.f th{border:1px solid #000;padding:3px 7px;vertical-align:top}table.f th{background:#e5e5e5;text-align:left;font-weight:700}
.lb{width:43mm;background:#f5f5f5;font-weight:600;white-space:nowrap}.phc{width:38mm;text-align:center;vertical-align:middle!important;padding:3px!important}
.phc .bx{width:100%;height:40mm;display:grid;place-items:center;overflow:hidden}.phc img.ph{filter:grayscale(1)}
.box{display:inline-block;width:11px;height:11px;border:1.2px solid #000;margin:0 3px -1px 8px;text-align:center;line-height:9px;font-size:10px;font-weight:700}.box:first-child{margin-left:0}
.st{font-weight:700;margin:3mm 0 1.5mm}
table.h{font-size:11px}table.h th,table.h td{border:1px solid #000;padding:3px 5px;vertical-align:top}table.h th{background:#e5e5e5}
.pg{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}.pg div{border:1px solid #000;height:22mm;overflow:hidden}.pg img.ph{filter:grayscale(1)}
.sig{display:grid;grid-template-columns:1fr 1fr;gap:10mm;text-align:center;margin-top:auto;padding-top:3mm;font-size:12px;line-height:1.75;break-inside:avoid}
.ft{font-size:9.5px;color:#555;margin-top:3mm;display:flex;justify-content:space-between}`;
    const cssColor = color ? `.page{color:#0f172a}.c img,.phc img.ph,.pg img.ph{filter:none}.c h1{color:#0b2559}.c p{color:#334155}
.secret{border-color:#b91c1c;color:#b91c1c}
table.f td,table.f th,table.h th,table.h td,.pg div,.cm{border-color:#64748b!important}
table.f th,table.h th{background:#0b2559;color:#fff}.lb{background:#eef3fb;color:#0b2559}
.st{color:#0b2559;border-left:4px solid #c9a227;padding-left:6px}
.lvr{color:#dc2626;font-weight:700}.lvy{color:#d97706;font-weight:700}.lvg{color:#16a34a;font-weight:700}.wy{color:#b91c1c;font-weight:700}
table.h tr:nth-child(even) td{background:#f8fafc}.ft{color:#64748b}` : '';
    const val = x=> x ? e(x) : '<span style="color:#888">–</span>';
    const lv = ['r','y','g'].map(k=>`<span class="box">${d.lk === k ? '✓' : ''}</span><span class="${color && d.lk === k ? 'lv' + k : ''}">${LVN[k].replace('สี','')}</span>`).join('');
    const more = d.ph.slice(1, 5);
    const body = `<div class="secret">ลับ</div>
<div class="c"><img src="${d.logo}" alt=""><h1>แบบบันทึกข้อมูลบุคคลกลุ่มเสี่ยง</h1><p>สถานีตำรวจภูธรบางบ่อ อำเภอบางบ่อ จังหวัดสมุทรปราการ</p></div>
<div class="no"><span>เลขที่รายการ ${e(d.no)}</span><span>วันที่บันทึก ${e(d.dateL)}${d.time ? ` เวลา ${e(d.time)}` : ''}</span></div>
<table class="f"><tr><th colspan="3">ส่วนที่ 1 ข้อมูลบุคคล</th></tr>
<tr><td class="lb">ชื่อ – สกุล</td><td><b>${val(d.name)}</b>${d.nick ? ` (ชื่อเล่น ${e(d.nick)})` : ''}</td><td class="phc" rowspan="5"><div class="bx">${d.ph[0] ? `<img class="ph" src="${d.ph[0]}" alt="">` : SIL('#d4d4d4') + '<div style="font-size:10px">รูปถ่าย</div>'}</div></td></tr>
<tr><td class="lb">เลขประจำตัวประชาชน</td><td>${val(d.idno)}</td></tr><tr><td class="lb">อายุ</td><td>${val(d.age)}</td></tr>
<tr><td class="lb">โทรศัพท์</td><td>${val(d.phone)}</td></tr><tr><td class="lb">ที่อยู่ปัจจุบัน</td><td>${val(d.addr)}</td></tr>
<tr><td class="lb">ระดับการศึกษา</td><td colspan="2">${val(d.edu)}</td></tr><tr><td class="lb">สถานศึกษา / ที่ทำงาน</td><td colspan="2">${val(d.work)}</td></tr>
<tr><th colspan="3">ส่วนที่ 2 ข้อมูลความเสี่ยงและการพบ</th></tr>
<tr><td class="lb">ประเภทกลุ่มเสี่ยง</td><td colspan="2">${val(d.type)}</td></tr><tr><td class="lb">ระดับความเสี่ยง</td><td colspan="2">${lv}</td></tr>
<tr><td class="lb">สถานที่พบ / จับกุม</td><td colspan="2">${val(d.place)}</td></tr><tr><td class="lb">ข้อหา / พฤติกรรม</td><td colspan="2">${val(d.behave)}</td></tr>
<tr><td class="lb">อาวุธ / สิ่งผิดกฎหมาย</td><td colspan="2"><span class="box">${d.weapon ? '✓' : ''}</span><span class="${d.weapon ? 'wy' : ''}">มี${d.weapon ? ` ระบุ ${e(d.weapon)}` : ''}</span> <span class="box">${d.weapon ? '' : '✓'}</span>ไม่มี</td></tr></table>
<div class="st">ส่วนที่ 3 ประวัติการบันทึก (${d.hist.length} ครั้ง${d.hist.length > d.rows.length ? ` · แสดง ${d.rows.length} ครั้งล่าสุด` : ''})</div>
<table class="h"><tr><th style="width:10mm">ครั้งที่</th><th style="width:18mm">วันที่</th><th>ประเภท</th><th style="width:13mm">ระดับ</th><th>สถานที่</th><th>พฤติกรรม</th><th style="width:18mm">อาวุธ</th></tr>
${d.rows.map((h,i)=>`<tr><td style="text-align:center">${d.hist.length - i}</td><td>${e(h.date)}</td><td>${e(h.type)}</td><td class="${color ? 'lv' + h.lk : ''}">${e(h.lv)}</td><td>${e(h.place)}</td><td>${e(h.behave)}</td><td>${e(h.weapon)}</td></tr>`).join('')}</table>
<div class="st">ส่วนที่ 4 ความเห็นเจ้าหน้าที่</div><div class="cm" style="border:1px solid #000;height:${more.length ? 16 : 30}mm"></div>
${more.length ? `<div class="st">ส่วนที่ 5 รูปถ่ายประกอบ</div><div class="pg">${[0,1,2,3].map(i=>`<div>${more[i] ? `<img class="ph" src="${more[i]}" alt="">` : ''}</div>`).join('')}</div>` : ''}
<div class="sig"><div>ลงชื่อ ......................................... ผู้รายงาน<br>( ......................................... )<br>ตำแหน่ง .........................................</div><div>ลงชื่อ ......................................... ผู้ตรวจสอบ<br>( ......................................... )<br>ตำแหน่ง .........................................</div></div>
<div class="ft"><span>สร้างจากระบบ BangboCar · พิมพ์ ${e(d.printed)} · ข้อมูลส่วนบุคคล ห้ามเผยแพร่</span><span>${e(d.no)}</span></div>`;
    return {css: css + cssColor, body};
  }

  async function build(rowNo){
    const r = R.find(x=>x.row === rowNo), s = STAFF && STAFF[rowNo];
    if(!r || !s) throw new Error('nodata');
    const hist = history(r), ph = await photos(s);
    const id13 = String(s.idno||'').replace(/\D/g,'').length === 13;
    const ws = hist.filter(h=>v((STAFF[h.row]||{}).weapon) || h.weapon).length;
    const rows = hist.slice(0, 6).map(h=>{ const t = STAFF[h.row] || {}; return { cur: h.row === r.row, date: dShort(h.date), type: v(h.type) || '–', lk: lvKey(h.level), lv: v(h.level) || 'ไม่ระบุ', place: v(t.place) || '–', behave: v(t.behave) || '–', weapon: v(t.weapon) || '–' }; });
    const age = r.age != null && r.age !== '' ? r.age + ' ปี' : '';
    return { no: 'RISK-' + String(r.row).padStart(4, '0'), dateL: dLong(r.date), time: fmtTime(s.time), printed: now(),
      name: v(s.name), nick: v(s.nick), idno: /ไม่ทราบ/.test(s.idno||'') ? 'ไม่ทราบ' : fmtId(v(s.idno)), age, phone: fmtTel(v(s.phone)), addr: v(s.addr),
      edu: v(r.edu), work: v(s.work), type: v(r.type), lk: lvKey(r.level), place: v(s.place), behave: v(s.behave), weapon: v(s.weapon),
      hist, rows, byId: id13, wCount: ws, first: dLong(hist[hist.length-1].date), last: dLong(hist[0].date), ph,
      logo: new URL('logo.webp', location.href).href };
  }

  function print(html, title){
    document.getElementById('rrFrame')?.remove();
    const f = document.createElement('iframe'); f.id = 'rrFrame'; f.title = 'พิมพ์รายงาน';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write(html); d.close();
    const go = async ()=>{
      try{ await d.fonts.ready; }catch(_){}
      await Promise.all([...d.images].map(im=>im.complete ? 0 : new Promise(r=>{ im.onload = im.onerror = r; })));
      setTimeout(()=>{ const ot = document.title; document.title = title; f.contentWindow.focus(); f.contentWindow.print(); setTimeout(()=>{ document.title = ot; }, 1500); }, 250);
    };
    if(d.readyState === 'complete') go(); else f.onload = go;
  }


  /* ---------- มือถือ: สร้างไฟล์ PDF จริงในเครื่อง (มือถือสั่งพิมพ์จาก iframe ไม่ได้) ---------- */
  const MOBILE = /iP(hone|ad|od)|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || matchMedia('(pointer:coarse)').matches;
  const loadJS = (src, test)=> test() ? Promise.resolve() : new Promise((res, rej)=>{ const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = ()=>rej(new Error('load')); document.head.appendChild(sc); });
  const toData = u=>fetch(u).then(r=>r.blob()).then(b=>new Promise(res=>{ const fr = new FileReader(); fr.onload = ()=>res(fr.result); fr.readAsDataURL(b); }));
  let sarabunP = null;
  const sarabunCSS = ()=> sarabunP = sarabunP || fetch('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;500;600;700&display=swap').then(r=>r.text()).then(async css=>{
    const out = [];
    let blocks = css.split(/(?=\/\* )/).filter(b=>/\/\* (thai|latin) \*\//.test(b));
    if(!blocks.length) blocks = css.match(/@font-face\s*\{[^}]*\}/g) || [];
    for(const b of blocks){ const m = b.match(/url\((https:[^)]+)\)/); out.push(m ? b.replace(m[1], await toData(m[1])) : b); }
    return out.join('\n');
  }).catch(()=>{ sarabunP = null; return ''; });
  /* ครอบ CSS ของรายงานให้มีผลเฉพาะในกล่อง #rrStage (ไม่ไปชนกับสไตล์ของหน้าเว็บ) */
  const scope = css=> css.replace(/@page\{[^}]*\}/g, '').replace(/(^|\})\s*([^{}@]+)\{/g, (m, b, sel)=> b + sel.split(',').map(x=>{ x = x.trim(); return /^(html|body)$/.test(x) ? '#rrStage' : '#rrStage ' + x; }).join(',') + '{');
  async function makePdf(css, body, title){
    await Promise.all([
      loadJS('https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js', ()=>!!window.htmlToImage),
      loadJS('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', ()=>!!(window.jspdf && window.jspdf.jsPDF))]);
    const fcss = await sarabunCSS();
    document.getElementById('rrStage')?.remove();
    /* แยกไว้ใน iframe เพื่อไม่ให้สไตล์ของหน้าเว็บปนกับรายงาน */
    const stage = document.createElement('iframe'); stage.id = 'rrStage';
    stage.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;background:#fff';
    document.body.appendChild(stage);
    const sd = stage.contentDocument;
    sd.open(); sd.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><style>${fcss}</style><style>${BASE}${css}.page{width:794px;min-height:1123px}</style></head><body><div class="page">${body}</div></body></html>`); sd.close();
    try{
      try{ await sd.fonts.load("600 16px Sarabun"); await sd.fonts.load("400 16px Sarabun"); await sd.fonts.ready; }catch(_){}
      await Promise.all([...sd.images].map(im=>im.complete ? 0 : new Promise(r=>{ im.onload = im.onerror = r; })));
      await new Promise(r=>setTimeout(r, 150));
      const pg = sd.querySelector('.page'), H = Math.max(1123, pg.scrollHeight);
      const opt = { pixelRatio: 2, backgroundColor: '#ffffff', width: 794, height: H, fontEmbedCSS: fcss || undefined,
        imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' };
      await htmlToImage.toCanvas(pg, opt);                         // รอบแรก: โหลดฟอนต์/รูป
      const cv = await htmlToImage.toCanvas(pg, opt);
      const pdf = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', orientation: 'portrait', compress: true});
      const pagePx = Math.round(cv.width * 297 / 210), n = Math.max(1, Math.ceil((cv.height - 4) / pagePx)), previews = [];
      for(let i = 0; i < n; i++){
        const c = document.createElement('canvas'); c.width = cv.width; c.height = pagePx;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(cv, 0, i * pagePx, cv.width, Math.min(pagePx, cv.height - i * pagePx), 0, 0, cv.width, Math.min(pagePx, cv.height - i * pagePx));
        const url = c.toDataURL('image/jpeg', 0.9); previews.push(url);
        if(i) pdf.addPage();
        pdf.addImage(url, 'JPEG', 0, 0, 210, 297);
      }
      pdf.setProperties({title});
      return { blob: pdf.output('blob'), previews };
    } finally { stage.remove(); }
  }
  function pdfDialog(blob, previews, name){
    document.getElementById('rrDlg')?.remove();
    if(!document.getElementById('rrDlgCss')){ const st = document.createElement('style'); st.id = 'rrDlgCss'; st.textContent = `#rrDlg{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.65);display:flex;align-items:center;justify-content:center;padding:12px;font-family:'Prompt',sans-serif}
#rrDlg .bx{background:#fff;color:#0f172a;border-radius:16px;width:100%;max-width:560px;max-height:94vh;display:flex;flex-direction:column;overflow:hidden}
#rrDlg .hd{padding:10px 14px;font-weight:700;font-size:15px;border-bottom:1px solid #e2e8f0}#rrDlg .hd small{display:block;font-weight:500;color:#64748b;font-size:12px}
#rrDlg .im{overflow:auto;background:#e2e8f0;padding:10px;display:flex;flex-direction:column;gap:10px}#rrDlg .im img{width:100%;display:block;box-shadow:0 2px 10px rgba(0,0,0,.15)}
#rrDlg .ac{display:flex;gap:8px;padding:10px 12px}#rrDlg button{flex:1;border:0;border-radius:10px;padding:12px 8px;font:600 14.5px 'Prompt',sans-serif;cursor:pointer}
#rrDlg .go{background:#06c755;color:#fff}#rrDlg .dl{background:#1d4ed8;color:#fff}#rrDlg .cl{background:#e2e8f0;color:#0f172a;flex:.6}`; document.head.appendChild(st); }
    let file = null; try{ file = new File([blob], name, {type: 'application/pdf'}); }catch(_){}
    const canShare = !!(file && navigator.canShare && navigator.canShare({files: [file]}));
    const u = URL.createObjectURL(blob), d = document.createElement('div'); d.id = 'rrDlg';
    d.innerHTML = `<div class="bx"><div class="hd">📄 ${e(name)}<small>ไฟล์ PDF ขนาด A4 · ${previews.length} หน้า · ${(blob.size/1024).toFixed(0)} KB</small></div><div class="im">${previews.map(p=>`<img src="${p}" alt="ตัวอย่างหน้า">`).join('')}</div>
<div class="ac">${canShare ? '<button class="go" type="button">📤 แชร์ PDF</button>' : ''}<button class="dl" type="button">${canShare ? '⬇️ เปิด/บันทึก' : '⬇️ บันทึก PDF'}</button><button class="cl" type="button">ปิด</button></div></div>`;
    const close = ()=>{ d.remove(); setTimeout(()=>URL.revokeObjectURL(u), 60000); };
    d.querySelector('.cl').onclick = close;
    d.addEventListener('click', ev=>{ if(ev.target === d) close(); });
    if(canShare) d.querySelector('.go').onclick = async ()=>{ try{ await navigator.share({files: [file], title: name}); }catch(_){} };
    d.querySelector('.dl').onclick = ()=>{ const a = document.createElement('a'); a.href = u; a.download = name; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
    document.body.appendChild(d);
  }

  window.riskReport = async function(rowNo, kind, btn){
    if(!STAFF) return;
    const old = btn ? btn.textContent : ''; if(btn){ btn.disabled = true; btn.textContent = '⏳'; }
    try{
      const d = await build(rowNo);
      const {css, body} = kind === 2 ? style4(d, false) : kind === 3 ? style4(d, true) : style1(d);
      const title = `รายงานบุคคล_${(d.name || d.no).replace(/\s+/g,'_')}_แบบ${kind}`;
      if(MOBILE || window.RR_FORCE_PDF){
        if(typeof toast === 'function') toast('⏳ กำลังสร้างไฟล์ PDF…');
        const {blob, previews} = await makePdf(css, body, title);
        pdfDialog(blob, previews, title + '.pdf');
      } else {
        print(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${e(title)}</title>${FONT}<style>${BASE}${css}</style></head><body><div class="page">${body}</div></body></html>`, title);
      }
    }catch(err){
      if(err && err.message === 'auth' && typeof authFail === 'function') authFail(err.j, ()=>window.riskReport(rowNo, kind));
      else { console.error('riskReport', err); if(typeof toast === 'function') toast('⚠️ สร้างรายงานไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    }finally{ if(btn){ btn.disabled = false; btn.textContent = old; } }
  };

  /* มือถือ: ปุ่มเดียวใต้ชื่อ → เลือกแบบ */
  window.riskReportPick = function(rowNo, btn){
    document.getElementById('rrPick')?.remove();
    const d = document.createElement('div'); d.id = 'rrPick';
    d.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Prompt,sans-serif';
    const s = STAFF && STAFF[rowNo] || {};
    const it = (k, t, sub)=>`<button type="button" data-k="${k}" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid #e2e8f0;background:#fff;border-radius:12px;padding:12px 14px;margin-top:8px;font:inherit;cursor:pointer;color:#0f172a"><span style="font-size:24px">📄</span><span><b style="font-size:15px">${t}</b><br><small style="color:#64748b">${sub}</small></span></button>`;
    d.innerHTML = `<div style="background:#f8fafc;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))"><div style="font-weight:700;font-size:16px">รายงานบุคคล PDF</div><div style="color:#64748b;font-size:13px">${e(s.name || '')}</div>
${it(1, 'แบบ 1 · ทางการ กรมท่า', 'สี · มีลายน้ำ ใช้ภายในราชการ')}${it(2, 'แบบ 2 · แบบฟอร์มตาราง ขาวดำ', 'ประหยัดหมึก พิมพ์ขาวดำได้ชัด')}${it(3, 'แบบ 3 · แบบฟอร์มตาราง สี', 'ตารางเดียวกับแบบ 2 แต่เป็นสี')}
<button type="button" class="x" style="width:100%;margin-top:10px;border:0;background:#e2e8f0;border-radius:12px;padding:12px;font:600 15px Prompt,sans-serif">ยกเลิก</button></div>`;
    d.addEventListener('click', ev=>{ const b = ev.target.closest('[data-k]'); if(b){ d.remove(); window.riskReport(rowNo, +b.dataset.k, btn); } else if(ev.target === d || ev.target.closest('.x')) d.remove(); });
    document.body.appendChild(d);
  };
})();
