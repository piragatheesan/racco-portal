import { useRef, useState, useEffect } from 'react';
import raccoLogo from '../assets/racco-logo.png';
import cardBg from '../assets/card-bg.png';

// Card is 1050×600 matching the mockup exactly
const CW = 1050;
const CH = 600;

export default function IDCards() {
  const [form, setForm] = useState({ name:'', role:'', mid:'RACCO-001', colody:'', rmis:'', ri:'', dob:'', year:'2025–26' });
  const [photo,    setPhoto]    = useState(null);
  const [photoImg, setPhotoImg] = useState(null);
  const [bgImg,    setBgImg]    = useState(null);
  const [zoom,     setZoom]     = useState(1);      // 1 = fitted "cover", >1 zooms in
  const [offset,   setOffset]   = useState({ x: 0, y: 0 }); // drag pan, in card px
  const canvasRef = useRef();
  const dragState = useRef(null);

  const dobDisplay = form.dob
    ? new Date(form.dob).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' })
    : '';

  // Load background
  useEffect(() => {
    const img = new Image();
    img.src = cardBg;
    img.onload = () => setBgImg(img);
  }, []);

  // Load photo
  useEffect(() => {
    if (!photo) { setPhotoImg(null); return; }
    const img = new Image();
    img.src = photo;
    img.onload = () => { setPhotoImg(img); setZoom(1); setOffset({ x: 0, y: 0 }); };
  }, [photo]);

  // Redraw on every change
  useEffect(() => { drawCard(); }, [form, photoImg, bgImg, zoom, offset]);

  // Circle geometry (also used for hit-testing drags)
  const circle = { cx: 210, cy: CH / 2 + 10, r: 160 };

  function drawCard() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, CW, CH);

    // ── Draw background image ────────────────────────────────────
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, CW, CH);
    } else {
      ctx.fillStyle = '#050e0a';
      ctx.fillRect(0, 0, CW, CH);
    }

    // ── Draw photo (circular, draggable + zoomable) ────────────────
    if (photoImg) {
      const { cx, cy, r } = circle;

      // "Cover" fit at zoom=1, scaled up as the user zooms in
      const baseScale = Math.max((r * 2) / photoImg.width, (r * 2) / photoImg.height);
      const scale = baseScale * zoom;
      const dw = photoImg.width * scale;
      const dh = photoImg.height * scale;
      const dx = cx - dw / 2 + offset.x;
      const dy = cy - dh / 2 + offset.y;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(photoImg, dx, dy, dw, dh);
      ctx.restore();

      // Thin ring around the circle to match the card's teal accent
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1de9b6';
      ctx.stroke();
    }

    // ── Text overlay ─────────────────────────────────────────────
    const tx = 415; // text start x
    const teal = '#1de9b6';
    const white = '#ffffff';

    // Full Name
    ctx.fillStyle = white;
    ctx.font = `bold 54px Manrope, sans-serif`;
    ctx.fillText(form.name || 'Full Name', tx, 230);

    // Designation
    ctx.fillStyle = teal;
    ctx.font = `600 18px Manrope, sans-serif`;
    ctx.fillText((form.role || 'Designation').toUpperCase(), tx, 265);

    // Fields
    const fields = [
      ['COLODY ID', form.colody || ''],
      ['RMIS ID',   form.rmis   || ''],
      ['RI ID',     form.ri     || ''],
      ['DOB',       dobDisplay],
    ];
    fields.forEach(([label, value], i) => {
      const fy = 315 + i * 48;
      ctx.fillStyle = '#c8d8d0';
      ctx.font = `500 15px Manrope, sans-serif`;
      ctx.fillText(label, tx, fy);
      ctx.fillStyle = white;
      ctx.font = `600 15px Manrope, sans-serif`;
      ctx.fillText(':  ' + value, tx + 100, fy);
    });
  }

  function downloadPng() {
    const canvas = canvasRef.current; if (!canvas) return;
    const a = document.createElement('a');
    a.download = `${(form.name||'member').replace(/\s+/g,'_')}_RACCO_ID.png`;
    a.href = canvas.toDataURL('image/png'); a.click();
  }

  function handlePrint() {
    const canvas = canvasRef.current; if (!canvas) return;
    const w = window.open('','_blank');
    w.document.write(`<html><body style="margin:0;background:#000;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${canvas.toDataURL('image/png')}" style="width:85.6mm;height:48.9mm"/></body></html>`);
    w.document.close(); w.onload=()=>w.print();
  }

  function handlePhotoUpload(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPhoto(ev.target.result);
    reader.readAsDataURL(file);
  }

  // ── Drag-to-reposition the photo inside the circle ────────────────
  function canvasScale() {
    const canvas = canvasRef.current;
    if (!canvas) return 1;
    const rect = canvas.getBoundingClientRect();
    return CW / rect.width; // convert on-screen px to card-space px
  }

  function pointerPos(e) {
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX, y: p.clientY };
  }

  function startDrag(e) {
    if (!photoImg) return;
    e.preventDefault();
    const { x, y } = pointerPos(e);
    dragState.current = { startX: x, startY: y, origin: { ...offset } };
    window.addEventListener('mousemove', onDrag);
    window.addEventListener('mouseup', endDrag);
    window.addEventListener('touchmove', onDrag, { passive: false });
    window.addEventListener('touchend', endDrag);
  }

  function onDrag(e) {
    if (!dragState.current) return;
    e.preventDefault();
    const { x, y } = pointerPos(e);
    const s = canvasScale();
    const dx = (x - dragState.current.startX) * s;
    const dy = (y - dragState.current.startY) * s;
    setOffset({ x: dragState.current.origin.x + dx, y: dragState.current.origin.y + dy });
  }

  function endDrag() {
    dragState.current = null;
    window.removeEventListener('mousemove', onDrag);
    window.removeEventListener('mouseup', endDrag);
    window.removeEventListener('touchmove', onDrag);
    window.removeEventListener('touchend', endDrag);
  }

  function resetPhotoPosition() {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  return (
    <div>
      <div className="ph">
        <div>
          <div style={{fontWeight:700,fontSize:15}}>Member ID Card Generator</div>
          <div style={{color:'var(--muted)',fontSize:12.5,marginTop:2}}>Rotaract Club of Colombo Odyssey · Print-ready PNG</div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="btn-ghost" onClick={handlePrint}><i className="bi bi-printer"/> Print</button>
          <button className="btn-racalbs" onClick={downloadPng}><i className="bi bi-download"/> Download PNG</button>
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1.4fr',gap:20}}>
        {/* Form */}
        <div className="app-card">
          <div style={{fontWeight:700,fontSize:14,marginBottom:14}}>Card Details</div>

          <label className="form-label-racco">Photo Upload</label>
          <div className="upload-zone" style={{marginBottom:14,borderColor:photo?'var(--red)':undefined}}
            onClick={()=>document.getElementById('photo-up').click()}>
            <input id="photo-up" type="file" accept="image/*" style={{display:'none'}} onChange={handlePhotoUpload}/>
            {photo
              ? <img src={photo} alt="" style={{width:72,height:72,borderRadius:'50%',objectFit:'cover',margin:'0 auto 8px',display:'block',border:'2px solid var(--red)'}}/>
              : <i className="bi bi-person-bounding-box" style={{fontSize:28,color:'var(--red2)',display:'block',marginBottom:8}}/>}
            <p style={{color:'var(--muted)',fontSize:13}}>{photo?'Click to change photo':'Upload a portrait photo'}</p>
            <small style={{fontSize:11,color:'var(--muted)'}}>Will be cropped to a circle — square headshots work best</small>
          </div>

          <div className="row g-3">
            <div className="col-12">
              <label className="form-label-racco">Full Name</label>
              <input className="form-control-racco" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} placeholder="e.g. Rtr. Vinuki Peiris"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">Designation</label>
              <input className="form-control-racco" value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value}))} placeholder="Secretary"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">Member ID</label>
              <input className="form-control-racco" value={form.mid} onChange={e=>setForm(p=>({...p,mid:e.target.value}))} placeholder="RACCO-001"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">COLODY ID</label>
              <input className="form-control-racco" value={form.colody} onChange={e=>setForm(p=>({...p,colody:e.target.value}))} placeholder="COLODY-1001"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">RMIS ID</label>
              <input className="form-control-racco" value={form.rmis} onChange={e=>setForm(p=>({...p,rmis:e.target.value}))} placeholder="RMIS-2241"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">RI ID</label>
              <input className="form-control-racco" value={form.ri} onChange={e=>setForm(p=>({...p,ri:e.target.value}))} placeholder="RI-9988"/>
            </div>
            <div className="col-6">
              <label className="form-label-racco">Date of Birth</label>
              <input type="date" className="form-control-racco" value={form.dob} onChange={e=>setForm(p=>({...p,dob:e.target.value}))}/>
            </div>
          </div>
        </div>

        {/* Canvas Preview */}
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{fontSize:11,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.05em',fontWeight:600}}>
            Live Preview
          </div>
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            onMouseDown={startDrag}
            onTouchStart={startDrag}
            style={{width:'100%',height:'auto',borderRadius:12,display:'block',boxShadow:'0 8px 40px rgba(0,0,0,0.7)',cursor:photoImg?'grab':'default',touchAction:'none'}}
          />
          {photoImg && (
            <div className="app-card" style={{padding:'12px 16px',display:'flex',alignItems:'center',gap:14}}>
              <i className="bi bi-arrows-move" style={{color:'var(--muted)',fontSize:15}} />
              <span style={{fontSize:12.5,color:'var(--muted)',whiteSpace:'nowrap'}}>Drag photo to reposition</span>
              <input
                type="range" min="1" max="3" step="0.01" value={zoom}
                onChange={e=>setZoom(parseFloat(e.target.value))}
                style={{flex:1}}
              />
              <i className="bi bi-zoom-in" style={{color:'var(--muted)',fontSize:15}} />
              <button className="btn-ghost" style={{padding:'5px 10px',fontSize:12,whiteSpace:'nowrap'}} onClick={resetPhotoPosition}>
                <i className="bi bi-arrow-counterclockwise"/> Reset
              </button>
            </div>
          )}
          <div style={{padding:'10px 14px',background:'rgba(29,233,182,0.06)',border:'1px solid rgba(29,233,182,0.2)',borderRadius:10,fontSize:12,color:'var(--muted)'}}>
            <i className="bi bi-lightbulb me-1" style={{color:'#1de9b6'}}/>
            For best results upload a photo with a transparent or plain background.
          </div>
        </div>
      </div>
    </div>
  );
}