# Suhuf kişisel yayın sayfası

Örnek adres `kevserapp.com/@kollektif`. Tüm yayınevlerinden aynı merkezi kullanıcı sayfasına gidilir. Bu belge tasarım kararlarını kaydeder. Canlı bağlantı veya uygulama durumu bildirmez.

## Sayfa sahibinin denetimleri

- Kapak görseli, profil fotoğrafı ve sayfa arka planı ayrı ayrı değiştirilebilir. Arka planda renk, sabit görsel veya sessiz animasyon seçilebilir. Hareketi durdurma seçeneği ve azaltılmış hareket tercihinde sabit görsel önerilir.
- Tema, yazı karakteri, tek veya çift sütun ve sabitlenen gönderiler kullanıcıya aittir.
- Suhuf, Katkılar, Yanıtlar, Baskılara Girenler, Çeviriler, Etkinlikler, Kitaplığım ve Eserlerim sekmelerinin her biri gizlenebilir ve sıralanabilir. İlk görünür sekme açılış sayfasıdır. Örneğin Eserlerim birinci, Suhuf ikinci, Çeviriler gizli olabilir.
- Katkılar bölümünde Tümünü göster seçeneği bulunur. Ziyaretçi yalnız görünür katkıları görür. Üye içerikleri tek tek de gizleyebilir. Tümünü göster gizli içerikleri yeniden açmaz.
- Kitaplığım yalnızca üyenin geçerli bir mühürle edindiği kitapları gösterir. Üye bunları tek tek gizleyebilir. Bekleyen alımlar, mühürsüz kayıtlar ve mühür kodları yayımlanmaz.
- Bir sekmeyi ya da kaydı gizlemek, asıl kitap sayfasındaki içeriği silmez. Gizli içerikler Suhuf akışına, aramasına, paylaşım önizlemelerine veya doğrudan Suhuf bağlantılarına sızmamalı. Tam sayfa gizliliği tüm görünürlük ayarlarından üstündür.
- Bağımsız yazı, fotoğraf, görüntü, ses, makale, kitap ve gönderi alıntıları yayımlanabilir. Görünür sayfa ve gönderiler için dış paylaşım seçenekleri sunulur.

## Sosyal hesaplardan otomatik aktarım

Kevser adına ücretli sosyal ağ API aboneliği açılmamalı. Üye kendi IFTTT hesabında her kaynak için bir otomasyon kurar. Suhuf, o üyeye ve kaynağa özel, iptal edilebilir bir Webhook adresi verir. X, YouTube, Facebook ve Reddit için her kaynağın kendi sekmesi olur. Her bağlantı için üç seçenek onaylandı.

1. Yalnızca kendi sekmesinde göster.
2. Kendi sekmesinde ve Suhuf ana akışında göster.
3. Önce taslaklara getir, ben onaylayınca yayımla.

Bu davranışlar geliştirme hedefidir. Gizli sekme ve içerikler genel akıştan veya doğrudan bağlantıyla açığa çıkmamalıdır.

- İlk adımda yeni paylaşımların başlığı, izinli metni, özgün bağlantısı ve varsa kaynak kimliği alınır. Destekleniyorsa gömülü oynatıcı gösterilir. Büyük medya dosyaları otomatik kopyalanmaz. Geçmiş paylaşımlar ve kaynaktaki silme işlemleri için eşitleme varsayılmaz.
- Önerilen varsayılan, ilk aktarımı taslak olarak göstermektir. Otomatik yayımlama kaynak başına açıkça seçilir. Özellikle Facebook'ta gizliliği bilinmeyen paylaşımlar incelemede kalır.
- Üye ve kaynak, gelen metinden bağımsız olarak sunucuda belirlenir. Özel bağlantı kimlik doğrulaması kanıtı sayılmaz. Kaynaktan gelen kod çalıştırılmaz. Tekrarlanan kayıtlar ayıklanır. İstek boyutu ve sıklığı sınırlandırılır.
- İçe aktarılan gönderiler kitap katkısı, seçim hakkı veya profil puanı oluşturmaz. Bağlantıyı kapatma, eski aktarımları gizleme ve tekil öğeyi kaldırma seçenekleri sunulur.
- Üyenin IFTTT kredi kotası ile Kevser'in barındırma ve veri trafiği ayrı izlenir. Kota bittiğinde ücretli API'ye otomatik geçilmez.

Kaynaklar — [IFTTT planları](https://ifttt.com/plans), [Webhooks](https://ifttt.com/maker_webhooks/actions/make_web_request), [X](https://ifttt.com/twitter/triggers/new_tweet_by_you), [YouTube](https://ifttt.com/youtube), [Facebook](https://ifttt.com/facebook), [Reddit](https://ifttt.com/reddit/triggers/new_post_by_you_reddit).
