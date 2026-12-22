// Minimap & Big City Map V7 — Greater Dhaka Metro (14km) with Zero-Overlap District Pills & High-Contrast POIs
export class MinimapRenderer {
  constructor(city, callbacks = {}) {
    this.city = city;
    this.callbacks = callbacks;
    this.miniCanvas = document.getElementById('minimap-canvas');
    this.miniCtx = this.miniCanvas ? this.miniCanvas.getContext('2d') : null;
    this.bigCanvas = document.getElementById('bigmap-canvas');
    this.bigCtx = this.bigCanvas ? this.bigCanvas.getContext('2d') : null;
    this.waypoint = null;
    this.smoothHeading = 0;

    if (this.bigCanvas) {
      this.bigCanvas.style.cursor = 'crosshair';
      this.bigCanvas.addEventListener('click', (e) => {
        const pt = this._bigCanvasToWorld(e);
        this.waypoint = pt;
        if (this.callbacks.onSetWaypoint) this.callbacks.onSetWaypoint(pt);
      });
      this.bigCanvas.addEventListener('dblclick', (e) => {
        const pt = this._bigCanvasToWorld(e);
        this.waypoint = null;
        if (this.callbacks.onFastTravel) this.callbacks.onFastTravel(pt);
      });
      this.bigCanvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.waypoint = null;
        if (this.callbacks.onSetWaypoint) this.callbacks.onSetWaypoint(null);
      });
    }
  }

  _bigCanvasToWorld(e) {
    const rect = this.bigCanvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    return {
      x: Math.max(-6400, Math.min(6400, nx * 13800 - 6900)),
      z: Math.max(-6400, Math.min(6400, ny * 13800 - 6900)),
    };
  }

  _drawCurvedLake(ctx, toX, toY, l) {
    const hw = l.width / 2;
    const hd = l.depth / 2;
    ctx.fillStyle = '#0e7490';
    ctx.beginPath();
    ctx.moveTo(toX(l.x - hw), toY(l.z - hd * 0.65));
    ctx.quadraticCurveTo(toX(l.x - hw * 0.48), toY(l.z - hd * 1.18), toX(l.x), toY(l.z - hd * 0.92));
    ctx.quadraticCurveTo(toX(l.x + hw * 0.48), toY(l.z - hd * 1.15), toX(l.x + hw), toY(l.z - hd * 0.65));
    ctx.lineTo(toX(l.x + hw), toY(l.z + hd * 0.68));
    ctx.quadraticCurveTo(toX(l.x + hw * 0.48), toY(l.z + hd * 1.15), toX(l.x), toY(l.z + hd * 0.92));
    ctx.quadraticCurveTo(toX(l.x - hw * 0.48), toY(l.z + hd * 1.18), toX(l.x - hw), toY(l.z + hd * 0.62));
    ctx.closePath();
    ctx.fill();
  }

  renderMini(entity, policeUnits, missionTarget, cameraYaw = null) {
    const ctx = this.miniCtx;
    if (!ctx) return;
    const w = this.miniCanvas.width;
    const h = this.miniCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.14;

    // Auto-clear GPS waypoint once player arrives within 28m
    if (this.waypoint && Math.hypot(entity.position.x - this.waypoint.x, entity.position.z - this.waypoint.z) < 28) {
      this.waypoint = null;
    }

    // Smooth Heading-Up GTA-style Radar Rotation!
    const targetHeading = cameraYaw !== null ? cameraYaw : entity.rotY;
    let hDiff = targetHeading - this.smoothHeading;
    while (hDiff > Math.PI) hDiff -= Math.PI * 2;
    while (hDiff < -Math.PI) hDiff += Math.PI * 2;
    this.smoothHeading += hDiff * 0.18;
    const mapRot = this.smoothHeading - Math.PI;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0b221b';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(mapRot);

    const toX = (wx) => (wx - entity.position.x) * scale;
    const toY = (wz) => (wz - entity.position.z) * scale;

    if (this.city.lake) this._drawCurvedLake(ctx, toX, toY, this.city.lake);
    [this.city.uttaraLake, this.city.dhanmondiLake, this.city.gulshanLake, this.city.burigangaRiver].forEach((ul) => {
      if (!ul) return;
      ctx.fillStyle = '#0e7490';
      ctx.fillRect(toX(ul.x - ul.width / 2), toY(ul.z - ul.depth / 2), ul.width * scale, ul.depth * scale);
    });

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    this.city.roadGridX.forEach((rx) => { ctx.beginPath(); ctx.moveTo(toX(rx), toY(-6600)); ctx.lineTo(toX(rx), toY(6600)); ctx.stroke(); });
    this.city.roadGridZ.forEach((rz) => { ctx.beginPath(); ctx.moveTo(toX(-6600), toY(rz)); ctx.lineTo(toX(6600), toY(rz)); ctx.stroke(); });

    if (this.city.metroRail) {
      ctx.save();
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(toX(this.city.metroRail.x), toY(this.city.metroRail.zStart)); ctx.lineTo(toX(this.city.metroRail.x), toY(this.city.metroRail.zEnd)); ctx.stroke();
      ctx.restore();
    }

    this.city.pois.forEach((poi) => {
      ctx.fillStyle = poi.type === 'petrol' ? '#22c55e' : '#38bdf8';
      ctx.beginPath(); ctx.arc(toX(poi.x), toY(poi.z), 4.0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#062016'; ctx.lineWidth = 1.2; ctx.stroke();
    });

    if (this.city.airstrips) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      this.city.airstrips.forEach((as) => {
        ctx.beginPath();
        ctx.moveTo(toX(as.x - as.length / 2), toY(as.z));
        ctx.lineTo(toX(as.x + as.length / 2), toY(as.z));
        ctx.stroke();
      });
    }

    if (this.city.helipads) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 9px Outfit, sans-serif';
      this.city.helipads.forEach((hp) => {
        const hx = toX(hp.x);
        const hy = toY(hp.z);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(hx, hy, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#091510';
        ctx.fillText('H', hx, hy + 0.5);
      });
    }

    policeUnits.forEach((u) => {
      if (!u.active) return;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(toX(u.mesh.position.x), toY(u.mesh.position.z), 3.8, 0, Math.PI * 2); ctx.fill();
    });

    const navTarget = missionTarget || this.waypoint;
    if (navTarget) {
      ctx.save();
      ctx.strokeStyle = missionTarget ? 'rgba(251, 191, 36, 0.85)' : 'rgba(56, 189, 248, 0.9)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(toX(navTarget.x), toY(navTarget.z));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = missionTarget ? '#fbbf24' : '#38bdf8';
      ctx.beginPath(); ctx.arc(toX(navTarget.x), toY(navTarget.z), 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // Player heading arrow (rotates relative to radar heading so forward is UP!)
    ctx.rotate(-entity.rotY + Math.PI);
    ctx.fillStyle = '#19d48b';
    ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(5.8, 6.2); ctx.lineTo(0, 3.2); ctx.lineTo(-5.8, 6.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();

    // Orbiting North ('N') Compass Pill around outer rim of circular radar!
    const nRad = Math.min(cx, cy) - 10;
    const nAng = mapRot - Math.PI / 2;
    const nx = cx + Math.cos(nAng) * nRad;
    const ny = cy + Math.sin(nAng) * nRad;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 20, 16, 0.9)';
    ctx.beginPath(); ctx.arc(nx, ny, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#19d48b'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 9.5px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.5);
    ctx.restore();
  }

  renderBig(entity, policeUnits, missionTarget, lang = 'en') {
    const ctx = this.bigCtx;
    if (!ctx) return;
    const w = this.bigCanvas.width;
    const h = this.bigCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#081a15';
    ctx.fillRect(0, 0, w, h);

    const sx = w / 13800;
    const sy = h / 13800;
    const toX = (wx) => (wx + 6900) * sx;
    const toY = (wz) => (wz + 6900) * sy;

    if (this.city.lake) this._drawCurvedLake(ctx, toX, toY, this.city.lake);
    [this.city.uttaraLake, this.city.dhanmondiLake, this.city.gulshanLake, this.city.burigangaRiver].forEach((ul) => {
      if (!ul) return;
      ctx.fillStyle = '#0e7490';
      ctx.fillRect(toX(ul.x - ul.width / 2), toY(ul.z - ul.depth / 2), ul.width * sx, ul.depth * sy);
    });

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    this.city.roadGridX.forEach((rx) => { ctx.beginPath(); ctx.moveTo(toX(rx), toY(-6600)); ctx.lineTo(toX(rx), toY(6600)); ctx.stroke(); });
    this.city.roadGridZ.forEach((rz) => { ctx.beginPath(); ctx.moveTo(toX(-6600), toY(rz)); ctx.lineTo(toX(6600), toY(rz)); ctx.stroke(); });

    if (this.city.metroRail) {
      ctx.save();
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(toX(this.city.metroRail.x), toY(this.city.metroRail.zStart)); ctx.lineTo(toX(this.city.metroRail.x), toY(this.city.metroRail.zEnd)); ctx.stroke();
      ctx.restore();
    }

    (this.city.flyovers || (this.city.flyover ? [this.city.flyover] : [])).forEach((f) => {
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(toX(f.xStart), toY(f.z)); ctx.lineTo(toX(f.xEnd), toY(f.z)); ctx.stroke();
    });

    // POIs (30 Filling Stations + 10 Garages + 12 Helipads + 4 Runways)
    this.city.pois.forEach((poi) => {
      ctx.fillStyle = poi.type === 'petrol' ? '#22c55e' : '#38bdf8';
      ctx.beginPath(); ctx.arc(toX(poi.x), toY(poi.z), 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#04130f'; ctx.lineWidth = 1.4; ctx.stroke();
    });

    if (this.city.airstrips) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.2;
      this.city.airstrips.forEach((as) => {
        const ax0 = toX(as.x - Math.max(150, as.length) / 2);
        const ax1 = toX(as.x + Math.max(150, as.length) / 2);
        const ay = toY(as.z);
        ctx.beginPath();
        ctx.moveTo(ax0, ay);
        ctx.lineTo(ax1, ay);
        ctx.stroke();
      });
    }

    if (this.city.helipads) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 9.5px Outfit, sans-serif';
      this.city.helipads.forEach((hp) => {
        const hx = toX(hp.x);
        const hy = toY(hp.z);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(hx, hy, 6.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#091510';
        ctx.fillText('H', hx, hy + 0.5);
      });
    }

    // Curated screen-space label offsets prevent ANY overlap across all 19 zones!
    const labelOffsets = {
      sangsad_area: [-46, -24],
      banani: [26, -12],
      farmgate: [-20, -4],
      hatirjheel: [44, 24],
      gulshan: [48, -24],
      dhanmondi: [-38, 16],
      airport: [14, -14],
    };

    if (this.city.districts) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.city.districts.forEach((d) => {
        const off = labelOffsets[d.id] || [0, 0];
        const lx = Math.max(46, Math.min(w - 46, toX(d.x) + off[0]));
        const ly = Math.max(18, Math.min(h - 18, toY(d.z) + off[1]));
        const label = lang === 'bn' ? d.nameBn : d.name;

        ctx.font = lang === 'bn' ? '600 10.5px "Hind Siliguri", sans-serif' : '700 9.5px Outfit, sans-serif';
        const tw = ctx.measureText(label).width;
        const pw = tw + 10;
        const ph = 15;

        ctx.fillStyle = 'rgba(6, 22, 17, 0.82)';
        ctx.fillRect(lx - pw / 2, ly - ph / 2, pw, ph);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - pw / 2, ly - ph / 2, pw, ph);

        ctx.fillStyle = '#f8fafc';
        ctx.fillText(label, lx, ly + 0.5);
      });
    }

    policeUnits.forEach((u) => {
      if (!u.active) return;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(toX(u.mesh.position.x), toY(u.mesh.position.z), 5, 0, Math.PI * 2); ctx.fill();
    });

    const navTarget = missionTarget || this.waypoint;
    if (navTarget) {
      ctx.save();
      ctx.strokeStyle = missionTarget ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(toX(entity.position.x), toY(entity.position.z));
      ctx.lineTo(toX(navTarget.x), toY(navTarget.z));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = missionTarget ? '#fbbf24' : '#38bdf8';
      ctx.beginPath(); ctx.arc(toX(navTarget.x), toY(navTarget.z), 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.stroke();
    }

    ctx.save();
    ctx.translate(toX(entity.position.x), toY(entity.position.z));
    ctx.rotate(-entity.rotY + Math.PI);
    ctx.fillStyle = '#19d48b';
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6.5, 7); ctx.lineTo(-6.5, 7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();

    // Crisp bottom map hint bar
    ctx.save();
    ctx.fillStyle = 'rgba(5, 18, 14, 0.84)';
    ctx.fillRect(10, h - 28, w - 20, 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = lang === 'bn' ? '600 11px "Hind Siliguri", sans-serif' : '600 10.5px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      lang === 'bn'
        ? 'ক্লিক: GPS রুট সেট • ডাবল-ক্লিক: দ্রুত ভ্রমণ (এয়ারপোর্ট / হেলিপ্যাড / গ্যারেজ) • রাইট-ক্লিক: রুট মুছুন'
        : 'Click: Set GPS Route  •  Double-Click: Fast Travel (Airport / Helipads / Garages)  •  Right-Click: Clear',
      w / 2,
      h - 17
    );
    ctx.restore();
  }
}
