import assert from 'node:assert/strict';
import {
  tarihOku, isoYaz, tarihYaz, sayiOku, kisaSayi, sonrakiDonum, metniOku, dogruUydur,
  uydur, tahminEt, sina, kalanYaz, ornekUret, noktalariYaz, rastgele,
} from './core.mjs';

let sayac = 0;
const kontrol = (ad, fn) => { try { fn(); sayac++; } catch (e) { console.error('✗ ' + ad); throw e; } };
const yakin = (a, b, tol, ad = '') => assert.ok(Math.abs(a - b) <= tol, `${ad} ${a} ≉ ${b} (±${tol})`);

// ---------- Tarihler ----------
kontrol('ISO tarih', () => assert.equal(isoYaz(tarihOku('2026-11-20')), '2026-11-20'));
kontrol('Türk tarih biçimi', () => assert.equal(tarihOku('20.11.2026'), tarihOku('2026-11-20')));
kontrol('Eğik çizgili', () => assert.equal(tarihOku('1/2/2027'), tarihOku('2027-02-01')));
kontrol('31 Şubat yok', () => { assert.equal(tarihOku('2026-02-31'), null); assert.equal(tarihOku('31.02.2026'), null); });
kontrol('Artık yıl', () => { assert.notEqual(tarihOku('29.02.2028'), null); assert.equal(tarihOku('29.02.2027'), null); });
kontrol('Saçma tarih', () => { assert.equal(tarihOku('dün'), null); assert.equal(tarihOku('2026-13-01'), null); });
kontrol('Gün farkı', () => assert.equal(tarihOku('2027-01-01') - tarihOku('2026-12-01'), 31));
kontrol('Türkçe tarih yazısı', () => assert.equal(tarihYaz(tarihOku('2026-11-20')), '20 Kasım 2026'));

// ---------- Sayılar ----------
kontrol('Noktalı binlik', () => assert.equal(sayiOku('873.400'), 873400));
kontrol('Virgüllü binlik', () => assert.equal(sayiOku('1,000,000'), 1000000));
kontrol('Boşluklu binlik', () => assert.equal(sayiOku('873 400'), 873400));
kontrol('Düz sayı', () => assert.equal(sayiOku('42'), 42));
kontrol('milyon eki', () => assert.equal(sayiOku('1,2 milyon'), 1200000));
kontrol('M eki', () => assert.equal(sayiOku('1.25M'), 1250000));
kontrol('bin eki', () => assert.equal(sayiOku('873,4 bin'), 873400));
kontrol('K eki', () => assert.equal(sayiOku('12K'), 12000));
kontrol('Belirsiz ondalık reddedilir', () => { assert.equal(sayiOku('12,5'), null); assert.equal(sayiOku('1.0000'), null); });
kontrol('Saçma sayı', () => { assert.equal(sayiOku('abc'), null); assert.equal(sayiOku(''), null); assert.equal(sayiOku('milyon'), null); assert.equal(sayiOku('-5'), null); });
kontrol('Kısa sayı', () => {
  assert.equal(kisaSayi(1000000), '1 milyon');
  assert.equal(kisaSayi(1250000), '1,25 milyon');
  assert.equal(kisaSayi(873400), '873,4 bin');
  assert.equal(kisaSayi(9500), '9.500');
});
kontrol('Sonraki dönüm noktası', () => {
  assert.equal(sonrakiDonum(873400), 1000000);
  assert.equal(sonrakiDonum(1000000), 2000000);
  assert.equal(sonrakiDonum(1999999), 2000000);
  assert.equal(sonrakiDonum(2000000), 5000000);
  assert.equal(sonrakiDonum(7), 10);
  assert.equal(sonrakiDonum(0), 1);
});

// ---------- Metin okuma ----------
kontrol('Karışık ayraçlar ve başlık', () => {
  const { noktalar, hatalar } = metniOku('tarih;takipçi\n2026-11-02;812.400\n01.11.2026\t800.000\n2026-11-03, 820 bin\n\n# not\n');
  assert.deepEqual(noktalar.map(p => p.y), [800000, 812400, 820000]);
  assert.deepEqual(hatalar, []);
});
kontrol('Hatalı satır numarası', () => {
  const { noktalar, hatalar } = metniOku('2026-11-01 5\nbozuk satır\n2026-11-31 9\n2026-11-02 7');
  assert.equal(noktalar.length, 2);
  assert.deepEqual(hatalar, [2, 3]);
});
kontrol('Aynı gün iki kez: sonuncusu', () => {
  const { noktalar } = metniOku('2026-11-01 5\n2026-11-01 9');
  assert.deepEqual(noktalar.map(p => p.y), [9]);
});
kontrol('Yaz-oku gidiş dönüş', () => {
  const p = ornekUret();
  assert.deepEqual(metniOku(noktalariYaz(p)).noktalar, p);
});

