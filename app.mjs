import { MODELLER, metniOku, sayiOku, kisaSayi, sonrakiDonum, tahminEt, tarihYaz, kalanYaz, ornekUret, noktalariYaz } from './core.mjs';

const $ = id => document.getElementById(id);
const ANAHTAR = 'hedefe-kac-gun-v1';
const RENK = { son: '#ff8a3d', dogru: '#5fd7ff', ustel: '#ff8f86', lojistik: '#5fcf7a' };
const AY3 = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const ORNEK = { metin: noktalariYaz(ornekUret()), ad: 'takipçi', hedef: '' };
let durum = { ...ORNEK };
let secilen = null;
let son = null;

const kacama = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* özel pencere */ } }
function yukle() {
  try {
    const d = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    if (!d || typeof d.metin !== 'string') return;
    durum = { metin: d.metin.slice(0, 200000), ad: String(d.ad ?? '').slice(0, 24), hedef: String(d.hedef ?? '').slice(0, 30) };
  } catch { /* bozuk */ }
}
const kisaTarih = (gun, yilli) => {
  const d = new Date(Math.round(gun) * 86400000);
  return `${d.getUTCDate()} ${AY3[d.getUTCMonth()]}${yilli ? ` ${d.getUTCFullYear()}` : ''}`;
};
const yilOf = gun => new Date(Math.round(gun) * 86400000).getUTCFullYear();

$('modelListe').innerHTML = MODELLER.map(m => `<li><i style="background:${RENK[m.id]}"></i><div><b>${m.ad}:</b> ${m.aciklama}</div></li>`).join('');

function formuDoldur() { $('metin').value = durum.metin; $('ad').value = durum.ad; $('hedef').value = durum.hedef; }
$('metin').oninput = () => { durum.metin = $('metin').value; kaydet(); gec(); };
$('ad').oninput = () => { durum.ad = $('ad').value; kaydet(); gec(); };
$('hedef').oninput = () => { durum.hedef = $('hedef').value; kaydet(); gec(); };
$('donum').onclick = () => {
  const { noktalar } = metniOku(durum.metin);
  if (!noktalar.length) return;
  durum.hedef = kisaSayi(sonrakiDonum(noktalar.at(-1).y));
  formuDoldur(); kaydet(); hesap();
};
$('ornek').onclick = () => { durum = { ...ORNEK }; secilen = null; formuDoldur(); kaydet(); hesap(); };
$('temizle').onclick = () => { durum = { metin: '', ad: '', hedef: '' }; secilen = null; formuDoldur(); kaydet(); hesap(); };

let zaman = 0;
function gec() { clearTimeout(zaman); zaman = setTimeout(hesap, 150); }

function hesap() {
  const { noktalar, hatalar } = metniOku(durum.metin);
  const ad = kacama(durum.ad.trim() || 'sayı');
  $('okunan').innerHTML = `${noktalar.length} ölçüm okundu${noktalar.length ? ` (${kisaTarih(noktalar[0].gun, true)} – ${kisaTarih(noktalar.at(-1).gun, true)})` : ''}.`
    + (hatalar.length ? ` <span class="uyari-yazi">Okuyamadığım satırlar: ${hatalar.slice(0, 8).join(', ')}${hatalar.length > 8 ? '…' : ''}</span>` : '');

  let hedef = null;
  const hedefYazi = durum.hedef.trim();
  if (hedefYazi) {
    hedef = sayiOku(hedefYazi);
    $('hedef').classList.toggle('hatali', hedef === null || hedef <= 0);
    if (hedef !== null && hedef <= 0) hedef = null;
  } else {
    $('hedef').classList.remove('hatali');
    if (noktalar.length) hedef = sonrakiDonum(noktalar.at(-1).y);
  }
  if (!hedefYazi && hedef) $('hedef').placeholder = kisaSayi(hedef);

  if (noktalar.length < 2 || hedef === null) {
    son = null;
    $('ozet').className = 'kart ozet';
    $('ozet').innerHTML = `<h2>Henüz hesap yok</h2><p class="not">${noktalar.length < 2 ? 'En az iki farklı günün ölçümü lazım. Ne kadar çok olursa sınav o kadar anlamlı olur.' : 'Hedefi bir sayı olarak yaz: 1.000.000, 1 milyon ya da 1M.'}</p>`;
    $('grafik').innerHTML = '';
    $('tahminler').innerHTML = '';
    return;
  }
  const r = tahminEt(noktalar, hedef);
  son = { r, noktalar, hedef, ad };
  ozetCiz(); tabloCiz(); grafikCiz();
}

