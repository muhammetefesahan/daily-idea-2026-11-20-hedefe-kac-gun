// Hedefe Kaç Gün: bir sayacın geçmişinden (takipçi, abone, indirme...) hedef sayıya ne zaman varacağını
// dört farklı büyüme varsayımıyla tahmin eder ve hangisinin geçmişi daha iyi bildiğini sınar.

// ---------- Tarihler ----------
const GUN = 86400000;
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// "2026-11-20", "20.11.2026", "20/11/2026" -> gün numarası (1970'ten beri). Geçersizse null.
export function tarihOku(yazi) {
  const s = String(yazi).trim();
  let y, a, g, m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [y, a, g] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/))) [g, a, y] = [+m[1], +m[2], +m[3]];
  else return null;
  if (a < 1 || a > 12 || g < 1) return null;
  const ms = Date.UTC(y, a - 1, g);
  const d = new Date(ms);
  if (d.getUTCFullYear() !== y || d.getUTCMonth() !== a - 1 || d.getUTCDate() !== g) return null;   // 31 Şubat gibi
  return Math.round(ms / GUN);
}
export function isoYaz(gun) { return new Date(Math.round(gun) * GUN).toISOString().slice(0, 10); }
export function tarihYaz(gun) {
  const d = new Date(Math.round(gun) * GUN);
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// ---------- Sayılar ----------
// "873.400", "873,400", "873 400", "1,2 milyon", "1.2M", "873,4 bin", "12K" -> sayı. Geçersizse null.
export function sayiOku(yazi) {
  let s = String(yazi).trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
  let carpan = 1;
  const ek = s.match(/^(.*?)\s*(milyar|milyon|bin|mn|m|b|k)$/);
  if (ek) { s = ek[1]; carpan = { milyar: 1e9, milyon: 1e6, mn: 1e6, m: 1e6, bin: 1e3, b: 1e3, k: 1e3 }[ek[2]]; }
  if (!s) return null;
  if (carpan > 1) {
    // Ekli sayıda nokta ya da virgül ondalık ayıracıdır: "1,25 milyon"
    if (!/^\d+([.,]\d+)?$/.test(s)) return null;
    return Math.round(parseFloat(s.replace(',', '.')) * carpan);
  }
  // Eksiz sayı tam sayıdır; nokta, virgül ve boşluk binlik ayıracıdır: "873.400", "1,000,000"
  if (!/^\d{1,3}([., ]\d{3})*$|^\d+$/.test(s)) return null;
  return parseInt(s.replace(/[., ]/g, ''), 10);
}

export function kisaSayi(n) {
  const yaz = (x, d) => x.toLocaleString('tr-TR', { maximumFractionDigits: d });
  const a = Math.abs(n);
  if (a >= 1e9) return `${yaz(n / 1e9, 2)} milyar`;
  if (a >= 1e6) return `${yaz(n / 1e6, 2)} milyon`;
  if (a >= 1e4) return `${yaz(n / 1e3, 1)} bin`;
  return yaz(n, 0);
}

// Son değerin üstündeki ilk "yuvarlak" hedef: 1, 2, 5 × 10^k
export function sonrakiDonum(y) {
  let k = 10 ** Math.floor(Math.log10(Math.max(1, y)));
  for (;;) {
    for (const c of [1, 2, 5]) if (c * k > y) return c * k;
    k *= 10;
  }
}

// ---------- Yapıştırılan metni okuma ----------
// Her satır: tarih ve sayı (boşluk, sekme, noktalı virgül ya da virgülle ayrılmış). Aynı gün iki kez varsa sonuncusu kalır.
export function metniOku(metin) {
  const satirlar = String(metin).split(/\r?\n/);
  const harita = new Map(), hatalar = [];
  satirlar.forEach((satir, i) => {
    const s = satir.trim();
    if (!s || s.startsWith('#')) return;
    const m = s.match(/^([0-9./-]+)[\s;,]+(.+)$/);
    const gun = m ? tarihOku(m[1]) : null;
    const deger = m ? sayiOku(m[2]) : null;
    if (gun === null || deger === null) { if (i > 0 || !/[a-zçğışöü]/i.test(s)) hatalar.push(i + 1); return; }   // ilk satır başlık olabilir
    harita.set(gun, deger);
  });
  const noktalar = [...harita].map(([gun, y]) => ({ gun, y })).sort((a, b) => a.gun - b.gun);
  return { noktalar, hatalar };
}

// ---------- En küçük kareler ----------
export function dogruUydur(xs, ys) {
  const n = xs.length;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const b = sxx > 0 ? sxy / sxx : 0;
  return { a: my - b * mx, b };
}

// ---------- Modeller ----------
// Her model: uydur(ts, ys) -> { f(t), ulas(hedef) -> t ya da null (hiç varmaz) }
// t, ilk ölçümden bu yana geçen gün sayısı.
export const MODELLER = [
  { id: 'son', ad: 'Son haftanın hızıyla', kisa: 'son hafta', enAz: 2,
    aciklama: 'Son 7 günde ne kadar arttıysa hep o hızla artar.' },
  { id: 'dogru', ad: 'Düz çizgi', kisa: 'düz', enAz: 2,
    aciklama: 'Bütün geçmişe en iyi oturan doğru. Her gün aynı sayıda yeni takipçi.' },
  { id: 'ustel', ad: 'Katlanarak', kisa: 'katlanarak', enAz: 2,
    aciklama: 'Her gün aynı yüzde kadar büyür. Büyüdükçe hızlanır.' },
  { id: 'lojistik', ad: 'Doyarak', kisa: 'doyarak', enAz: 4,
    aciklama: 'Önce hızlanır, sonra bir tavana yaklaşırken yavaşlar (lojistik eğri).' },
];

function dogrusalModel(ts, ys) {
  const { a, b } = dogruUydur(ts, ys);
  return { a, b, f: t => a + b * t, ulas: h => (b > 0 ? (h - a) / b : null) };
}

function sonHaftaModel(ts, ys) {
  const son = ts[ts.length - 1];
  const idx = ts.map((t, i) => i).filter(i => ts[i] >= son - 7);
  if (idx.length < 2) { idx.unshift(ts.length - 2); }
  const m = dogrusalModel(idx.map(i => ts[i]), idx.map(i => ys[i]));
  // Son ölçümden geçen doğru: "bugünden itibaren bu hızla"
  const a = ys[ys.length - 1] - m.b * son, b = m.b;
  return { a, b, f: t => a + b * t, ulas: h => (b > 0 ? (h - a) / b : null) };
}

function ustelModel(ts, ys) {
  if (ys.some(y => y <= 0)) return null;
  const { a, b } = dogruUydur(ts, ys.map(Math.log));
  return { a, b, gunlukYuzde: Math.expm1(b), f: t => Math.exp(a + b * t), ulas: h => (b > 0 ? (Math.log(h) - a) / b : null) };
}

// Lojistik: y = K / (1 + e^(-r(t - m))). K sabitken ln(K/y - 1) = -r·t + r·m doğrusaldır.
// K'yı log ölçekli bir ızgarada tarayıp her biri için doğruyu uydurur, hatayı asıl ölçekte ölçerim; sonra altın oranla inceltirim.
function lojistikDene(ts, ys, K) {
  const z = ys.map(y => Math.log(K / y - 1));
  const { a, b } = dogruUydur(ts, z);
  const r = -b;
  if (!(r > 0)) return null;
  const m = a / r;
  const f = t => K / (1 + Math.exp(-r * (t - m)));
  let sse = 0;
  for (let i = 0; i < ts.length; i++) sse += (ys[i] - f(ts[i])) ** 2;
  return { K, r, m, sse, f };
}
function lojistikModel(ts, ys) {
  if (ys.some(y => y <= 0)) return null;
  const enCok = Math.max(...ys);
  const alt = Math.log(enCok * 1.0005), ust = Math.log(enCok * 1000);
  let en = null, enI = -1;
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const s = lojistikDene(ts, ys, Math.exp(alt + (ust - alt) * i / N));
    if (s && (!en || s.sse < en.sse)) { en = s; enI = i; }
  }
  if (!en) return null;
  let lo = alt + (ust - alt) * Math.max(0, enI - 1) / N, hi = alt + (ust - alt) * Math.min(N, enI + 1) / N;
  const g = (Math.sqrt(5) - 1) / 2;
  const deg = x => lojistikDene(ts, ys, Math.exp(x))?.sse ?? Infinity;
  let c = hi - g * (hi - lo), d = lo + g * (hi - lo), fc = deg(c), fd = deg(d);
  for (let k = 0; k < 60; k++) {
    if (fc < fd) { hi = d; d = c; fd = fc; c = hi - g * (hi - lo); fc = deg(c); }
    else { lo = c; c = d; fc = fd; d = lo + g * (hi - lo); fd = deg(d); }
  }
  const ince = lojistikDene(ts, ys, Math.exp((lo + hi) / 2));
  if (ince && ince.sse < en.sse) en = ince;
  const { K, r, m, f } = en;
  return { K, r, m, tavanda: enI === N, f, ulas: h => (h < K ? m - Math.log(K / h - 1) / r : null) };
}