// ---------- Uydurma: tam veride tam sonuç ----------
const gunler = n => Array.from({ length: n }, (_, i) => i);
kontrol('Doğru uydurma', () => { const { a, b } = dogruUydur([0, 1, 2, 3], [1, 3, 5, 7]); yakin(a, 1, 1e-12); yakin(b, 2, 1e-12); });
kontrol('Düz çizgi: 100 + 50t, 1100e 20. günde', () => {
  const ts = gunler(10);
  yakin(uydur('dogru', ts, ts.map(t => 100 + 50 * t)).ulas(1100), 20, 1e-9);
});
kontrol('Katlanarak: günde %5, 1000 -> 2000', () => {
  const ts = gunler(15);
  const m = uydur('ustel', ts, ts.map(t => 1000 * 1.05 ** t));
  yakin(m.gunlukYuzde, 0.05, 1e-12);
  yakin(m.ulas(2000), Math.log(2) / Math.log(1.05), 1e-9);
});
kontrol('Doyarak: K, r, m geri bulunur', () => {
  const ts = gunler(61);
  const m = uydur('lojistik', ts, ts.map(t => 1e6 / (1 + Math.exp(-0.1 * (t - 30)))));
  yakin(m.K / 1e6, 1, 1e-4, 'K');
  yakin(m.r, 0.1, 1e-4, 'r');
  yakin(m.m, 30, 1e-3, 'm');
  yakin(m.ulas(5e5), 30, 1e-3, 'yarı yol');
  assert.equal(m.ulas(1.2e6), null, 'tavanın üstüne hiç varmaz');
});
kontrol('Son hafta: sadece son 7 günün hızı', () => {
  const ts = gunler(30);
  const ys = ts.map(t => (t < 22 ? 1000 * t : 22000 + 100 * (t - 22)));   // son 8 günde yavaşlamış
  const m = uydur('son', ts, ys);
  yakin(m.b, 100, 1e-9);
  yakin(m.f(29), ys[29], 1e-9);
  yakin(m.ulas(23000), 32, 1e-9);
});
kontrol('Azalan sayıda hiçbiri varmaz', () => {
  const ts = gunler(10), ys = ts.map(t => 5000 - 10 * t);
  for (const id of ['son', 'dogru', 'ustel']) assert.equal(uydur(id, ts, ys).ulas(6000), null, id);
});
kontrol('Sıfır ya da eksi değerle üstel ve lojistik yok', () => {
  const ts = gunler(6), ys = [0, 1, 2, 3, 4, 5];
  assert.equal(uydur('ustel', ts, ys), null);
  assert.equal(uydur('lojistik', ts, ys), null);
  assert.ok(uydur('dogru', ts, ys));
});
kontrol('Lojistik en az 4 ölçüm ister', () => assert.equal(uydur('lojistik', [0, 1, 2], [1, 2, 4]), null));

// ---------- Ana hesap ----------
const seri = (fn, n, bas = tarihOku('2026-09-01')) => gunler(n).map(t => ({ gun: bas + t, y: Math.round(fn(t)) }));
kontrol('Tek ölçüm yetmez', () => assert.equal(tahminEt(seri(() => 5, 1), 10).yeterli, false));
kontrol('Düz veride düz çizgi kazanır ve tam tutar', () => {
  const p = seri(t => 10000 + 500 * t, 40);
  const r = tahminEt(p, 50000);
  const d = r.modeller.find(m => m.id === 'dogru');
  yakin(d.varis - p[0].gun, 80, 0.01);
  assert.ok(d.hata < 1e-3);
  assert.ok(['dogru', 'son'].includes(r.enIyi));
});
kontrol('Katlanan veride üstel kazanır', () => {
  const r = tahminEt(seri(t => 1000 * 1.04 ** t, 40), 1e5);
  assert.equal(r.enIyi, 'ustel');
});
kontrol('Doyan veride lojistik kazanır', () => {
  const r = tahminEt(seri(t => 1e6 / (1 + Math.exp(-0.12 * (t - 30))), 60), 9.9e5);
  assert.equal(r.enIyi, 'lojistik');
});
kontrol('Hedef zaten aşılmış', () => {
  const p = seri(t => 100 + t, 10);
  const r = tahminEt(p, 50);
  assert.equal(r.ulasti, true);
  for (const m of r.modeller) assert.equal(m.varis, p[9].gun);
});
kontrol('Tavanın üstündeki hedef: doyarak hiç varmaz', () => {
  const r = tahminEt(seri(t => 1e6 / (1 + Math.exp(-0.12 * (t - 30))), 60), 2e6);
  assert.equal(r.modeller.find(m => m.id === 'lojistik').varis, null);
});
kontrol('10 yıldan uzak: sonsuz', () => {
  const r = tahminEt(seri(t => 1000 + t, 20), 1e7);
  assert.equal(r.modeller.find(m => m.id === 'dogru').varis, Infinity);
  assert.equal(kalanYaz(Infinity, 0), '10 yıldan uzun');
});
kontrol('Aynı tohum aynı aralık', () => {
  const p = ornekUret();
  const a = tahminEt(p, 1e6, { tohum: 5 }), b = tahminEt(p, 1e6, { tohum: 5 });
  assert.deepEqual(a.modeller.map(m => m.aralik), b.modeller.map(m => m.aralik));
});
kontrol('Gürültülü düz veride aralık tahmini kapsar ve gerçeğe yakın', () => {
  const r0 = rastgele(11);
  for (let k = 0; k < 100; k++) {
    const egim = 200 + r0() * 800;
    const p = seri(t => 50000 + egim * t + (r0() - 0.5) * egim * 4, 30 + Math.floor(r0() * 30));
    const hedef = 50000 + egim * 120;
    const d = tahminEt(p, hedef, { tekrar: 60, tohum: k + 1 }).modeller.find(m => m.id === 'dogru');
    yakin(d.varis - p[0].gun, 120, 120 * 0.05, `seri ${k}`);
    assert.ok(d.aralik.alt <= d.varis + 1 && d.varis - 1 <= d.aralik.ust, `seri ${k} aralık`);
  }
});
kontrol('Sınav: son %25 saklanır', () => {
  const s = sina(seri(t => 10 + t, 20));
  assert.equal(s.dogru.egit, 15); assert.equal(s.dogru.sakla, 5);
  yakin(s.dogru.hata, 0, 1e-9);
});

