# Haftalık Rapor – Hafta 1

Öğrenci: ______   No: ______   Proje: EserAnlat   Tarih: 19.11.2026

## 1. Bu hafta hedefim neydi?

“Hangi uygulamayı yapayım?” yerine, tarihi eser karşısında kim / ne zaman / neden sorusunu cevaplayamayan ziyaretçinin problemini netleştirmek.

## 2. Ne tamamladım?

- Problem cümlesi, hedef kullanıcı ve çözüm yazıldı (`README.md`).
- 3 persona, AI varsayım düzeltmeleri ve fikir değişiklik tablosu bu raporda.
- Git deposu açıldı, problem tanımı README’ye kondu, ilk commit atıldı.
- AI günlüğüne 3 satır eklendi (`docs/ai-gunlugu.md`).

## 3. Zorunlu kanıtlar

- [ ] Kağıt tasarımının fotoğrafı — şablon `docs/kagit-cizim.md`. Çizimi elle yapıp fotoğrafını bu klasöre `kagit-tasarim.jpg` olarak eklemeniz gerekir. Kılavuz AI’siz kağıt ister; bu madde sizin kanıtınızdır.
- [x] Problem cümlesi (en fazla 3 cümle) ve hedef kullanıcı
- [x] 3 persona + gerçek dışı varsayım düzeltmeleri
- [x] AI önerisi / benim değişikliğim / neden tablosu
- [ ] Kişisel kısıt — eğitmen henüz atamadı; plan paragrafı aşağıda, atanınca değiştirilecek
- [x] Git deposu ve ilk commit: https://github.com/hbozcal/mobil-uygulama-final
- [x] Taslak arayüz (3 ekran): `docs/taslak-arayuz.png`
- [x] AI günlüğü: 3 satır

## Problem cümlesi ve hedef kullanıcı

Müze, ören yeri ve sokaktaki anıtların çoğunda levha yok, okunmuyor ya da ziyaretçinin dilinde değil. Ziyaretçi eserin önünde birkaç saniye durur; kim yaptığını, hangi dönemde yapıldığını ve kısa hikâyesini o anda öğrenemez. EserAnlat, telefon kamerasıyla çekilen fotoğraftan bu üç bilgiyi kısa bir metin olarak üretir.

Hedef kullanıcı grubu: kampüs ve kent müzelerini gezen üniversite öğrencileri, ailesiyle ören yeri gezen yetişkinler ve küçük grup gezdiren rehberler.

## 3 persona

### 1. Deniz — 22, sanat tarihi 3. sınıf

Kampüsteki arkeoloji müzesine ders arası girer. Levhalar uzun ve akademik; hocanın istediği “eser kimliği + dönem + bir cümle bağlam” notunu telefondan hızlı almak ister. Uygulamayı, deftere geçireceği kısa ve kaynak belirtilmiş bir özet için kullanır.

### 2. Kemal — 47, iki çocuğuyla hafta sonu ören yeri gezen

Çocuklar levhayı okumadan geçer. Kemal her eserde bir dakika durup “bunu kim yaptı, ne zaman, ne işe yarıyordu?” diye sormak ister. Uygulamayı, çocuğa okuyacağı sade bir hikâye için kullanır. Sürekli interneti olmayabilir.

### 3. Selin — 29, küçük grup turist rehberi

Aynı rotayı haftada birkaç kez anlatır. Yeni bir parçada ezberindeki metin yetmez. Uygulamayı, grubu bekletmeden dönemi ve bir anekdotu doğrulamak için kullanır. Yanlış bilgi söylemek istemez; metnin “tahmin” olduğunu görmesi gerekir.

### AI’ın gerçek dışı varsayımları ve düzeltme

| AI varsayımı | Neden gerçek dışı | Düzeltme |
| --- | --- | --- |
| Her ziyaretçi müzede kesintisiz ve hızlı mobil veriye sahiptir. | Bodrum kat, ören yeri ve kalabalıkta ağ düşer. Kemal ve Selin bunu yaşar. | İlk sürümde fotoğraf çekilir ve kuyruğa alınır; ağ gelince metin tamamlanır. Ağ yokken “henüz tanınamadı, fotoğraf duruyor” denir, uydurma hikâye gösterilmez. |
| Kamera her eserde serbesttir ve flaş sorun değildir. | Birçok müze flaşı ve bazı salonlarda çekimi yasaklar. | Çekim öncesi “bu salonda fotoğraf serbest mi?” uyarısı. Flaş kapalı başlar. Yasak alanda yalnızca kullanıcının kendi notu tutulur, tanıma çalışmaz. |
| Model eseri her zaman doğru adlandırır; kullanıcı uzman değildir ve metni olduğu gibi kabul eder. | Benzer heykeller ve aşınmış kabartmalar karışır. Selin yanlış anlatırsa güven kaybeder. | Sonuç “olası eşleşme” olarak gösterilir. Emin değilse dönem aralığı verilir, uydurma sanatçı adı yazılmaz. Kullanıcı “bu değil” diyebilir. |