export function uydur(id, ts, ys) {
  if (ts.length < (MODELLER.find(m => m.id === id)?.enAz ?? 2)) return null;
  if (id === 'son') return sonHaftaModel(ts, ys);
  if (id === 'dogru') return dogrusalModel(ts, ys);
  if (id === 'ustel') return ustelModel(ts, ys);
  if (id === 'lojistik') return lojistikModel(ts, ys);
  throw new Error('Bilinmeyen model: ' + id);
}

// ---------- Rastgele ----------
export function rastgele(tohum) {
  let s = tohum >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; };
}

// ---------- Geçmişi bilme sınavı ----------
// Son %25'lik kısmı (en az 2 ölçüm) saklayıp kalanla uydururum; saklanan günleri ne kadar tutturduğuna bakarım.
// Hata: ortalama mutlak yüzde hata, ama artışa göre: |tahmin - gerçek| / (gerçek - sınavın başındaki değer).
// Böylece 1 milyonda 5 binlik kaçırma "%0,5" diye küçük görünmez; o dönemdeki artışın yüzde kaçı kaçırıldı, ona bakılır.
export function sina(noktalar) {
  const n = noktalar.length;
  const sakla = Math.max(2, Math.floor(n / 4));
  const egit = n - sakla;
  if (egit < 2) return {};
  const t0 = noktalar[0].gun;
  const ts = noktalar.slice(0, egit).map(p => p.gun - t0), ys = noktalar.slice(0, egit).map(p => p.y);
  const taban = ys[ys.length - 1];
  const sonuc = {};
  for (const m of MODELLER) {
    const mod = uydur(m.id, ts, ys);
    if (!mod) continue;
    let topHata = 0, topArtis = 0;
    for (let i = egit; i < n; i++) {
      const t = noktalar[i].gun - t0;
      topHata += Math.abs(mod.f(t) - noktalar[i].y);
      topArtis += Math.abs(noktalar[i].y - taban);
    }
    sonuc[m.id] = { hata: topArtis > 0 ? topHata / topArtis : topHata > 0 ? Infinity : 0, egit, sakla };
  }
  return sonuc;
}

