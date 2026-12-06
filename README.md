# 🎯 Hedefe Kaç Gün

![Hedefe Kaç Gün bilgisayarda](ekran.png)

![Hedefe Kaç Gün telefonda](ekran-telefon.png)

Aklıma bu geldi: bir hesap 1 milyon takipçiye ne zaman ulaşır? Herkes son birkaç günün artışına bakıp kafadan bir tarih söylüyor. Ama aynı geçmişten çok farklı tarihler çıkabilir: büyüme hep aynı hızda mı sürecek, katlanarak mı artacak, yoksa bir tavana mı yaklaşıyor? Ben bu yüzden dört varsayımı yan yana koyan bir araç yaptım. Ayrıca hangisinin geçmişi daha iyi bildiğini de sınıyor.

## Ben nasıl kullanıyorum?

1. `index.html` dosyasına çift tıklıyorum; sayfa tarayıcıda açılıyor, sunucu gerekmiyor. (Adres çubuğundaki adresin sonuna `?ornek` eklersem uydurma örnek açılıyor.)
2. **Sayacın geçmişi** kutusuna her satıra bir tarih ve o günkü sayıyı yapıştırıyorum. `2026-11-01 812.400`, `01.11.2026;812400`, `2026-11-01, 812,4 bin` ve `1,2 milyon` gibi yazımların hepsini okuyor. Her gün ölçmem gerekmiyor; aradaki boş günler sorun değil.
3. **Hedef** boşsa son sayının üstündeki ilk yuvarlak sayıyı alıyor (1, 2, 5 × 10'un katları). İstersem kendim yazıyorum.
4. Üstte en iyi bilen varsayımın tarihi çıkıyor. **Kim ne diyor?** tablosunda dört varsayımın tarihini, %10–%90 aralığını ve sınavda ne kadar kaçırdığını görüyorum. Bir satıra tıklayınca o eğri grafikte öne çıkıyor.

## Ben içeride ne yaptım?

- **Tek dosya:** `index.html` her şeyin içine gömülü olduğu tek bir dosya, çift tıklayınca açılsın diye (tarayıcılar dosyadan açılan sayfada ayrı JavaScript modül dosyasını yüklemiyor). Sayfanın iskeleti `sayfa.html`'de, stiller `style.css`'te, kod `core.mjs` ve `app.mjs`'te; `node yap.mjs` bunları birleştirip `index.html`'i üretiyor. Kaynaklardan birini değiştirirsem `node yap.mjs`'i yeniden çalıştırıyorum.
- `core.mjs` bütün hesabı yapıyor, `app.mjs` sadece ekranı çiziyor.
- **Dört varsayım:**
  - **Son haftanın hızıyla:** son 7 günün eğimini bulup son ölçümden ileri uzatıyorum.
  - **Düz çizgi:** bütün geçmişe en küçük karelerle oturan doğru.
  - **Katlanarak:** sayının logaritmasına doğru oturtuyorum; bu "her gün aynı yüzde" demek.
  - **Doyarak (lojistik):** `K / (1 + e^(−r(t − m)))`. Tavan K sabitken `ln(K/y − 1)` zamana göre düz bir doğru oluyor. Ben K'yı log ölçekli 160 adımlık bir ızgarada tarıyorum, her biri için doğruyu oturtup hatayı asıl sayılar üzerinden ölçüyorum, sonra en iyi yerin çevresini altın oran aramasıyla inceltiyorum. Hedef K'nın üstündeyse bu varsayıma göre hedefe hiç varılmıyor.
- **Sınav:** son ölçümlerin dörtte birini (en az 2) saklıyorum, kalanla her varsayımı yeniden çiziyorum ve saklanan günleri ne kadar tutturduğuna bakıyorum. Hatayı o dönemdeki artışa bölüyorum. Böylece 1 milyonda 5 binlik bir kaçırma "%0,5" diye küçük görünmüyor; o dönemde gelen takipçinin ne kadarının kaçırıldığı görünüyor.
- **%10–%90 aralığı:** eğrinin geçmişten ne kadar saptığını alıp bu sapmaları rastgele karıştırıyorum ve 200 sahte geçmiş üretiyorum. Her birine eğriyi yeniden oturtuyorum. Varış tarihlerinin %80'i bu aralığa düşüyor. "Son hafta" iki üç noktaya dayandığı için onda aralık hesaplamıyorum.
- **Geçmişe uymuyor uyarısı:** bir eğri hedefi bugünden önce geçmiş görünüyor ama gerçek sayı hâlâ altındaysa o varsayımın tarihini göstermiyorum, kırmızı rozet koyuyorum.
- 10 yıldan uzak tarihleri "10+ yıl" diye yazıyorum. Azalan bir sayaç için de "sayı artmıyor" diyorum.

## Ben neyi sınadım?

Ben `node test.mjs` komutunu çalıştırdım. **46 kontrol** geçti.

- **Tam veride tam sonuç:**
  - 100 + 50t doğrusu 1100'e 20. günde varıyor.
  - Günde %5 büyüyen sayı ln 2 / ln 1,05 günde ikiye katlanıyor.
  - Lojistik eğrinin tavanı (1 milyon), hızı (0,1) ve orta günü (30) on binde bir içinde geri bulunuyor.
- **Doğru varsayım kazanıyor:** düz veride düz çizgi ya da son hafta, katlanan veride katlanarak, doyan veride doyarak en iyi bilen çıkıyor.
- **100 rastgele gürültülü düz seri:** her birinde düz çizginin tarihi gerçeğe %5'ten yakın ve kendi aralığının içinde.
- **Okuma:** üç tarih biçimi, 31 Şubat ve 29 Şubat 2027'nin reddi, binlik ayıraçlar ve "bin / milyon / K / M" ekleri. "12,5" gibi belirsiz bir yazıyı tahmin etmeye çalışmıyorum; reddediyorum. Hatalı satırların numarası, aynı gün iki kez yazılınca sonuncusunun kalması ve yazdığım metni geri okuyunca aynı noktaların çıkması da test ediliyor.

Örnekte bulduğum en önemli şey:

- Uydurma örneği ben bir eğriden ürettim, yani gerçek cevabı biliyorum: hesap **4 Aralık 2026**'da 1 milyona varıyor.
- Araç ise 29–30 Kasım diyor. Üç varsayım birbirine çok yakın ama hepsi 4–5 gün erken.
- Düz çizginin ve doyarak varsayımının %10–%90 aralıkları da 4 Aralık'ı kapsamıyor. Yani aralıklar iyimser. Bunun sebebi, gerçek sapmaların günden güne birbirine bağlı olması; benim karıştırma yöntemim onları bağımsız sayıyor.
- Ben bunu saklamadım, testlere "bilinen sınır" olarak ekledim. Sayfada da aralığın altına "gerçek aralık genelde daha geniştir" yazdım.
- Katlanarak varsayımı bu örnekte geçmişe hiç uymuyor: eğrisi 13 Kasım'da 1 milyonu geçmiş olmalıydı. Sınavda artışın %293'ü kadar kaçırdı ve "geçmişe uymuyor" rozeti aldı.

Denerken bulduklarım:

- **Sayı okuma:** satırı ilk boşlukta bölüyordum. `2026-11-01;812400` gibi boşluksuz bir satırda tarih ile sayı birbirine yapışıyordu. Şimdi tarih kısmını sadece rakam, nokta, eğik çizgi ve tireden oluşan ilk parça sayıyorum.
- **Az ölçüm:** iki ölçümde sınav yapılamıyor ve üstte sadece "—" görünüyordu. Şimdi düz çizginin tarihini gösterip "sınav için en az 4 ölçüm lazım" diyor.
- **Telefonda grafik:** geleceğe ayrılan pay çok dar kalınca varış noktaları üst üste biniyordu ve "son ölçüm" yazısı bitiş tarihine yapışıyordu. Geleceğe en az geçmişin %30'u kadar yer ayırdım; yer yoksa o yazıyı göstermiyorum.

Ben uygulamayı tarayıcıda da açtım. Hedefi değiştirmeyi, yanlış hedefin kırmızı olmasını, hedef zaten aşılınca "Çoktan vardın" çıkmasını, 2 milyon hedefte doyarak varsayımının "hiç" demesini ve isimdeki özel karakterlerin güvenle gösterilmesini denedim. Telefon boyutunda (375 piksel) sayfa yana taşmıyor.

Benim sınırlarım var:

- Dört varsayım da geçmişin gelecekte aynı biçimde süreceğini kabul ediyor. Bir video tutarsa ya da hesap kapanırsa hiçbiri bunu bilemez.
- %10–%90 aralığı gerçek belirsizlikten dar çıkıyor; yukarıda nedenini yazdım.
- Hafta sonu ya da gün içi dalgalanmayı ayrıca modellemiyorum.
- Örnek veri uydurma; gerçek bir hesaba ait değil.

## Ben bunları nereden öğrendim?

- En küçük kareler ve log dönüşümüyle üstel uydurma: istatistik ders kitaplarındaki doğrusal regresyon bölümü.
- Lojistik büyüme eğrisi: Pierre-François Verhulst'un 1838 tarihli nüfus modeli. Doğrusallaştırma yöntemi ders kitaplarındaki "logit dönüşümü".
- Altın oran araması: Jack Kiefer, "Sequential minimax search for a maximum", *Proceedings of the American Mathematical Society* 4(3), 1953.
- Artıkları karıştırarak aralık bulma (artık bootstrap): Bradley Efron ve Robert Tibshirani, *An Introduction to the Bootstrap*, 1993.
- Geleceği saklayıp sınama fikri: Rob J. Hyndman ve George Athanasopoulos, *Forecasting: Principles and Practice*, "zaman serisi çapraz doğrulama" bölümü.

## Ben bugünün kaynaklarına nasıl baktım?

Ben 20 Kasım 2026 saat 06.10 Türkiye vaktinde [Trends24 dünya listesine](https://trends24.in/) baktım. İlk sırada `#ゴンチャ100万人フォロワー記念` başlığı vardı. Bu, bir çay zincirinin Japonya hesabının 1 milyon takipçiye ulaşmasını kutlama etiketi. Benim fikrim buradan çıktı: bir hesap o sayıya ne zaman varır? Bu liste üçüncü taraf bir anlık görünümdür; bütün günün kesin en çok konuşulan konusu demem.

Ben aynı anda [GitHub Trending günlük listesine](https://github.com/trending?since=daily) de baktım. Gördüğüm 16 repo arasında ilk sıradaki repo "bugün 1.353 yıldız" almıştı. Liste dünkü listeyle neredeyse aynıydı; büyük ihtimalle sayfa henüz yenilenmemişti. Bu yüzden fikri oradan almadım. Bu liste bütün GitHub'ın kesin sıralaması değildir.

Ben [Reddit r/popular Top/Today listesine](https://www.reddit.com/r/popular/top/?t=day) de bakmak istedim ama ulaşamadım. 06.10 ve 06.12'de iki farklı adresten denedim. Reddit birinde boş liste, diğerinde erişim reddi döndürdü. Üç gündür böyle. Bu yüzden bugün Reddit'in ilk sırasını yazamıyorum.

Ben bu projeyi MIT lisansı ile paylaşıyorum.
