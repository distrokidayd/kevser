# Kevser son kararları

Önceki günlükle çelişen konularda bu kararlar geçerlidir. Rubailer-Taslak içindeki Yanit-v12.html, Etkinlik.html ve Suhuf.html görsel referanstır. Örnek içerikleri canlı kayıtlara taşıma.

## Okur Alanı

- Ana yorumda Yanıtlara git, mavi Yanıtla, bordo Oyla ve Yazar ve Ayrıntılar bulunur. Büyütülmüş yanıtta asıl yorum + ile açılır.
- Her üye ana yoruma yanıt verebilir. Her yanıt ayrı bir dizi başlatır. Devamında yalnız asıl yorum ve o dizinin ilk yanıt sahibi yazabilir. Diğerlerine bu kuralı açıkla. Yetkiyi sunucuda doğrula.
- Yanıt penceresi yazı, görüntü aktarımı ve ses destekler. Profil dili seçili gelir. Kitap bağlama yoktur. Tür ve bölüm kilitlidir. İlk düzeyde “Yanıt” ve “Yoruma yanıt”, devamda “Yanıta yanıt” ve “İlgili yanıt” gösterilir.
- Sil yalnız sahibine görünür ve onay ister. Ana yorum silinirse tüm dizi silinir, etkilenenlere bildirim gider. Tek yanıt silinirken diğer üyelerin yazıları korunur. Asıl yazar baskıya bir veya birkaç yanıtı ya da tüm diziyi önerebilir. İlgililere haber verilir.
- Oy penceresinde kitap, mühür, puan, tahmini etki ve tüm kitaplar için ortak günlük +100 ve −100 bakiyelerinin kullanımı görünür. Yalnız ana oylarda mühür ×4. Yanıtlar ×1. Yanıtın kendi ve dal puanı ayrıdır. Sıfır yanıt puanı “–” olur. Yanıt toplamı pozitif değilse ana kartın genel puanı “--” görünür. Seçim hesabı ham değeri kullanır. Ayrıntılar secim-usulu.md içinde.

## Sohbet ve Suhuf

Her kitabın sağ ortasında sabit sohbet balonu açılır. İlk sekme Kitap Grubu, ikincisi Etkinlik/Duyuru. Misafirler alıntılarda da maskeli isimler görür. Üyeler isme dokunarak takip, arkadaşlık ve profil işlemlerine erişir. Görsel ve bağlantılı etkinlik açma sınırı 400 profil puanı, yanıtlama için 0 yeterli. Eksik puanı göster. Profil puanına üyenin kendi katkı ve yanıtlarının doğrudan net puanını bir kez ekle. Suhuf kararları suhuf.md içinde.

## İlerleme

İlk adım ana ve genel puanı ayırır, yanıt oyunu tek ağırlığa indirir. Sırada yönetici eşikleri, sunucuda nitelikli aday sayımı ve seçim, ilerleme göstergeleri ve iç içe yanıtlar var. Canlı veritabanına geçiş yapılmadı.

## Nitelikli seçim

20261219_qualified_selection.sql, 20261219_unweighted_replies.sql sonrasında uygulanır. Sunucu nitelikli adayları sayar ve sadece asıl puanla sıralar. Yönetimde iki eşik ayrı kaydedilir. Eski şemada alanlar bilgilendirme amaçlı kilitli kalır. İzole qualifiedSelection.mjs testi 90 katkıdan 40 aday, 20 seçim, aynı puanda yeniye öncelik, askıdaki yanıt, eski onayın reddi, olumsuz katkıların denetimi ve 60 eşiğini sınar. Üretime uygulanmadı.

Sırada scripts/previewFresh.mjs ve yeni şema kurulum sırası, bir bütün olarak izole test, ardından yanıt dizileri var. Silme önizlemesinde niteliksiz kayıtların devreden sayıyı azaltmadığını koru.