// ---------- Ana hesap ----------
// Her model için: hedefe varış günü, bootstrap ile %10–%90 aralığı, sınav hatası.
export function tahminEt(noktalar, hedef, { tekrar = 200, tohum = 1 } = {}) {
  const n = noktalar.length;
  if (n < 2) return { yeterli: false, modeller: [] };
  const t0 = noktalar[0].gun, son = noktalar[n - 1];
  const ts = noktalar.map(p => p.gun - t0), ys = noktalar.map(p => p.y);
  const sinav = sina(noktalar);
  const r = rastgele(tohum);
  const UFUK = 3650;   // 10 yıldan sonrasını "çok uzak" sayarım

  const modeller = MODELLER.map(m => {
    const mod = uydur(m.id, ts, ys);
    if (!mod) return { ...m, yok: true };
    let varis = mod.ulas(hedef);
    if (varis !== null && !(isFinite(varis))) varis = null;
    if (varis !== null && varis - (son.gun - t0) > UFUK) varis = Infinity;

    // Kalıntı bootstrap'ı: modelin artıklarını karıştırıp yeni geçmişler üretir, her birine yeniden uydururum.
    // Üstelde artıklar log ölçekte alınır. "Son hafta" modeli için aralık hesaplamam (iki üç noktaya dayanıyor).
    const dagilim = [];
    let hic = 0;
    if (m.id !== 'son' && son.y < hedef) {
      const log = m.id === 'ustel';
      const tahmin = ts.map(t => mod.f(t));
      const artik = ys.map((y, i) => (log ? Math.log(y) - Math.log(tahmin[i]) : y - tahmin[i]));
      for (let k = 0; k < tekrar; k++) {
        const yy = tahmin.map(p => {
          const e = artik[Math.floor(r() * n)];
          return log ? p * Math.exp(e) : p + e;
        });
        if (yy.some(y => y <= 0) && m.id !== 'dogru') { hic++; continue; }
        const mk = uydur(m.id, ts, yy);
        const v = mk ? mk.ulas(hedef) : null;
        if (v === null || !isFinite(v) || v - (son.gun - t0) > UFUK) hic++;
        else dagilim.push(v);
      }
      dagilim.sort((a, b) => a - b);
    }
    const yuzdelik = p => {
      // "hiç varmaz" sonuçları en sona (sonsuz) koyup yüzdeliği bütün tekrarlar üzerinden alırım
      const toplam = dagilim.length + hic;
      const i = Math.min(toplam - 1, Math.floor(p * toplam));
      return i < dagilim.length ? dagilim[i] + t0 : Infinity;
    };
    const aralik = dagilim.length + hic > 0 ? { alt: yuzdelik(0.1), ust: yuzdelik(0.9), hicOrani: hic / (dagilim.length + hic) } : null;

    // Eğri hedefi bugünden önce geçmiş ama gerçek sayı hâlâ altında: bu model geçmişe uymuyor demektir
    const gecmisti = son.y < hedef && varis !== null && isFinite(varis) && varis + t0 < son.gun;
    return {
      ...m, mod, gecmisti,
      varis: son.y >= hedef ? son.gun : varis === null ? null : varis === Infinity ? Infinity : varis + t0,
      aralik,
      hata: sinav[m.id]?.hata ?? null,
      egri: t => mod.f(t - t0),
      tavan: m.id === 'lojistik' ? mod.K : null,
      gunlukYuzde: m.id === 'ustel' ? mod.gunlukYuzde : null,
      gunlukArtis: m.id === 'son' || m.id === 'dogru' ? mod.b : null,
    };
  });

  const sinanan = modeller.filter(m => !m.yok && m.hata !== null && isFinite(m.hata));
  const enIyi = sinanan.length ? sinanan.reduce((a, b) => (b.hata < a.hata ? b : a)).id : null;
  return { yeterli: true, modeller, enIyi, sonGun: son.gun, sonDeger: son.y, ulasti: son.y >= hedef, sinav };
}