// ---------- Örnek ----------
kontrol('Örnek: sıralı, hedefin altında, son hafta her gün', () => {
  const p = ornekUret();
  for (let i = 1; i < p.length; i++) assert.ok(p[i].gun > p[i - 1].gun);
  assert.ok(p.at(-1).y < 1e6 && p.at(-1).y > 9e5);
  assert.equal(p.at(-1).gun - p.at(-7).gun, 6);
  assert.equal(sonrakiDonum(p.at(-1).y), 1e6);
});
kontrol('Örnek: üstel eğri hedefi çoktan geçmiş sanıyor', () => {
  const r = tahminEt(ornekUret(), 1e6);
  const u = r.modeller.find(m => m.id === 'ustel');
  assert.equal(u.gecmisti, true);
  assert.ok(!r.modeller.find(m => m.id === 'dogru').gecmisti);
  assert.notEqual(r.enIyi, 'ustel');
});

kontrol('Örnek: gerçek eğri 4 Aralık diyor, aralıklar bunu kaçırıyor (bilinen sınır)', () => {
  // Örneği üreten eğri: 30.000 + 1.050.000 / (1 + e^(-0,055(d - 58))), d = 22 Ağustos'tan beri gün
  const bas = tarihOku('2026-08-22');
  let gercek = 0;
  while (30000 + 1050000 / (1 + Math.exp(-0.055 * (gercek - 58))) < 1e6) gercek++;
  assert.equal(tarihYaz(bas + gercek), '4 Aralık 2026');
  const r = tahminEt(ornekUret(), 1e6);
  for (const id of ['dogru', 'lojistik']) {
    const m = r.modeller.find(x => x.id === id);
    assert.ok(m.aralik.ust < bas + gercek, id + ' aralığı gerçeği kapsamamalı (aralık iyimser)');
    assert.ok(bas + gercek - m.varis < 7, id + ' yine de bir haftadan az şaşıyor');
  }
});

// ---------- Yazılar ----------
kontrol('Kalan süre yazısı', () => {
  assert.equal(kalanYaz(null, 0), 'hiç varmıyor');
  assert.equal(kalanYaz(0, 0), 'çoktan vardı');
  assert.equal(kalanYaz(9.2, 0), '10 gün sonra');
  assert.equal(kalanYaz(90, 0), 'yaklaşık 3 ay sonra');
  assert.equal(kalanYaz(1000, 0), 'yaklaşık 2,7 yıl sonra');
});

console.log(`${sayac} kontrol geçti.`);

// index.html tek dosya ve kaynaklarla güncel mi (çift tıklayınca çalışsın diye)
{
  const { uret } = await import('./yap.mjs');
  const { readFileSync } = await import('node:fs');
  const h = readFileSync(new URL('index.html', import.meta.url), 'utf8');
  if (h !== await uret()) throw new Error('index.html eski: node yap.mjs çalıştır');
  if (/<script[^>]+src=/.test(h) || /href="style\.css"/.test(h)) throw new Error('index.html ayrı dosya yüklüyor');
  console.log('index.html tek dosya ve güncel.');
}