function varisYazi(m, r) {
  if (m.yok) return { tarih: '—', kalan: 'bu veriyle çizilemiyor' };
  if (m.gecmisti) return { tarih: '—', kalan: 'eğri hedefi çoktan geçmişti' };
  if (m.varis === null) return { tarih: 'hiç', kalan: m.id === 'lojistik' ? `tavan ${kisaSayi(m.tavan)}` : 'sayı artmıyor' };
  if (m.varis === Infinity) return { tarih: '10+ yıl', kalan: 'çok uzak' };
  return { tarih: tarihYaz(Math.ceil(m.varis - 1e-9)), kalan: kalanYaz(m.varis, r.sonGun) };
}
function aralikYazi(m, r) {
  if (!m.aralik || m.gecmisti || m.varis === null || m.varis === Infinity) return '—';
  const { alt, ust } = m.aralik;
  if (alt === Infinity) return 'çoğunda hiç';
  const yilli = yilOf(alt) !== yilOf(r.sonGun) || (isFinite(ust) && yilOf(ust) !== yilOf(r.sonGun));
  return `${kisaTarih(Math.ceil(alt), yilli)} – ${isFinite(ust) ? kisaTarih(Math.ceil(ust), yilli) : 'hiç'}`;
}
const hataYazi = h => (h === null ? '—' : !isFinite(h) ? 'çok' : `%${Math.round(h * 100).toLocaleString('tr-TR')}`);