## Fikir tablosu

AI ile üretilen 20 fikir `docs/ai-gunlugu.md` içindeki 2. satırda özetlendi. Seçilen yön: kameradan eser tanıma. Aşağıdaki tablo, olduğu gibi alınan fikir ile sizin değişikliğinizdir.

| AI önerisi | Benim değişikliğim | Neden değiştirdim |
| --- | --- | --- |
| Eseri tanıyan sohbet botu: kullanıcı eser adını yazar, bot uzun ansiklopedi maddesi döner. | Kamera birincil giriş. Çıktı sabit üç parça: kim, ne zaman, en fazla 120 kelimelik hikâye. | Ziyaretçi eserin adını bilmiyor; problemi bu. Uzun madde müze levhasının yerini tutmaz, süre yetmez. |
| Sosyal ağ: çekilen her eser herkese açık bir akışta paylaşılır, beğeni ve yorum toplanır. | Paylaşım yok. Kayıt yalnızca kullanıcının kendi “gördüm” listesinde, cihazda durur. | İlk problem öğrenmek, topluluk kurmak değil. Müze fotoğrafı herkese açmak gizlilik ve telif riski doğurur. |
| Oyunlaştırma: rozet, seri, günlük görev ve liderlik tablosu. | Oyun katmanı yok. İsteğe bağlı tek eylem: “bunu kaydet”. | Deniz not, Kemal çocuk, Selin doğruluk ister. Puan, eserin önündeki 30 saniyelik işi uzatır. |
| Konum her zaman açıktır; uygulama yakındaki eser listesini GPS ile otomatik açar. | Konum isteğe bağlıdır. Tanıma fotoğraftan gider. Konum yalnızca kullanıcı “yakınımdakiler” derse sorulur. | Kapalı mekânda GPS sapar. İzin istemeden çekim akışı kısalır. |
| Metin her zaman kesin kimlik ve kesin yıl verir. | Düşük güvende “bilinmiyor / yaklaşık dönem” yazılır. Sanatçı adı uydurulmaz. | Yanlış kesin tarih, özellikle rehber için problemin kendisinden zararlıdır. |

## Kişisel kısıt

Eğitmen henüz kişisel kısıtı atamadı. Atanınca bu paragraf silinip kısıtın adı ve uygulamada nasıl kullanılacağı yazılacak.

Şimdilik çekirdek akış kameraya bağlıdır: izin, flaşsız çekim, fotoğrafın yerelde tutulması ve ağ yokken uydurma metin göstermeme. Kısıt örneğin “kamera”, “offline” veya “konum” gelirse bu akışa bağlanacak; gelmeden kısıt tamamlanmış sayılmaz.

## 4. AI’dan ne istedim, ne aldım, ben ne yaptım?

AI günlüğüne eklenen satır sayısı: 3. Ayrıntı `docs/ai-gunlugu.md`.

## 5. AI’ın yanlış ya da zayıf çıktısı ve düzeltmem

AI, seçilen fikri “eser adı yazılan sohbet + sosyal akış + kesin tarih” olarak kurdu. Ziyaretçi adı bilmediği için girişi kameraya çevirdim, paylaşımı çıkardım, emin olunmayan eserde kesin yıl ve sanatçı adı yasakladım.

## 6. Engel ve çözümüm

Kişisel kısıt ve kağıt fotoğrafı bende değil: kısıt eğitmenden, fotoğraf elle çizilip çekilecek. Uzak Git adresi de ilk push’tan sonra rapora eklenecek.

## 7. Gelecek hafta planım

1. En az 5 ekranlık akış: çek, sonuç (kim / dönem / hikâye), düşük güven uyarısı, kayıt listesi, yasak salon uyarısı.
2. UI → tanıma → yerel kayıt mimarisini ve Firebase / REST / Room karşılaştırmasını yazmak.
3. İki rakip müze uygulamasının mağaza sayfasını inceleyip tek cümlelik farkı yazmak.

## 8. Hocadan beklentim

Kişisel teknik kısıtın atanması. Kamera ve offline davranıştan hangisinin zorunlu sayılacağını netleştirmek.

## 9. Mağaza / pazarlama

Hafta 1’de mağaza adımı yok.