// "kaç gün sonra" yazısı
export function kalanYaz(gun, bugun) {
  if (gun === null) return 'hiç varmıyor';
  if (gun === Infinity) return '10 yıldan uzun';
  const d = Math.ceil(gun - bugun - 1e-9);
  if (d <= 0) return 'çoktan vardı';
  if (d < 60) return `${d} gün sonra`;
  if (d < 730) return `yaklaşık ${Math.round(d / 30.44)} ay sonra`;
  return `yaklaşık ${(Math.round(d / 365.25 * 10) / 10).toLocaleString('tr-TR')} yıl sonra`;
}

// ---------- Uydurma örnek ----------
// Bir mahalle kahvecisinin hesabı: yaz sonunda bir video tuttu, büyüme hızlandı, şimdi yavaşlıyor.
export function ornekUret() {
  const r = rastgele(2026);
  const bas = tarihOku('2026-08-22');
  const noktalar = [];
  for (let d = 0; d <= 90; d++) {
    if (d > 0 && d < 84 && r() < 0.35) continue;   // her gün bakılmamış; son hafta her gün bakılmış
    const temel = 30000 + 1050000 / (1 + Math.exp(-0.055 * (d - 58)));
    const gurultu = 1 + (r() - 0.5) * 0.008;
    noktalar.push({ gun: bas + d, y: Math.round(temel * gurultu) });
  }
  return noktalar;
}
export function noktalariYaz(noktalar) {
  return noktalar.map(p => `${isoYaz(p.gun)}  ${p.y.toLocaleString('tr-TR')}`).join('\n');
}