function ozetCiz() {
  const { r, hedef, ad } = son;
  const oz = $('ozet');
  const sonHafta = r.modeller.find(m => m.id === 'son');
  const kutular = `<div class="kutular">
      <div><b>${kisaSayi(r.sonDeger)}</b><span>son ölçüm (${kisaTarih(r.sonGun)})</span></div>
      <div><b>${r.ulasti ? '0' : kisaSayi(hedef - r.sonDeger)}</b><span>hedefe kalan</span></div>
      <div><b>${sonHafta.gunlukArtis == null ? '—' : `${sonHafta.gunlukArtis >= 0 ? '+' : '−'}${kisaSayi(Math.round(Math.abs(sonHafta.gunlukArtis)))}`}</b><span>son haftada günde</span></div>
    </div>`;
  if (r.ulasti) {
    oz.className = 'kart ozet iyi';
    oz.innerHTML = `<h2>${kisaSayi(hedef)} ${ad}</h2><div class="dev">Çoktan vardın 🎉</div>${kutular}<p class="not">Son ölçüm hedefin üstünde. Yeni hedef için "Sonraki yuvarlak sayı"ya bas.</p>`;
    return;
  }
  const en = r.modeller.find(m => m.id === (r.enIyi ?? 'dogru'));
  const gecerli = r.modeller.filter(m => !m.yok && !m.gecmisti && m.varis !== null && isFinite(m.varis));
  const v = en ? varisYazi(en, r) : { tarih: '—', kalan: '' };
  const enErken = gecerli.length ? gecerli.reduce((a, b) => (b.varis < a.varis ? b : a)) : null;
  const enGec = gecerli.length ? gecerli.reduce((a, b) => (b.varis > a.varis ? b : a)) : null;
  oz.className = 'kart ozet' + (en && (en.varis === null || en.gecmisti) ? ' kotu' : '');
  oz.innerHTML = `<h2>${kisaSayi(hedef)} ${ad} ne zaman?</h2>
    <div class="dev">${v.tarih} <small>${v.kalan}</small></div>
    <p class="kim">${r.enIyi ? `En iyi bilen: <b style="color:${RENK[en.id]}">${en.ad}</b>. Sınavda saklanan günlerdeki artışın ${hataYazi(en.hata)}'${hataEki(en.hata)} kadar kaçırdı.` : `Sınav için en az 4 ölçüm lazım; şimdilik <b style="color:${RENK[en.id]}">${en.ad.toLocaleLowerCase('tr-TR')}</b> varsayımını gösteriyorum.`}</p>
    ${kutular}
    ${enErken && enGec && enErken !== enGec ? `<p class="not">Varsayımlar arasında en erken <b>${kisaTarih(Math.ceil(enErken.varis), yilOf(enErken.varis) !== yilOf(r.sonGun))}</b> (${enErken.kisa}), en geç <b>${kisaTarih(Math.ceil(enGec.varis), yilOf(enGec.varis) !== yilOf(r.sonGun))}</b> (${enGec.kisa}) çıkıyor.</p>` : ''}`;
}
// "%21'i", "%40'ı" gibi ek
function hataEki(h) {
  if (h === null || !isFinite(h)) return 'ı';
  let n = Math.round(h * 100);
  if (n === 0) return 'ı';
  if (n % 10) return { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' }[n % 10];
  if (n % 100) return { 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' }[n % 100];
  return n % 1000 ? 'ü' : 'i';
}

function tabloCiz() {
  const { r } = son;
  $('tahminler').innerHTML = `<thead><tr><th>Varsayım</th><th>Varış</th><th>%10–%90</th><th>Sınavda kaçırdığı</th></tr></thead><tbody>`
    + r.modeller.map(m => {
      const v = varisYazi(m, r);
      return `<tr data-m="${m.id}" class="${secilen === m.id ? 'secili' : ''}" tabindex="0">
        <td><i class="nokta" style="background:${RENK[m.id]}"></i>${m.ad}${m.id === r.enIyi ? '<span class="rozet iyi">en iyi bilen</span>' : ''}${m.gecmisti ? '<span class="rozet kotu">geçmişe uymuyor</span>' : ''}</td>
        <td><b>${v.tarih}</b><small>${v.kalan}</small></td>
        <td>${aralikYazi(m, r)}</td>
        <td>${hataYazi(m.hata)}</td></tr>`;
    }).join('') + '</tbody>';
  $('tahminler').querySelectorAll('tbody tr').forEach(tr => {
    const sec = () => { secilen = secilen === tr.dataset.m ? null : tr.dataset.m; tabloCiz(); grafikCiz(); };
    tr.onclick = sec;
    tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(); } };
  });
}

function grafikCiz() {
  if (!son) return;
  const { r, noktalar, hedef } = son;
  const kap = $('grafik');
  const W = Math.max(300, Math.round(kap.clientWidth || 600));
  const H = W < 520 ? 250 : 300;
  const sol = 58, sag = 12, ust = 14, alt = 26;
  const t0 = noktalar[0].gun, sonGun = r.sonGun, aralik = sonGun - t0;
  const varislar = r.modeller.filter(m => !m.yok && !m.gecmisti && m.varis !== null && isFinite(m.varis)).map(m => m.varis);
  const ileri = Math.max(14, aralik * 0.3, Math.min(aralik * 0.8, (varislar.length ? Math.max(...varislar) : sonGun) - sonGun + 7));
  const tMax = sonGun + ileri;
  const yMax = Math.max(hedef, ...noktalar.map(p => p.y)) * 1.12;
  const X = t => sol + (t - t0) / (tMax - t0) * (W - sol - sag);
  const Y = y => ust + (1 - y / yMax) * (H - ust - alt);
  const egriler = r.modeller.filter(m => !m.yok).map(m => {
    const pts = [];
    for (let k = 0; k <= 160; k++) {
      const t = t0 + (tMax - t0) * k / 160;
      const y = m.egri(t);
      if (!isFinite(y)) continue;
      pts.push(`${X(t).toFixed(1)},${Y(Math.max(-yMax, Math.min(yMax * 2, y))).toFixed(1)}`);
    }
    // "Son hafta" doğrusu sadece son haftadan ileriye anlamlı
    const pts2 = m.id === 'son' ? pts.filter(p => +p.split(',')[0] >= X(sonGun - 7)) : pts;
    const kalin = secilen === m.id ? 3.5 : secilen ? 1.2 : 2;
    const saydam = secilen && secilen !== m.id ? 0.35 : 1;
    return `<polyline points="${pts2.join(' ')}" fill="none" stroke="${RENK[m.id]}" stroke-width="${kalin}" opacity="${saydam}" stroke-linejoin="round" ${m.id === 'son' ? 'stroke-dasharray="6 4"' : ''}/>`;
  }).join('');
  const varisNoktalari = r.modeller.filter(m => !m.yok && !m.gecmisti && m.varis !== null && isFinite(m.varis) && m.varis <= tMax && !r.ulasti)
    .map(m => `<circle cx="${X(m.varis).toFixed(1)}" cy="${Y(hedef).toFixed(1)}" r="${secilen === m.id ? 6 : 4.5}" fill="${RENK[m.id]}" stroke="#0d0709" stroke-width="1.5"/>`).join('');
  const sinavBas = r.sinav.dogru ? noktalar[r.sinav.dogru.egit].gun : null;
  const yCizgileri = [0.25, 0.5, 0.75, 1].map(f => {
    const v = yMax / 1.12 * f;
    return `<line x1="${sol}" x2="${W - sag}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#2a1418"/><text x="${sol - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${kisaSayi(Math.round(v))}</text>`;
  }).join('');
  kap.innerHTML = `<svg class="grafik" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ölçümler ve dört varsayımın eğrileri">
    <defs><clipPath id="kirp"><rect x="${sol}" y="${ust}" width="${W - sol - sag}" height="${H - ust - alt}"/></clipPath></defs>
    <g class="eksen">${yCizgileri}</g>
    ${sinavBas !== null ? `<rect x="${X(sinavBas).toFixed(1)}" y="${ust}" width="${(X(sonGun) - X(sinavBas)).toFixed(1)}" height="${H - ust - alt}" fill="rgba(255,207,58,0.07)"/><text x="${((X(sinavBas) + X(sonGun)) / 2).toFixed(1)}" y="${ust + 12}" text-anchor="middle" class="etiket">sınav</text>` : ''}
    <line x1="${X(sonGun).toFixed(1)}" x2="${X(sonGun).toFixed(1)}" y1="${ust}" y2="${H - alt}" stroke="#6a4a40" stroke-dasharray="2 3"/>
    <line x1="${sol}" x2="${W - sag}" y1="${Y(hedef).toFixed(1)}" y2="${Y(hedef).toFixed(1)}" stroke="#ffcf3a" stroke-dasharray="7 5"/>
    <text x="${sol + 6}" y="${(Y(hedef) - 6).toFixed(1)}" class="hedef-yazi">hedef ${kisaSayi(hedef)}</text>
    <g clip-path="url(#kirp)">${egriler}
      ${noktalar.map(p => `<circle cx="${X(p.gun).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="2.4" fill="#fff1d2"/>`).join('')}
      ${varisNoktalari}</g>
    <g class="eksen">
      <text x="${sol}" y="${H - 8}">${kisaTarih(t0, true)}</text>
      ${X(sonGun) - sol > 120 && W - sag - X(sonGun) > 70 ? `<text x="${X(sonGun).toFixed(1)}" y="${H - 8}" text-anchor="middle">son ölçüm</text>` : ''}
      <text x="${W - sag}" y="${H - 8}" text-anchor="end">${kisaTarih(tMax, yilOf(tMax) !== yilOf(t0))}</text>
    </g>
  </svg>
  <div class="lejant">${r.modeller.filter(m => !m.yok).map(m => `<span><i style="background:${RENK[m.id]}"></i>${m.kisa}</span>`).join('')}<span><i class="nokta-lejant"></i>ölçüm</span></div>`;
}

let boyut = 0;
addEventListener('resize', () => { clearTimeout(boyut); boyut = setTimeout(grafikCiz, 120); });

if (!new URLSearchParams(location.search).has('ornek')) yukle();
formuDoldur();
hesap();
