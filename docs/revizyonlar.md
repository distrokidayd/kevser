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

## Birleşik önizleme sınaması

Yeni kurulum ve eski Aralık deneme veritabanından yükseltme artık aynı sırada 25 dosyanın tamamını içeriyor. Oy geçmişi için kendi işlemini açan dosya, birleşik kurulum sırasında dış işlemi erken kapatmıyor. İki izole kurulumda da 20 eser, 22 baskı, mühürlü oy, ortak bakiye ve 280 asıl + 20 yanıt ile 300 genel puan doğrulandı. writtenSections sınaması da geçti.

Sıradaki iş ilk yanıtta mühür şartını üyelikle değiştirmek ve her ilk yanıtı ayrı bir dizinin kökü yapmak. join_book_discussion, reply-discussion ve start-discussion yollarını birlikte incele. Dizinin devamını ana yorum ve ilk yanıt sahibiyle sınırla. Mevcut author_answer ve author_nomination kayıtlarını koru. Yeni SQL dosyasını readerUpdates dizisine ekle ve iki kurulum testini tekrarla.

## Yanıt dizileri

20261219_reply_series.sql ile ilk yanıtı bir üye mühürsüz yazabilir. Devam iletilerini yalnızca ilk yanıt veya ana katkı sahibi yazabilir. Eski yazar karşılıkları korunur. İlk yanıtlar kendi puanına göre sıralanır. Devamlar ayrı aday olmaz, tarih sırasıyla gösterilir. Dizi kökü etkin değilse devam iletisi seçimde ve okuyucu görünümünde yer almaz. İzole yeni kurulum ve yükseltme sınamalarında mühürsüz üye, yabancı kullanıcı reddi, yinelenen istek, yanlış kök, baskı kilidi ve devam oyuyla 300 genel puan doğrulandı. 174 Node testi geçti.

Sırada yazarın tek yanıt, seçili devamlar veya tüm diziyi baskıya önermesi ve bildirimler, ardından silme onayı ve yanıt penceresinin yazı, görüntü, ses biçimleri var. Eski ReplyAuthor alanını mevcut verileri koruyarak birleştir. Gerçek gönderim deneme ortamında kapalıdır.

## Baskıya önerilen yanıtlar

20261219_reply_nominations.sql ile katkı sahibi bir yanıtı, seçtiği devamları veya tüm mevcut diziyi tek işlemle önerebilir. Eski yazar karşılıkları korunur. Yeni karşılıklar Yanıtla üzerinden yazılır. Yalnız değişen öneriler için diğer yazarlara gruplu bildirim kaydı oluşturulur. Yeni yanıt eklenmişse veya karar değişmişse eski form reddedilir. Öneriler yönetici önizlemesinde yer alır ve değişiklik eski baskı onayını geçersiz kılar. Bu işlem baskıya otomatik ekleme yapmaz.

İzole kuruluma ve yükseltmeye yetkisiz işlem, eski seçim, aynı kararı tekrar gönderme, geri alma, bildirim, seçim listesi ve baskı kilidi testleri eklendi. Gerçek üyelere bildirim gönderilmedi. Sırada sahibine özel silme onayı, dizinin korunması ve bağlı yanıt sahiplerine bildirim var. Yayımlanmış baskıları ve denetim kayıtlarını koru.

## İçeriği sahibi tarafından kaldırma

20261219_owner_removal.sql ve KEVSER_OWNER_REMOVAL seçeneği ile yalnızca sahibine Sil görünür. Hayır ile vazgeçilebilir. Evet onayı, sahiplik ve baskı kilidi sunucuda denetlenir. Ana katkı kaldırıldığında bağlı yanıtlar görünümden çıkar, kalan her yanıt sahibine tek bildirim kaydı ayrılır. Tek bir yanıt kaldırıldığında diğer iletiler korunur. Kök için sadece devam iletileri varsa anonim bir yer tutucu döner. Denetim amacıyla veritabanındaki içerikler fiziksel olarak silinmez. Kaldırılmış köke yeni yanıt yazılamaz.

175 Node testi, 28 dosyalı izole kurulum ve yükseltme geçti. Üretim ayarları değiştirilmedi ve gerçek bildirim gönderilmedi. Sırada yanıt penceresinde Yazı, Görüntü aktarımı ve Ses seçenekleri, kilitli tür ve bölüm, profil dili, yazı önizlemesi ve güvenli taslaklar var. Yanit-v12.html örneğini kullan. Sonra kitap sohbeti ve etkinliklere geç.

## Yanıt oluşturma penceresi

Yanit-v12 düzeninde iki sabit alan, profil dilinden başlangıç tercihi, 60 karakter başlık, 140 karakter açıklama ve 250 kelimelik sayfalar eklendi. Metinde uygulama kaynaklı karakter sınırı yok. 20261219_reply_fields.sql ilk yanıt ve devam alanlarını tek işlemde kaydeder. Tekrarlanan istekte değişmiş alanları reddeder. 176 Node testi, 29 dosyalı izole yeni kurulum ve yükseltme, yazı bölümleri testi geçti.

Görüntü ve ses sekmeleri yerel dosya, tarayıcıda kayıt, oynatma ve indirme için hazırlandı. Gerçek cihazda kamera ve mikrofon denenmedi. Medya yükleme ve gönderim kapalı. Form taslağı yalnız bileşenin belleğinde kalır. Sırada kayıt sırasında kapanma ve sekme değişimi güvenliği, kullanıcı ve yanıt bazında taslak yedeği ve izole medya teslimi var. Ardından kitap sohbeti ve etkinlikler.

## Yanıt taslağı ve kayıt güvenliği

Üye, katkı ve ilk yanıt kimliğine göre ayrılan yazılı taslaklar yalnızca açık sekmede, üye kaydetmeyi seçtiğinde saklanır. Yeni içerik eski gönderim bitince silinmez. Taslak açma, üzerine yazma ve silme onaylıdır. Kayıt sürerken pencere kapatma ve biçim değişimi engellenir. Tarayıcı sekmesi kapatılırken uyarı istenir. Gerçek aygıtta denenmedi. 178 Node testi geçti.

Sıradaki iş güvenli medya teslimi. app/api/contribution-media örneğini incele. Deneme depolaması olmadan gerçek yükleme açma. Medya geliştirmesi dış bağlantıya takılırsa izole sınamalardan sonra sohbet ve etkinlikler ile Suhuf işlerini ilerlet.

## Yanıt medyası

20261219_reply_media.sql, ses ve görüntü dosyasını yanıtla aynı işlemde ilişkilendirir. Deneme sunucusunda KEVSER_REPLY_MEDIA ve ayrı test veritabanı birlikte gereklidir. Bu ayarlar açılmadı. Mevcut özel dosya alanı kullanılır. Deneme sınırı 3 MiB. Oynatma isteğinde katkı ve yanıt durumu denetlenir. Daha önce imzalanan adresin ömrü 120 saniyedir. Yanıt önerisini inceleyen yayıncı ekranına medya oynatıcı bağlanması ve belirsiz yüklemelerin denetimi ileride yapılmalı.

180 Node testi, iki izole kurulum ve yazı bölümleri sınaması geçti. Depolama taklidi ve geçici veritabanı kullanıldı. Gerçek dosya gönderilmedi. Sıradaki iş Etkinlik.html örneğindeki kitaba bağlı sohbet paneli ve 400 profil puanı şartlı etkinlikler. Dış bağlantıya ihtiyaç duymadan ilerle, sonraki aşama Suhuf.

## Kitap grubu ve etkinlikler

Sağ ortadaki sabit balondan kitap bazında Kitap Grubu ve Etkinlik / Duyuru açılır. Deneme dışı veri bağlantısı kapalıdır. KEVSER_BOOK_ROOMS ve ayrı test ortamı olmadığında açıklama görünür. 20261219_book_room.sql her kitaba ayrı oda, misafire maskeli kullanıcı, tarih, yer ve HTTPS bağlantılı duyuru, etkinlik yanıtları sağlar. Okurun kendi katkı ve yanıtlarından aldığı net puan profil puanıdır. Yalnız etkinlik açarken 400 puan aranır. Son 50 mesaj 15 saniyede bir yenilenir.

180 Node testi ve 31 dosyalı iki izole kurulum geçti. 399 puan reddi, 400 kabulü, sıfır puanla yanıt, kitaplar arası geçişin engellenmesi ve misafir gizliliği sınandı. Sırada etkinlik görseli, eski mesajlara erişim ve izinli profil bağlantısı için merkezi Suhuf sayfası var. Önizleme veritabanı olmadan gerçek mesaj veya istek gönderme.

## Etkinlik görselleri ve mesaj geçmişi

20261219_event_images.sql ile etkinlikler için özel depolama bağlantısı ve oda geçmişine erişim eklendi. JPEG, PNG ve WebP için deneme sınırı 3 MiB. Görsel yüklemeden önce ve etkinlik açılırken 400 puan koşulu kontrol edilir. Görsel kimliği genel akışa verilmez. 50 kayıtlık sayfalarda aynı anda girilen 57 mesajı ve farklı bölümlerin ayrımını iki izole kurulumda doğruladık. 180 Node testi geçti. Gerçek depolama ve mesajlaşma kapalı kaldı.

Sıradaki iş merkezi /@kullanıcı Suhuf sayfası. Önce middleware.js dil yönlendirmesini ve yazar bağlantılarını incele. Benzersiz kullanıcı adı, gizli profil ve görünür sekme kurallarını sunucuda denetle. Sohbette yalnız izinli kullanıcılar için Sayfasına git bağlantısı ekle. Örnek Suhuf.html ve docs/suhuf.md kararlarını kullan.

## Suhuf başlangıcı

/tr/suhuf görünüm denemesi ve /@kollektif biçiminde yönlendirme eklendi. 20261219_suhuf.sql ve ayrı test ortamında KEVSER_SUHUF gerekli. İsim benzersiz ve kayıttan sonra sabit. İlk ayar gizli. Üç tema, sütun seçimi, sekme sırası ve tekil gizleme desteklenir. Sunucu görünür ve izinli içerikleri döndürür. Sohbet kimliklerinde sayfa bağlantısı yalnız açık sayfalar için gelir. 181 Node testi ve 33 dosyalı iki izole kurulum geçti. Örnek hesaba gerçek kayıt eklenmedi.

Sıradaki iş profil sayfasından /tr/suhuf düzenleyicisine erişim, özel kapak, fotoğraf, yazı tipi ve hareketli zemin. Ardından bağımsız gönderiler ve sabitleme, sosyal ağlara paylaşım ve üç seçenekli IFTTT aktarımı. Eserlerim ve Suhuf sekmeleri henüz boş. Üretim ve gerçek sosyal paylaşımlar kapalı kalacak.

## Suhuf görsel ayarları

Profil üzerinden Suhuf sayfamı düzenle bağlantısı açılır. Görünüm denemesinde avatar, kapak ve zemin ayrı ayrı seçilir. Üç yazı tipi, zemin rengi ve durdurulabilen hareketli ışıklar eklendi. Hareket azaltma tercihine uyulur. 20261219_suhuf_style.sql ile görünürlük özel görsellere de uygulanır. Depolama yalnız ayrı test ortamında kullanılabilir. Dosyalar tarayıcıda JPEG biçimine dönüştürülür ve 1 MiB ile sınırlanır. İmzalı bağlantılar 90 saniye geçerlidir.

182 Node testi ve 34 dosyalı iki izole kurulum geçti. Gerçek depolama veya cihazla yükleme sınanmadı. Sırada Suhuf'ta özgün yazı, makale, kitap alıntısı, sabitleme ve ziyaretçi görünümü. Ardından görsel, video, ses, başka paylaşımı alıntılama ve IFTTT tercihlerini tamamla.

## Suhuf bağımsız yazılar

20261219_suhuf_posts.sql ile yazı, makale ve kaynaklı kitap alıntısı ayrı kaydedilir. Profil puanına ve kitap seçimine katılmaz. Taslak, yayımlama, güncelleme, sabitleme, tekil gizleme ve ziyaretçi görünümü eklendi. /tr/suhuf sayfasındaki görünüm denemesi bellekte çalışır. Gerçek yayın kapalıdır. Denemede ziyaretçi görünümünü sınamak için sayfa görünürlüğü açılır. Sunucu gizli sayfaları, sekmeleri, tekil kayıtları ve taslakları ziyaretçiye göndermez.

184 Node testi ile 35 dosyalı temiz kurulum ve yükseltme sınaması geçti. Sırada özel depolamada Suhuf fotoğraf, video ve ses gönderileri, alıntılarken kaynak gizliliğini koruma ve paylaşım bağlantıları var. Ardından IFTTT bağlantı tercihleri ve taslak onayı.

## Suhuf medya ve paylaşım

20261219_suhuf_media.sql bağımsız gönderiye tek fotoğraf, ses veya görüntü eklemeyi, değiştirmeyi ve kaldırmayı destekler. /tr/suhuf denemesinde seçilen dosya tarayıcı belleğinde kalır. Ayrı deneme ortamında 3 MiB sınırı ve özel depolama uygulanır. İmzalı adres 120 saniye geçerlidir. Açık profilde paylaşım ve bağlantı kopyalama düğmeleri görünür. Tekil bağlantı açıldığında doğru sekme ve kart gösterilir. Dışarıya paylaşım yapılmadı.

184 Node testi ve 36 dosyalı iki izole kurulum sınaması geçti. Gizli profil, gizli sekme, gizli gönderi ve taslak için medya kimliğinin ziyaretçiye dönmediği doğrulandı. Gerçek depolama, cihaz paylaşımı ve oynatma henüz sınanmadı. Sırada başka Suhuf gönderisini alıntılama, özgün paylaşımın görünürlüğünü değiştikçe yeniden denetleme ve üç seçenekli IFTTT aktarımı var.

## Suhuf gönderisini alıntılama

20261219_suhuf_quotes.sql yalnız kaynak kimliğini saklar. Açık bir gönderide Alıntıla ile ayrı pencerede yorum eklenebilir, taslağa alınabilir veya üyenin açık Suhuf sayfasına gönderilebilir. Kaynağın o anki görünürlüğü her sunucu okumasında denetlenir. Metin değiştiğinde alıntı da yenilenir. Gizlenmiş kaynakta kimlik, metin ve bağlantı dönmez. Önceden açık bir tarayıcı sekmesi yeni görünümü yenileme ile alır. Gerçek paylaşım yapılmadı.

184 Node testi ve 37 dosyalı izole kurulum ile yükseltme geçti. Sırada docs/suhuf.md içindeki üç IFTTT tercihini kaynak bazında ayarlama, bağlantı iptali, yinelenen kayıtların önlenmesi ve taslak onayı var. Anahtarları kayıtlarda ve URL parametrelerinde gösterme. Ücretli API açma. Önce izole sınamalar yap.

## IFTTT tercihleri

Suhuf düzenleyicisinde X, YouTube, Facebook ve Reddit için yalnız kaynak, kaynak ve ana akış, önce taslak tercihleri var. 20261219_suhuf_imports.sql ve KEVSER_SUHUF_IMPORT yalnız ayrılmış test ortamına yöneliktir. Özel anahtar URL'de taşınmaz. X-Kevser-Key başlığındaki değer kaynağa göre tek kullanımlık gösterilir, sunucuda yalnız özeti saklanır. Anahtar iptali geçmiş kayıtları silmez. POST /api/suhuf-import gövdesinde network, link, title, body, externalId ve visibility alanları bulunur. Yalnız public işareti olan paylaşımlar otomatik yerleşebilir. İşaret üye otomasyonunun beyanıdır. Ağ tarafındaki gizlilik doğrulanamaz. Varsayılan taslaktır. Kaynak sekmesini gizlemek ana akıştan da kaldırır.

185 Node testi ve 38 dosyalı iki izole kurulum sınaması geçti. Ücretli API, gerçek IFTTT bağlantısı ve dış paylaşım açılmadı. Sırada webhook isteklerinin Clerk ve korumalı önizleme ile uyumluluğunu izole sınama, seçili kaynağa göre kurulum örneği, taslak filtreleri ve desteklenen video gösterimi var. Ardından profil, mühür, katalog ve stüdyo eksikleri incelenecek.

## Aktarım ve oynatıcı kontrolü

Oturum açma bilgilerinden ayrı X-Kevser-Key başlığı kullanılır. Aktarım gövdesi uzunluk bilgisi olmadan da en fazla 65.536 bayt okunur. Kaynak seçimine göre JSON örneği, onay bekleyen ve yayımlanan kayıt filtreleri, doğrulanmış YouTube adresleri için gömülü oynatıcı eklendi. Eski anahtar örneğindeki Bearer öneki kullanılmamalıdır.

187 Node testi geçti. İzole istek ve sahte veri katmanı ile anahtar ayrımı, deneme ortamı koruması, akış boyutu ve filtreler sınandı. Gerçek Clerk, Vercel erişim koruması ve IFTTT ile dış bağlantı denenmedi. Ücretli API veya harici hesap açılmadı.

Sırada profil ve mühür akışını incele. Profil puanının üyeye görünmesi, bildirimlerin okunması, mühür ile kitap ekleme, katalogdan seçilen baskının doğru kitaplıkta görünmesi ve mevcut deneme akışları önceliklidir. Ardından stüdyo.

## 19 Aralık 2026 · Profil puanı
Üyenin kendi profil menüsünde etkinliklerle aynı hesap kullanılıyor. 400 puana kalan miktar, yenileme ve puanın günlük oy hakkından farkı gösterilir. Yalnız oturum sahibi kendi toplamını okuyabilir. Ayrı deneme veritabanı bağlı değilse sayı gösterilmez. Bildirim kutusunda okuma ve okundu işaretleme üye kimliğiyle sınırlandırılmış durumda.
190 test, bellekte temiz kurulum, yükseltme ve yazılı bölüm denetimleri geçti. Sırada mühürle edinme ve kitaplıkta baskı eşleştirmesinin kontrolü var.

## 19 Aralık 2026 · Mühürlü nüshalar
Kitaplık tam mühür kodunu tarayıcıya göndermiyor. Uzun kodların son dört karakteri görünür. Ürün ve dil tutarlıysa yalnız eşleşen baskı açılır. Aynı dilde birden fazla baskı varsa ürün numarası olmadan rastgele seçim yapılmaz. Eser adresi kitap kaydından alınır. Ana katkı ve yanıttaki oy gücü ayrı gösterilir.
192 test ile bellekte hedefli mühür, oy hakları ve temiz kurulum geçti. Son alan düzeltmesinden sonra iki baskı testi yeniden geçti. Sırada katalogdan eklenen ücretsiz ve bekleyen baskıların kitaplıkta ayrılması, ardından stüdyo var.

## 19 Aralık 2026 · Klasikler rafı
Profilde deneme ve hesap rafları ayrı bölümlerde. Her rafta edinilen, bekleyen, sonradan ücretsiz olan ve doğrulanamayan baskılar ayrı gösterilir. Bekleyen tutar yalnız o raftaki görünür, doğrulanmış fiyatlı bekleyen baskılardan oluşur. Eksik eser adresi veya uyuşmayan baskı kimliği sayfayı kesmez ve erişim bağlantısı üretmez. Ödeme alınmaz.
194 test ve bellekteki 38 geçişli kurulum geçti. Sırada stüdyoda çalışma planı ve EPUB kaydının incelenmesi var.

## 19 Aralık 2026 · Stüdyo çalışma planı
Yayıncıların eski kişisel kayıt anahtarı korunur. Önizleme planı kullanıcıya göre ayrıldı, misafirde yalnız sekmede tutulur. Eski ortak deneme kaydı kimseye atanmaz. Plan 15 gün ve tek seferlik 5 gün uzatma ile kalan süreyi gösterir. Başka sekmede değişmiş veya okunamayan kayıt üzerine yazılmaz. Planı tamamlamak EPUB kopyalarını silmez.
197 test geçti. Sırada EPUB kopyasını kaydetme, yeniden açma ve indirme sırasında değişikliklerin korunması var.

## 19 Aralık 2026 · EPUB başlığı
Paragraftan vazgeçmek veya paragrafı ilk hâline getirmek, kaydedilmemiş kitap adı uyarısını artık kaldırmıyor. Başlık boşsa indirme kapalı. Yeni sürüm kaydı ve indirme farklı işlemler olarak açıklanıyor.
199 test geçti. Ayrı Chrome profilinde örnek EPUB düzenleme, dışa aktarma, yeniden açma, konum, hesap ve sürüm kontrolleri geçti. Sırada stüdyo taslaklarında çok sayıda sürüm arasından esere göre bulma ve kayıt yönetimi var.

## 19 Aralık 2026 · Stüdyo sürüm araması
Cihazdaki EPUB taslakları başlık, dosya adı ve baskı kimliğiyle aranabilir. Her baskının son sürümü veya açık baskının bütün sürümleri filtrelenebilir. Liste onar kayıt gösterir. Sürüm satırında sayfa, bölüm, tarih, son sürüm ve açık kopya bilgisi bulunur. Silme onayında hangi sürümün silineceği belirtilir.
201 test geçti. Sonraki kontrol kullanıcı kararlarıyla çalışan önizlemeyi karşılaştırmak, özellikle yönetici eşikleri, Okur Alanı ve Suhuf bağlantılarında kalan eksikleri belirleyip gidermek.

## 19 Aralık 2026 · Yanıt sahibi
Okur Alanı’nda büyütülen yanıtta ve her devam iletisinde Yazar ve Ayrıntılar bölümü açılabilir. Mevcut takip ve arkadaşlık kontrolleri kullanılır. Ayrı test ortamında Suhuf etkinse oturum açmış okur, herkese açık sayfası olan yanıt sahibinin adına ve sayfasına ulaşabilir. Profil sorgusu başarısız olursa yanıtlar okunabilir kalır. Silinen yanıta bağlantı eklenmez.
203 test geçti. Yönetim eşiklerinin seçim ve Okur Alanı bağlantıları incelendi. Sıradaki iş ana katkı sahiplerinin eski okur bağlantılarında da merkezi Suhuf ve gizlilik kurallarını denetlemek.

## 19 Aralık 2026 · Eski okur bağlantıları
Suhuf etkin önizlemesinde ana katkı sahibinin açık hesabı doğrudan /@kullanıcı adresine gider. Eski okur adresinde katkının yayıma açık olduğu ve sayfanın görünür olduğu doğrulanır. Gizli veya erişilemeyen profillerde eski katkı dökümü gösterilmez. Suhuf kapalıyken eski akış korunur.
205 test geçti. Sonraki kontrol Suhuf sekme ve tekil kayıt gizliliğinin sosyal paylaşım ve alıntılarda korunması.

## 19 Aralık 2026 · Suhuf paylaşım bağlantıları
Suhuf içindeki bağlantılar sayfa açıkken de ilgili sekmeye geçip paylaşılan kayda kaydırır. Aynı kaydın kaynak ve ana akış bağlantıları ayrılır. Ziyaretçi görünümü ile paylaşım hedefi aynı görünürlük denetimini kullanır. Gizlenen veya bulunamayan kayıt için içeriği açıklamayan bir bilgi verilir.
208 test geçti. Sonraki iş sosyal kaynak bağlantılarını ve taslak onaylarını gözden geçirip kullanıcıya kurulum ve önizleme durumunu açıkça göstermek.

## 19 Aralık 2026 · Suhuf kaynak yönetimi
Kaynak başına etkin anahtar, kayıtlı tercih, kaydedilmemiş değişiklik ve gizlilik durumu gösterilir. Aktarımları yenile seçili kaynağın kayıtlarını güncellerken diğer kaynakları ve yerel düzenlemeleri korur. Başka bir sekmede yayın durumu değişmiş bir kayıtta eski işlem reddedilir. Anahtarın etkin olması dış servisin kurulduğunu göstermez.
210 test ve izole veritabanı kurulumu geçti. Gerçek hesap bağlanmadı. Sıradaki kontrol önizlemede hangi işlevlerin ayrı veritabanı ve özellik ayarları beklediğini, hangilerinin ziyaretçi olarak sınanabildiğini belirleyip kalan gerçek engelleri belgelemek.

## 19 Aralık 2026 · Önizleme rehberi
Yalnız önizlemede /tr/onizleme örnek oy, stüdyo, mühür ve inceleme yollarını toplar. Üye işlemleri için yalnız ayarların etkinlik durumunu açıklar, hizmet bağlantısını doğrulanmış saymaz. Hiçbir anahtar, üye veya sunucu adresi göstermez.
212 test geçti. Sonraki kontrol ortak önizlemede oturum gerektirmeyen yolların erişimi ve ayrı deneme ortamı olmadan doğrulanamayan uçtan uca akışlar.

## 19 Aralık 2026 · Nitelikli katkı denemesi
/tr/oy-denemesi sayfasında 90 katkıdan 39’u eşiği karşılar. Son çalışmanın asıl puanı ile yanıt toplamı değiştirilebilir. Genel puanla aday olma, asıl puanla sıralama, eşitlik ve sonraki baskıya devreden nitelikli katkı sayısı ayrı örneklerle açıklanır. Oy, stüdyo, inceleme ve Suhuf önizleme yolları önceki sürümde HTTP 200 döndü.
214 test ve bellek içindeki nitelikli seçim senaryosu geçti. Sırada ana sayfadaki Seçim Usulümüz metnini özellikle nitelikli katkı, yanıt çarpanı ve sonraki baskı sayıları açısından güncel kurallarla karşılaştırmak var. Çeviri aracı kurucunun ayrı projesidir.

## 19 Aralık 2026 · Ana sayfa seçim metni
Seçim Usulümüz bölümünde genel ve asıl puanın ayrımı, yalnız asıl puanla seçim ve 90 çalışmadan 40 nitelikli aday örneği açıklandı. Devreden çalışmalar ve 75 adaydan 38 seçim tablosu korundu. 19 nitelikli katkı kalırsa 41 çalışmanın daha koşulu sağlaması gerekir. Bunlar mevcut katkılar da olabilir.
214 test ile izole nitelikli seçim ve baskı geçmişi senaryoları geçti. Sonraki iş kitap sayfasında yanıt puanı, oy ve profil gösterimlerinin bu kurallarla tutarlılığını sınamak.

## 19 Aralık 2026 · Yanıt puanları
Yanıt büyütülünce ana metin kapalı kalır. Asıl ve genel puanlar ile doğrudan yanıt ve yanıt dizisi toplamı ayrı gösterilir. Sıfır yanıt puanı çizgiyle, yenileme hatası üç noktayla ayrılır. Kitabın açık kartında ana puan güncel listeden okunur.
216 test geçti. Örnek 1.280 + 5 + 2, negatif yanıt toplamı ve silinen ilk yanıt sınandı. Sırada katkı ve yanıt oylama pencerelerinde gösterilen güncel puan, bakiye ve mühür bilgilerinin denetlenmesi var.

## 19 Aralık 2026 · Oy penceresi
Büyütülen ana katkı ve yanıtta Oyla düğmesi, sayfayı kapatmadan yön ve puan seçimini açar. Kitap adı, ilgili kayıt puanı, çarpan ve günlük iki bakiye ayrı gösterilir. Yön değiştirilirken mevcut oyun değeri korunur. Geçersiz veya boş puanda onay kapalı kalır.
217 test ve izole mühür hakları senaryosu geçti. İki oturumla gerçek kayıt denemesi ayrı veritabanı bekliyor. Sonraki iş aynı görünümde yanıt formu ve katılım izinlerini denetlemek.

## 19 Aralık 2026 · Yanıt formu
Ana katkıda Yanıtlara git, Yanıtla ve Oyla işlemleri metnin başında bir araya getirildi. Büyütülen yanıtta da Yanıtla ile Oyla yan yana. Mevcut iki kişilik dizi kuralı korunur. Yazı, görüntü ve ses arasında geçişte başlık, açıklama ve dil ayrı tutulur. Gönderim yalnız ilgili sekmenin alanlarını sıfırlar.
219 test geçti. Sırada ses ve görüntü kaydında izin reddi, iptal ve tarayıcı kaynaklarının bırakılması kontrolleri var.

## 19 Aralık 2026 · Yanıtta kayıt iptali
Kamera veya mikrofon izni beklenirken vazgeçilebilir. İzin geç verilirse gelen akış bırakılır. Kaydı iptal etmek onay ister. İptal veya hatadan sonra gelen bitiş olayı kısmi kayıtla önceki dosyayı değiştiremez.
222 test geçti. Kaydedici ve aygıtlar benzetimle sınandı, fiziksel kamera ve mikrofon kullanılmadı. Sonraki kontrol ana katkıdaki medya kaydı ile yanıttaki davranışı karşılaştırmak.

## 19 Aralık 2026 · Ana katkıya kayıt
Dosya yüklemenin yanında görüntü ve ses kaydı eklenebilir. Kamera veya mikrofon yalnız düğmeye basınca açılır. Kaydı önce oynatma ve indirme, ardından katkıya ekleme veya silme seçenekleri vardır. Mevcut dosyanın üzerine geçiş onaylıdır. İptal ve hata durumlarında eski dosya değişmez. Önizleme kendiliğinden kayıt göndermez.
222 test geçti. Fiziksel aygıtla kayıt sınanmadı. Sırada ana katkıda dosya türü, boyut ve önizleme uyumunu, özellikle sunum ve animasyon desteğini incelemek var.

## 19 Aralık 2026 · Sunum ve animasyon taslakları
Ana katkıda yerel GIF ve PPTX dosyaları seçilip Kevser medya taslağına eklenebilir. PPTX metni dosya numarası sırasıyla slayt slayt gösterilir. Düzen, çizimler ve animasyonlar oynatılmaz. Sunum metni önizlemesi 20 MiB ile sınırlı. İki yeni biçim sunucuya gönderilmez. Mevcut paylaşım biçimleri korunur.
225 test geçti. Taslak dönüşü bayt düzeyinde sınandı. Sonraki adım tarayıcıda örnek PPTX ile metin çıkarımını ve gerçek sunum sırasını kontrol etmek.

## 19 Aralık 2026 · Sunumdaki slayt sırası
PowerPoint metin önizlemesi sunumdaki sırayı izliyor. Liste dışı dosyalar gösterilmiyor. Eksik ve harici slayt bağlantılarında önizleme duruyor. 225 test geçti. Chrome'da yerel bir örnekle ters sıralama, kullanılmayan slayt, metin parçaları ve geçersiz bağlantılar doğrulandı. Gerçek kullanıcı belgeleri kullanılmadı.
Sırada yazılı katkı önizlemesinde uzun metinlerin sayfalama ve metin bütünlüğünü kontrol etmek var.

## 19 Aralık 2026 · Uzun katkıların son kontrolü
Gönderim öncesi onay ekranı, yazı editöründeki gibi sayfa başına 180 kelime gösteriyor. Gönderilen taslak bütün kalıyor. Yanıt önizlemesinde de sayfa değiştiğinde metin baştan okunuyor. 12.000 kelimeye kadar çok dilli örneklerde boşluklar ve satır sonları korundu. 226 test geçti.
Sırada katkı formunda kitap bağlama seçeneklerini denetlemek var. Bir eserin aynı dildeki iki ayrı çevirisinin karışıp karışmadığını ve yanıt ile medya alanlarında bağlama yapılmadığını kontrol et.

## 19 Aralık 2026 · Kitap bağlama
Yazı formu ve son kontrol, aynı eserin diğer baskılarını dil, özgün baskı veya çeviri bilgisi ve baskı koduyla gösteriyor. Kayıtlı taslakta artık listelenmeyen seçim varsa okur uyarılıyor. Eski sürüm değişmiyor. Medya sekmelerinde bağlama gizli, yanıtlarda yok. 228 test geçti.
Aynı dilde iki ayrı çeviri için form örnek verilerle sınandı. Gerçek katalogda unique(work_id,language) ve dil üzerinden çalışan yönlendirme henüz bunu engelliyor. Sırada bu kısıtı kaldırmadan önce dil başına birden çok baskının bağlantılarını ayırt etmek ve eski adresleri korumak var.

## 19 Aralık 2026 · Aynı dilde farklı baskı bağlantıları
Klasikler, kitaplık, Okur Alanı katalog bağlantıları ve kitap sayfası ek baskıları baski parametresiyle ayırıyor. Standart baskıların adresleri korunuyor. Girişten dönüşte seçim korunuyor. Başka kitaba veya başka dile ait baskı kodu hatalıysa sayfa yanlış baskıya geçmiyor. 230 test geçti.
Veritabanındaki tekillik henüz korunuyor. Sırada profil taslakları, okuma ekranı, kopyalama ve Okur Alanı kartlarında dil koduna dayalı seçimleri incelemek, ek baskı kimliğinin kaybolmasını önlemek var.

## 19 Aralık 2026 · Profilden doğru baskıya dönüş
Profildeki yazı, eski yorum, medya ve çeviri taslakları 246-tr-b gibi ek baskı kodlarını koruyor. Mühürlü nüshanın katkı ve çeviri bağlantıları baskı parametresini kaybetmiyor. Katalogdaki kaynak kayıt adresi ile baskı kimliği ayrı tutuluyor. 232 test geçti.
Sırada Okur Alanı kartlarında aynı dildeki baskıların ayırt edilmesi, okuma ekranına aktarılan baskı kimliği ve metin seçiminin doğru taslağa ulaşması var. Veritabanındaki tekillik değişmedi.

## 19 Aralık 2026 · Okur Alanı kapakları
Birden fazla baskısı olan kitabın kapağı altından baskı seçilebiliyor. Dil filtresi seçenekleri daraltıyor. Aynı dilde birden fazla baskı varsa baskı kodları da gösteriliyor. Seçilen kapak masaüstünde çift tıklama, mobilde tek dokunuşla ilgili baskıyı açıyor. Klasikler kartlarındaki seçimler de ayırt edildi. Kayıtlı İngilizce çevirmen adı yalnız birebir eşleşen baskıda gösteriliyor. 234 test geçti.
Sonraki adım okuma ekranında baskı kimliğini ve seçilen metnin doğru taslağa aktarılmasını doğrulamak. Katalogdaki tekillik hâlâ korunuyor.

## 19 Aralık 2026 · Okuma konumu ve alıntı
Yerel klasik EPUB okuyucusu ek baskı kodunu katalogdaki ücretsiz kaynak, eser ve dil ile doğruluyor. Okuma konumu baskıya göre saklanıyor. Önceki konum anahtarları korunuyor. Seçilen metin ilgili baskının katkı veya çeviri sekmesine yönlendiriliyor. 236 test geçti. Korumalı ve harici dosya akışları değişmedi.
Sırada mühür ve katkı kayıtlarında aynı dilde farklı baskılara ilişkin varsayımları incelemek, tekillik değişikliği öncesi izole veritabanında eşleşmeleri sınamak var.

## 19 Aralık 2026 · Aynı dilde iki çeviri
Önizleme için hazırlanan veritabanı değişikliği aynı eser ve dilde ayrı çevirileri destekliyor. Aynı dilde tek özgün baskı kuralı korunuyor. Yalnızca geçici bellek veritabanında 39 değişiklikle sıfırdan kurulum ve yükseltme sınandı. İki ayrı bekleyen kitaplık kaydı, ikinci çeviriye ait mühür ve yalnızca ikinci çeviriye bağlanan yazı doğrulandı. 236 birim testi geçti. Uzak veritabanında işlem yapılmadı.
Sırada yönetici mühür oluşturma ve fiyat yönetimi ekranlarında aynı dildeki iki çevirinin ayrı seçildiğini ve görünen adların ayırt edilebilir olduğunu incelemek var.

## 19 Aralık 2026 · Yönetim ekranında baskı seçimi
Mühür oluşturma ve fiyat/kapak taslaklarının seçim listelerinde baskı kodu, eser, dil, tür ve yazar aynı sırada gösteriliyor. Seçilen baskı kodu formda da okunabiliyor. Mühür oluşturmanın kapalı olduğu önizlemede düğme devre dışı ve nedeni görünür. Aynı dildeki çevirilerin ayrı taslak anahtarları örnek verilerle kontrol edildi. 238 test geçti. Gerçek mühür oluşturulmadı.
Sırada yönetici kapak ve fiyat taslaklarını katalogda geçici olarak görme ve geri alma akışını incelemek var. Gerçek fiyat veya satış kaydı değişmeyecek.

## 19 Aralık 2026 · Taslağı katalog rafında karşılaştırma
Yönetim panelindeki kapak ve fiyat taslaklarında “Katalogda karşılaştır” açıldığında seçilen baskı ilk kartta, aynı gruptaki en fazla üç başka eser yanında gösteriliyor. Taslak ve mevcut hâl arasında geçiş kaydı değiştirmiyor. Karşılaştırmada alışveriş işlemi yok. 240 test geçti. Geçici Chrome profilinde yerel taslak kaydı, sürüm çakışması ve silme denetimleri doğrulandı.
Sırada yönetici panelinde kayıtlı kapak ve fiyat taslağı bulunan baskıları listede işaretlemek ve kolayca bulmak var. Canlı katalog değişmeyecek.

## 19 Aralık 2026 · Yönetici taslak listesi
Kapak ve fiyat paneli kayıtlı yerel taslakları sayıyor. ★ Taslak işareti ve ayrı seçim listesiyle ilgili baskıya geçilebiliyor. Liste yalnız oturum sahibinin kayıt anahtarlarını okuyor, görseller yüklenmiyor. Başka sekmeden dönüşte liste güncelleniyor. Kaydedilmemiş değişikliklerden vazgeçmek için onay gerekiyor. 240 test ve geçici Chrome profilindeki kayıt, silme ve üye ayrımı denemeleri geçti.
Sırada yönetici panelinde aynı baskının başka sekmede güncellenmesi halinde açık formda değişiklik kaybı olmadan kullanıcıyı uyarmak var.

## 19 Aralık 2026 · Açık katalog taslağında değişiklik uyarısı
Kayıt veya silme sonrası diğer açık yönetim ekranları yalnızca yenileme sinyali alır. İlgili üye ve baskı sürümü değişmişse form korunur ve güncel durumu yükleme seçeneği gösterilir. Kaydedilmemiş bilgilerin değiştirilmesi için onay istenir. Sekmeye dönüşte de sürüm kontrol edilir. 240 birim testi ve Chrome'daki taslak bildirim, sürüm, üye ayrımı ve silme kontrolleri geçti.
Sırada stüdyo rafında aynı eserin farklı çevirileri için çalışma dosyasının, sürüm geçmişinin ve indirme adının doğru baskıyı izleyip izlemediğini denetlemek var.

## 19 Aralık 2026 · Stüdyoda baskı ve sürüm ayrımı
Çalışma masası baskı kodunu gösteriyor. Katalogdan gelen açık baskı kimliği taslak aramada öncelikli. Kaydedilen EPUB sürümünün indirme adı baskı ve kısa sürüm kodunu taşıyor. Dosya içeriği korunuyor. 242 test ve geçici Chrome profilindeki EPUB düzenleme, dışa aktarma, aynı dilde iki çeviri ve geri yükleme denemesi geçti.
Stüdyo rafı hâlen yerel EPUB listesiyle sınırlı. Sonraki adım rafın gerçek erişilebilir baskıları ve doğru kaynak dosyasını nasıl seçeceğini incelemek. Özel ve harici kaynaklar yerel katalog dosyası gibi açılmamalı.

## 19 Aralık 2026 · Stüdyo rafında kaynak ve baskı
Yayıncı stüdyosu rafına yalnızca ücretsiz katalog kaydıyla yerel EPUB kaynağı ve dili eşleşen baskılar geliyor. Özel ve harici kaynaklar dışarıda kalıyor. Çalışma dosyası kaynak kimliğinden açılıyor. Planlarda eski kimlik korunurken ek çeviriler ayrılıyor. Katalog erişilemezse yerel dosya ve kayıtlı taslak açılabiliyor. Örnek stüdyo ayrı tutuldu. 245 test geçti.
Sırada katalogdan geçici olarak kaybolan baskının kayıtlı planını koruyarak erişim geri geldiğinde yeniden açmayı ve plan değiştirme seçeneklerini denetlemek var.

## 19 Aralık 2026 · Rafta bulunmayan planlı baskı
Planlanan baskı geçici olarak kaybolduğunda plan kodu ve bitiş tarihi gösteriliyor. Rafı yenile komutu mevcut düzenlemeyi kapatmadan kataloğu tekrar istiyor. Eski kaydı değiştirmek için başka bir baskı seçip onaylamak gerekiyor. Aynı baskıya yanlışlıkla yeniden 15 gün başlatma engellendi. 247 test geçti.
Sonraki iş stüdyoda bilgisayardan aynı EPUB’u tekrar açarken eski sürümlerin nasıl bulunacağını incelemek. Aynı dosya adı tek başına yeterli değil. Farklı eserleri birleştirmeden mevcut sürümden devam seçeneği sun.

## 19 Aralık 2026 · Bilgisayardan yeniden açılan EPUB
Oturum sahibinin aynı özgün EPUB'u yeniden seçmesi durumunda bu tarayıcıdaki son sürümden devam etme veya özgün dosyayı açma seçeneği sunuluyor. Dosyanın tamamı yerel olarak karşılaştırılıyor. Dosya adı değişse de eşleşiyor, aynı adla farklı içerik eşleşmiyor. Önceden rastgele kimlikle kaydedilen sürümler listeden açılabilir, otomatik birleştirilmiyor. 248 test ve geçici Chrome profilindeki sürüm, dosya ayrımı ve üye ayrımı denemeleri geçti.
Sonraki iş stüdyoda kaydedilmemiş bir düzenleme varken başka EPUB açma, seçimden vazgeçme veya açılış hatasında mevcut çalışmanın korunmasını denetlemek.

## 19 Aralık 2026 · EPUB değiştirme güvenliği
Çalışma masası yeni kitabı ve açılacak bölümü doğruladıktan sonra kaydedilmemiş değişiklikler varsa kullanıcıya soruyor. İptal, geçersiz EPUB, bozuk bölüm veya geçersizleşmiş istek açık çalışmayı değiştirmiyor. 250 test geçti.
Sıradaki adım son kararlar ve korumalı önizleme arasında kalan işlev farklarını okuyucu, yayıncı ve yönetici açısından gözden geçirmek. Önceliği karar gerektirmeyen temel akış eksiklerine ver. Yalnızca dış bağlantı veya kullanıcı kararı bekleyen işler kaldığında dur.

## 19 Aralık 2026 · Bağlı baskıdan asıl tartışmaya geçiş
Okur tarafında bağlı baskılardaki yanıtlar kopyalanmadığı hâlde kartların sıfır yanıt göstermesi düzeltildi. Kart, büyütülmüş içerik ve ayrıntılar kaynak baskıyı işaret ediyor. Bağlantı aynı eserin doğru baskısındaki katkıya gidiyor. Yükleme hatasında yanıt sayısı sıfır varsayılmıyor. 252 test geçti.
Yönetici tarafında puan eşikleri, yayıncı tarafında EPUB stüdyosu mevcut. Uzak yazma ve gerçek hesaplarla denemeler hâlen kapsam dışında. Sonraki adım bağlı baskılarda yanıtların içeriğini aktarmadan genel puan ve yanıt sayısının doğru gösterilmesini izole verilerle sınamak.

## 19 Aralık 2026 · Bağlı katkıların puanları
Bağlı baskıdaki kartlara yanıt metni ve üye kimliği taşımadan yanıt dizisi sayısı ve genel puan aktarımı hazırlandı. Yanıtlar ve devamları çarpansız ve bir kez sayılıyor. Askıya alınan yanıt dizileri gizli. Özet yoksa kaynak baskı bağlantısı korunuyor. 254 test, izole kurulum ve yükseltme (40 değişiklik) ve yazılı katkı denemesi geçti. Uzak veritabanında işlem yapılmadı.
Sonraki iş seçimde yanıt puanlarının askıya alınmış ve silinmiş kökler için kart ile aynı kurala göre hesaplandığını doğrulamak. Yazılı katkı desteği hâlen ayrı staging betiğinde, test ortamının temiz kurulumuna alınmasını incele.

## 19 Aralık 2026 · Yazılı katkı kurulumu ve seçim kontrolü
İzole önizleme kurulum ve yükseltme betikleri artık writtenSections.sql içeriğini işlem içinde hazırlıyor. Bu iki betikten sonra ayrıca çalıştırılmamalı. Eski şemayı yükseltme betiği önceden kurulmuş yazılı katkı tablosunu değiştirmeden durur. Uzak bağlantı veya özellik etkinleştirme yapılmadı.
280 asıl puan ve 20 devam puanı olan örnekte genel eşik 300 iken askıya alınan kökün devamları hem karttan hem seçimden çıkarıldı. Kök yazarınca geri çekildiğinde görünür devamlar her iki hesapta da korundu. 254 test, izole temiz kurulum, yükseltme ve yazılı katkı testleri geçti.
Sırada yeni yazı formuyla eski katkı editörünün birlikte görünmesi ve uzun metin sınırları denetlenecek. Eski taslak ve alıntılara erişim korunmalı.

## 19 Aralık 2026 · Eski taslaktan uzun yazıya
Üye, eski kısa yorum alanındaki yazı ve alıntıyı yeni yazı formuna ayrı sürüm olarak kopyalayabilir. Seçili sürümü açıp başlık ve dilini kontrol ederek devam eder. Eski alandaki 5.000 karakter sınırı korunuyor. Kopyada alıntı ve bölüm bilgisiyle bu sınırı aşan metinler de kesilmiyor. Makale türü Diğer altında korunuyor. 256 test geçti.
Sırada yeni yazı formunda uzun metnin kopyalanması ve taslakların açılması sırasında kaydedilmemiş bilgilerin korunmasını, özellikle medya kaydı açıkken gelen sürüm bağlantılarını denetlemek var.

## 19 Aralık 2026 · Kayıt sırasında taslak bağlantıları

Kamera veya mikrofon açıkken gelen yazı ve medya bağlantıları artık kayıt sekmesini değiştirmiyor. Cihaz kapandığında üye mevcut ekranda kalabiliyor veya bağlantıdaki taslağın güncel sürümünü seçebiliyor. Yazı değiştirme onayı taslak okunduktan sonra alınıyor. Vazgeçildiğinde uzun metin korunuyor.

256 test ve yerel Chrome medya senaryosu geçti. Deneme kayıt kilidiyle yapıldı, gerçek cihaz kullanılmadı. Sırada medya taslağı kaydedilirken sekme değiştirme, farklı sürüm açma ve kaydetme sonucunun görünürlüğü denetlenecek.
## 19 Aralık 2026 · Medya taslağı işlem sonucu

Medya kaydetme, açma ve silme işlemleri sonuçlanana kadar sekme ve kayıt düğmeleri bekliyor. Profil bağlantısı geldiğinde üye işlem sonunda geçiş yapabiliyor. Kayıt sırasında başlık veya ortak alanlar değiştirilirse son değişikliklerin ayrıca kaydedilmesi gerektiği belirtiliyor. 30 saniye yanıt alınamazsa form serbest bırakılıyor ve dosyayı indirme öneriliyor.

256 test ve Chrome’da geciktirilmiş görüntü ve ses taslağı kaydı geçti. Sırada profil ve kitap sayfası arasında kaydedilmiş medya taslağı silindiğinde veya yenilendiğinde listedeki eski bilgilerin güncellenmesi denetlenecek.
## 19 Aralık 2026 · Profilde güncel medya taslakları

Aynı tarayıcıda kitap sayfası bir görüntü veya ses taslağını kaydettiğinde, yenilediğinde ya da sildiğinde açık kitaplık kendi üyesinin listesini yeniden okuyor. Sekmeler arasında yalnız yenileme işareti taşınıyor. Desteklenmeyen tarayıcılarda pencereye dönerken yenileme korunuyor.

256 test ve Chrome'da iki medya türüyle ekleme, yenileme, çakışan silme ve başarılı silme denetimleri geçti. Sırada profil kitaplığında taslakların aynı dildeki farklı çevirilere doğru yönlenmesi ve filtrelerin denetimi var.
## 19 Aralık 2026 · Kitaplıkta baskı ve taslak araması

Aynı dildeki farklı baskılar baskı koduyla aranabiliyor. Arama kitaplar, mühürlü nüshalar, çeviriler ve katkı taslaklarında baskı kimliğini koruyor. Katkı türü, bölüm ve taslak başlığı da eşleşiyor. Seçili dile göre baskı kodu ve taslak adı öneriliyor. Mühür kodu aramaya eklenmedi. Mevcut taslak bağlantıları baskı parametresini koruyor.

257 test geçti. Sırada kitaplık ekranındaki sonuçlarda ve mühürlü nüshalarda baskı kodlarının görünürlüğünü ve farklı baskıları ayırt etme kolaylığını incele.
## 19 Aralık 2026 · Kitaplıkta baskı kimliği

Klasik rafında, doğrulanmış mühürlü nüshada, yazı, medya ve çeviri taslaklarında aramada kullanılan baskı kodu gösteriliyor. Aynı dilin farklı baskıları filtre uygulandıktan sonra da ayırt edilebiliyor. Mühür kodları bu etiketin kaynağı olamaz. Örnek popüler kitaplar için yapay baskı kodu gösterilmiyor.

258 test geçti. Sırada katalogdan kitaplığa geçişte sepette bekleyen ve edinilmiş farklı baskıların ayrımı ile fiyat değişikliği durumlarını kontrol et.
## 19 Aralık 2026 · Klasik baskı fiyatlarının güncelliği

Deneme rafında eksik veya geçersiz fiyat artık ücretsiz edinime dönüşmüyor. Açık katalog ile kitaplıktan gelen fiyat farklıysa yalnız ilgili baskıda ekleme duruyor ve fiyat yenileme seçeneği çıkıyor. Edinilmiş nüshalar korunuyor. Pencereye dönüldüğünde kitaplık yeniden okunuyor. Karşılaştırma kitaplık yanıtındaki baskıları kapsıyor. Ödeme işlemi eklenmedi.

260 test geçti. Sırada katalogda dil ve baskı seçimiyle girişten dönüşte aynı baskının korunmasını, kitaplıkta aynı dilde birden fazla çeviriye geçişi kontrol et.
## 19 Aralık 2026 · Girişte seçilen çeviriyi koruma

Klasiklerde giriş dönüşü ve kitaplıktaki baskı bağlantısı varsayılan çevirinin de kimliğini taşır. Seçili çeviri kaldırılırsa aynı dilin başka çevirisine sessiz geçiş yapılmaz. Eski genel kitap adresleri korunur. Testlerde iki Türkçe çeviri, İngilizce arayüz, yinelenen bağlantı oluşturma ve katalogdan kaldırılma denetlendi. Gerçek oturum açılmadı.

261 test geçti. Sırada mühürlü nüsha ve kişisel taslak bağlantılarında aynı korumayı ve kayıtlı baskı bulunamadığında kullanıcıya sunulan seçenekleri incele.
## 19 Aralık 2026 · Kişisel bağlantılar ve bulunamayan baskılar

Mühürlü nüsha ile kişisel yorum, çeviri ve medya taslaklarının bağlantıları varsayılan baskıyı da açıkça seçiyor. Aynı eser ve dile ait geçerli biçimdeki bir baskı kodu artık listede yoksa kitaplığa dönüş ve mevcut baskılara ayrı bağlantılar gösteriliyor. Başka baskıya otomatik aktarım yapılmıyor. Hatalı veya başka eserle ilişkili kodlar için mevcut bulunamadı davranışı korunuyor.

262 test geçti. Sırada katalogdan kaldırılan baskılarda kişisel yazı taslağını kitaplıktan doğrudan dışa aktarma seçeneğini incele. Yalnız ilgili üyenin kendi yerel sürümüne izin ver.
## 19 Aralık 2026 · Kitaplıktan yazı yedeği

Profilde Katkı taslaklarım bölümüne kayıtlı uzun yazı sürümleri için doğrudan JSON indirme eklendi. Baskı sayfası erişilemez olsa bile listede görünen sürüm indirilebilir. Yedek yalnız oturum sahibinin ilgili tarayıcıdaki seçili baskı ve sürümünü okur. Bağlı baskı kodları korunur, içe aktarmada güncel seçenekler yeniden denetlenir.

263 test geçti. Uzun metin, farklı üye, aynı baskının başka sürümü ve artık mevcut olmayan bağlantı sınandı. Sırada kayıtlı görüntü ve ses dosyalarını kitaplıkta açmadan indirme, değişmiş veya silinmiş sürümü indirmeme denetimleri var.
## 19 Aralık 2026 · Kitaplıktan medya dosyası indirme

Katkı taslaklarında ses veya görüntü dosyası doğrudan indirilebilir. Yalnız kayıtlı dosya indirilir, açıklama ve diğer ortak alanlar dosyaya eklenmez. Seçilen üye, baskı, medya türü ve sürüm uyuşmazsa işlem durur. Sekme değişikliğiyle yenilenen dosya eski sürümün yerine indirilmez.

263 test ve Chrome ile yerel medya denetimi geçti. Deneme dosyalarının içeriği, başka üye ve baskı, değiştirme ve silme sınandı. Sırada kısa yorum ve alıntıların kitaplıkta doğrudan yedeklenmesini, eski editörün dosya biçimiyle uyumluluğu denetle.
## 19 Aralık 2026 · Kısa yorum ve alıntı yedekleri

Kitaplıktan kısa yorumların seçilen sürümü de indirilebilir. Eski editörün JSON biçimi korundu. Yalnız alıntı, yalnız metin ve açıklamalı alıntı yeniden açılabiliyor. Farklı üye, farklı baskı veya silinmiş sürümden indirme engelleniyor.

264 test geçti. Sırada Okur Alanı’nda kullanıcıya gösterilen puanlar ile baskı seçimi kurallarını tekrar karşılaştır. Ana katkı, yanıt ve devamlarının genel puan görünümü ile eksi yanıt toplamını özellikle incele.
## 19 Aralık 2026 · Okura puan hesabını açıklama

Büyütülen katkıda “Puan nasıl hesaplandı?” alanı yanıtların etkisini, genel puanın neden gizlendiğini, mevcut baskının eşiklerini ve yalnız asıl puanla sıralamayı açıklar. Bağlı baskıda kaynak toplamı kullanılır. Yanıtlar yüklenemediyse sıfır kabul edilmez. Baskı seçiminde “net puan” ifadesi “asıl puan” olarak netleştirildi.

265 test geçti. Örneklerde 10 asıl ve 400 genel puan, 1.280 asıl puana +7 ve −10 yanıt etkisi, ayrıca değiştirilen eşikler doğrulandı. Sırada oy penceresindeki kalan bakiye ile yorum ve yanıt puanlarının değişikliklerden sonra güncellenmesini denetle.
## 19 Aralık 2026 · Oy bakiyesi ve girişten dönüş

Oy kaydırıcısı artık seçilen yönde kullanılabilir puanla sınırlı. Aynı yöndeki eski oy değiştirildiğinde önceki puan korunur ve kalan hak eklenir, üst sınır 100'dür. Elle girişte bakiye kontrolü sürer. Oturum açma dönüşünde seçilen klasik baskı kodu korunur. Oy yönü, miktar ve üye kimliği adrese yazılmaz.

266 test geçti. Aynı dilde iki çeviri ile hatalı dönüş değerleri denetlendi. Sırada oylama penceresi açıkken bakiye değiştiğinde yenileme ve oy kaydı sonrası yorum veya yanıt yükleme hatalarının nasıl bildirildiğini kontrol et.
## 19 Aralık 2026 · Oy sonucu ve nitelikli katkı sayacı

Büyütülen yorum ve yanıtlarda oy kaydı sonrası ağırlıklı oy ile kalan olumlu ve olumsuz haklar ayrı gösteriliyor. Puan listesinin yüklenememesi kaydedilmiş oyla karıştırılmıyor. Yanıt oyu genel puan eşiğini değiştirebildiğinden yorum sayısı aynı kalsa da seçim bilgisi yeniden isteniyor. Son oy bilgisi hesap ve baskı değişiminde temizleniyor.

267 test geçti. Gerçek oy gönderilmedi. Sırada eski bakiyeyle onay, aynı anda iki sekmeden oy değişikliği ve ağ kesintisinde yeniden onay davranışlarını izole verilerle denetle.
## 19 Aralık 2026 · Belirsiz oy sonucu

Bağlantı kesilirse, sunucu hatası olursa veya eski bakiye kullanılırsa oy ikinci kez gönderilmez. Yalnız mevcut oy ve bakiye yeniden okunur. Seçilen puan zaten kayıtlıysa kullanıcı bilgilendirilir. Durum doğrulanamıyorsa eski bakiyeyle onay kapatılır.

269 test ve yalıtılmış PGlite yanıt oyu senaryosu geçti. İki istekle eski bakiye, yön değiştirme, günlük iade ve çarpanlar denetlendi. Ağ hataları benzetimle sınandı. Sırada yanıt dizilerinde silinen kök ve askıya alınan yanıtların puan ve görünürlük tutarlılığını kontrol et.
## 19 Aralık 2026 · Yanıt dizilerinde görünürlük ve puan

Asıl katkı ve yanıt dizisi puanları aynı görünür yanıt kümesinden hesaplanıyor. Eksik veya askıdaki köke bağlı devamlar ile yinelenen satırlar puanı artırmıyor. Silinmiş ilk yanıtın kimliği ve puanı çıkarılıyor. Kalan yanıtların genel puanı gösteriliyor ve kapalı diziye yeni yanıt eklenemediği açıklanıyor.

270 test geçti. Sırada dizilerde baskıya önerme seçeneğinin tek yanıt ve bütün dizi ayrımını, yalnız ana katkı sahibinin yetkisini ve bildirim kaydını izole ortamda incele.
## 19 Aralık 2026 · Yanıt dizisini baskıya önerme

Ana katkı sahibi seçimleri kaydetmeden eklenecek ve geri çekilecek yanıt sayılarını ve bilgilendirilecek farklı üye sayısını görüyor. Kendi hesabı alıcı sayısına dahil değil. Başarılı işlem bilgisi dizi yenilendiğinde korunuyor. Dizi değişmiş veya ağ sonucu belirsizse yeni işlemden önce yalnız dizi yenilenebiliyor.

271 test ve izole önizleme veritabanı testi geçti. Yetkisiz işlem, tüm diziyi ve tek yanıtı seçme, öneriyi geri çekme ve bildirim sayıları örnek kayıtlarda doğrulandı. Dış bildirim gönderilmedi. Sırada yayıncı incelemesinde önerilen yanıtların sırasını ve medya başlıklarını kontrol et.
## 19 Aralık 2026 · Baskı incelemesinde önerilen yanıtlar

Önerilen diziler ilk yanıt tarihine, devamlar kendi tarihlerine göre sıralanır. Yönetim incelemesinde başlık, açıklama ve dil korunur. Ses ve görüntü yalnız oynatma izni olan test ortamında mevcut yanıt bağlantısıyla açılır. İnceleme sürümü medya veya başlık değiştiğinde yenilenir. Depolama adresi rapora eklenmez.

271 test ve 41 geçişle sıfırdan kurulum ve yükseltme yalıtılmış veritabanında geçti. Medya alanları deneme verisiyle kontrol edildi, uzaktaki depolama ve veritabanı değiştirilmedi. Sırada inceleme ekranında birden fazla dizinin görsel ayrımını ve yalnız devamı önerilen yanıtların bağlamını kontrol et.

## 19 Aralık 2026 · Baskı incelemesinde ayrı yanıt dizileri

Önerilen yanıtlar dizi başına ayrı kutularda, dizi numarası ve seçilen yanıt sayısıyla gösterilir. İlk yanıt seçilmediyse yalnız devamların önerildiği açıklanır. Seçilmemiş içerik çağrılmaz. Dizilerin ve devamların inceleme sırası korunur.

272 test geçti. Sırada kitap grubu ve etkinlik duyurularında oturumsuz okurun kullanıcı adlarını ve profil bağlantılarını göremediğini, üyenin ise kendi görünürlük tercihlerinin korunduğunu denetle.

## 19 Aralık 2026 · Kitap grubu ve duyuru gizliliği

Misafir akışında isimler sunucu yanıtında da maskeleniyor. Üye kimliği, profil bağlantısı ve profil puanı misafire iletilmiyor. Üyeler için yalnız görünürlüğü doğrulanmış Suhuf bağlantıları ekleniyor. Oturum uyuşmazsa akış gösterilmiyor ve önceki hesap adına gönderim engelleniyor. Pencere kapandığında eski mesaj listesi temizleniyor.

274 test geçti. Kapalı sayfa, profil bilgisine erişilememe ve kullanıcı değişikliği örnek verilerle denetlendi. Sırada etkinlik yanıtlarından geri dönünce önceki duyuru sayfasının ve kaydırma konumunun korunmasını ele al.

## 19 Aralık 2026 · Etkinlik yanıtlarından dönüş

Duyuru yanıtlarından dönen okur önceki liste sayfasına ve açtığı yanıt düğmesine geri gelir. Geç yüklenen görsellerin konum değişikliği ilk beş saniyede düzeltilir. Okur etkileşime başladığında bu düzeltme durur. Duyuru artık görünmüyorsa eski kaydırma konumu kullanılır. Yanıt sayfasında kaynak duyurunun yalnız kimliği ve başlığı tutulur.

275 test geçti. Sayfa geçmişi, yer değiştiren düğme, daralan pencere ve eksik duyuru örnek konumlarla sınandı. Sırada kitap sohbetinde mesaj veya etkinlik yazarken sekme değişiminde ve ağ hatasında taslakları korumayı denetle.

## 19 Aralık 2026 · Kitap grubu ve etkinlik taslakları

Sohbet, duyuru ve her etkinliğin yanıtı ayrı ayrı bellekte tutuluyor. Sekme ve geçmiş sayfası değişiminde, duyuru formunu kapatırken ve ağ hatalarında yazı ve seçilen görsel korunuyor. Başarılı gönderim yalnız ilgili taslağı temizliyor. Elle silme onay gerektiriyor. Sayfa yenilendiğinde taslaklar silinir, diske yazılmaz.

276 test geçti. Taslakların kitap, üye ve etkinlik ayrımı ve tek taslağın temizlenmesi örnek verilerle denetlendi. Sırada etkinlik zamanı girişinde saat dilimi, geçersiz tarih ve farklı ülkelerdeki okurlar için yerel gösterimi incele.

## 19 Aralık 2026 · Etkinliklerin yerel saati

Etkinliği oluşturan üye tarayıcısının saat dilimini ve etkinlik saatini onay öncesinde görüyor. Saatlerin ileri alındığı gün geçersiz zaman engelleniyor, geri alındığı gün iki kez gerçekleşen saat için fark seçiliyor. Etkinlik UTC olarak gönderiliyor ve okurun yerel saatiyle gösteriliyor. Tarihsiz duyuru seçeneği korundu.

278 test geçti. İstanbul, Berlin ve New York örnekleri, artık yıl ve saat değişimleri sınandı. Sırada 400 profil puanı eşiğini, duyuru oluşturma sırasında güncel hak kontrolünü ve sıfır puanla yanıt akışını denetle.

## 19 Aralık 2026 · Etkinlik yazarken profil puanı

Etkinlik formu açıkken profil puanı 400'ün altına düşerse taslak ve görsel korunuyor, gönderim duruyor. Üye eksik puanını görebiliyor ve güncel puanı yeniden isteyebiliyor. Sunucu hak değişikliği bildirdiğinde bakiye otomatik kontrol ediliyor. Sohbet ve etkinlik yanıtlarına puan eşiği uygulanmıyor.

279 test ve izole PGlite kurulumu geçti. 399, 400 ve geçersiz puan ile sıfır puanlı üyenin yanıt hakkı kontrol edildi. Sırada kitap sohbetinde yeni gelen mesajların uzun listede okuma konumunu etkilemesini incele.

## 19 Aralık 2026 · Sohbette okuma konumu

Kitap grubunda veya duyuru yanıtlarında okur aşağı kaymışken yeni mesaj gelirse mevcut sayfa korunur. Üstteki “Yeni mesajlar” düğmesi son akışa döner. Sabitlenen sayfa da sunucudan yeniden okunduğundan ad ve profil görünürlüğü değişiklikleri uygulanır. Önceki ilk ileti son 50 kayıtta bulunamazsa güncel liste kullanılır.

280 test geçti. 50 mesajlık sayfaya üç mesaj eklenmesi ve önceki ilk mesajın kaybolması sınandı. Sırada Suhuf sayfasında tekil gizlilik tercihlerinin sekmeler, öne çıkarılan gönderiler ve dış paylaşım bağlantılarında tutarlılığını kontrol et.

## 19 Aralık 2026 · Suhuf ziyaretçi görünümü

Sunucu artık ziyaretçiye göndermeden önce profil adresini ve görünür kayıtları yeniden denetliyor. Gizli katkının baskı sekmesindeki kopyası, sabitlenmiş taslaklar ve yalnız kaynak sekmesi için seçilen gönderilerin ana akış kopyaları ayıklanıyor. Paylaşım bağlantısı ve profil önizlemesi aynı görünürlük kuralını kullanıyor. 281 test geçti. Sırada tarayıcı geri dönüşlerinde güncel gizlilik ayarlarının korunması var.

## 19 Aralık 2026 · Suhuf sayfasına geri dönüş

Tarayıcı ziyaretçinin sayfasını geri dönüş için saklarken eski içerik temizleniyor. Geri dönüldüğünde görünürlük yeniden denetleniyor. Üyenin kendi düzenleme ekranı bu işlemin dışında kalıyor. Geri dönüş olaylarını taklit eden test dahil 282 test geçti. Sıradaki iş, cihazın paylaşım menüsü yoksa herkese açık Suhuf bağlantıları için doğrudan paylaşım seçenekleri sunmak.

## 19 Aralık 2026 · Suhuf paylaşım seçenekleri

Cihaz paylaşım menüsünü açamıyorsa ziyaretçi WhatsApp, Facebook, X, Telegram veya Gmail seçebiliyor. Bağlantı profil adresini ve varsa gönderinin sekme konumunu içeriyor. Tarayıcıdaki diğer adres bilgileri taşınmıyor. Korumalı önizlemeye erişim değişmedi. Gerçek gönderim yapılmadan 283 test geçti. Sırada stüdyoda çalışma süresi, uzatma ve yerel çalışma planının korunmasıyla ilgili eksikleri denetlemek var.

## 19 Aralık 2026 · Stüdyo ek süresi

On beş günlük planın bitiş saati ve beş günlük uzatmanın getireceği son tarih gösteriliyor. Yirminci günün sonunda artık süresi geçmiş bir uzatma kaydedilemiyor. Tıklama anında süre yeniden denetleniyor. Plan ve EPUB taslakları korunuyor. 284 test geçti. Sırada raftan kaldırılan baskıya ait planın başka kitap açmadan tamamlanabilmesini denetlemek var.

## 19 Aralık 2026 · Raftan kaldırılan baskının planı

Raf boşken de yayınevi kullanıcısı baskı kodunu görüp onaylayarak çalışma planını tamamlayabilir. İşlem yalnızca o planın süre kaydını kaldırır. Başka sekmede değişen plan, EPUB taslağı ve diğer hesapların kayıtları korunur. 285 test geçti. Sırada stüdyoda taslak ve sürüm geçmişiyle ilgili açık işlerin son denetimi var.

## 19 Aralık 2026 · Stüdyoda sekmeler arası sürüm geçmişi

Stüdyoya geri dönüldüğünde sürüm listesi yeniden okunuyor. Başka bir sekmede silinen açık sürüm masada tutuluyor ve kaydedilmemiş olarak işaretleniyor. Geciken liste yanıtları daha yeni bir kaydı geçersiz kılamıyor. 286 test geçti. Sırada onaylı kapsam ile önizlemede gerçekten açılabilen özelliklerin karşılaştırılması ve izole veritabanı gerektiren adımların belirlenmesi var.

## 19 Aralık 2026 · Önizleme rehberi ve kayıt kontrolleri

/tr/onizleme sayfasına Okur Alanı, örnek okuma ve yayıncı başvurusu bağlantıları eklendi. Yazılı katkılar, oy geçmişi, baskıdaki üye profilleri ve yayıncı işlemleri için altı eksik ayar gösteriliyor. Yapılandırma durumu oturum açılarak sınanmış işlem anlamına gelmez. 287 test ve bellek içindeki iki ayrı kurulum denemesi geçti. Sıfırdan ve yükseltilmiş şemalarda 20 eser, 22 baskı, arama, kitaplık, mühür, yorum ve oy denetlendi. Sırada korumalı önizleme için ayrı bir test projesi bulunup bulunmadığını ayarlara dokunmadan doğrulamak ve kalan kullanıcı kararlarını bildirmek var.

## 19 Aralık 2026 · Test ortamı kararı

Bağlı Supabase hesabında yalnız kevserapp var ve geliştirme dalı yok. Vercel ayar adlarında ayrı test projesi tanımı yok. Değerler açılmadı, bağlantı değiştirilmedi. Rehber eksik ve eşleşmeyen ortamları ayırıyor. Kabul belgesine güvenli geçiş adımları eklendi. 288 test geçti. İki test hesabıyla uçtan uca oturum, yetki ve kalıcı kayıt denemeleri için bağımsız Supabase projesi seçimi bekleniyor. Mevcut ortak veritabanı deneme amacıyla kullanılmayacak.

## 19 Aralık 2026 · Bağımsız önizleme bağlantısı

kevser-preview için ayrı şema, 20 eser ve 22 baskı hazırlandı. Deneme kayıtları geri alındı. Sunucu test dalında yalnız bu projenin adresi ve anahtarıyla çalışır. Derleme sırasında Devlet baskısının okunması denetlenir. 289 yerel test geçti. Sırada ayrı test hesapları ve ek özelliklerin denetlenmesi var. Üretim ayarlarını değiştirmeyin.

## 20 Aralık 2026 · Önizleme profili

Yeni önizleme profili oturum kimliğiyle eşleşiyor. Hesaptan ad ve e-posta aktarılmıyor. Aynı kimlikle tekrarlanan istekte ilk takma ad korunuyor. Eski kayıtlar değiştirilmedi. Bu işlem gerçek hesapların oturum açmasını engellemez. Yalnız test oturumları kullanılmalı. 290 test ve geri alınan çift kayıt denemesi geçti. Sırada ayrı VDS ile ortak örnek paketler ve bağımsız test oturumlarının denetimi var. Studio yanıtı beklenirken diğer site işleri sürecek.

## 20 Aralık 2026 · Suda Kalan Gök için çevrimdışı veri örneği

`node scripts/studioExample.mjs` ikinci ve üçüncü baskı için yapay seçimleri ve örnek dönüşleri gösterir. Deneme dosyası seçim JSON’unun UTF-8 kopyasıdır. Gerçek EPUB, kalıcı kuyruk, yayın veya Studio bağlantısı yoktur. `tests/studioExchange.test.mjs` sıra, hedef, izin, yayınevi, önceki baskı, yanlış sonuç ve değişmiş dosyayı sınar. 292 test geçti. Studio’dan yeni yanıt yok. Sırada test oturumları ile gerçek hesapların ayrımını, özellikle girişle otomatik çalışan işlemleri denetlemek var.

## 20 Aralık 2026 · Studio K02–K03 dosya doğrulama

`python scripts/checkStudioBundle.py <paket.zip>` iki gerçek deneme EPUB’unun ham dosya özetini, istek ve tekrar kimliklerini, metinleri, sırayı, 12. rubai dizinini ve dönüş bağlantısını doğruladı. Değiştirilmiş bölüm ve değiştirilmiş dosya reddedildi. EPUBCheck raporu Studio’dan geldi. Sitede EPUBCheck yeniden çalıştırılmadı. Canlı bağ kurulmadı. Sırada test oturumları ve otomatik kayıt işlemlerinin ayrımı var.

## 20 Aralık 2026 · Giriş ve deneme profili

Önizlemede giriş otomatik profil oluşturmaz. Profil sayfasındaki işlem oturum kimliğini ve takma ad kullanımını açıklar. Sunucu boş isteği ve hesap değişikliğinden sonra eski hesaptan gelen isteği reddeder. Önizleme profil sorgusu e-posta döndürmez. Bu adım tek başına hesabın deneme hesabı olduğunu kanıtlamaz. Gerçek hesap kullanılmadı. 293 test geçti. Sırada ayrı test oturumu doğrulanmadan diğer yazma yollarının çalışıp çalışmadığını denetlemek var.

## 20 Aralık 2026 · Deneme profili ve yazma işlemleri

Bağımsız önizlemede üye yazma istekleri için oturumla eşleşen, e-postasız deneme profili aranıyor. Profil oluşturma, salt okuma ve kendi doğrulaması olan IFTTT teslimi ayrı ele alınıyor. Profil sorgusu başarısızsa yazma duruyor. Bu kontrol deneme profili seçimini doğrular, kimlik hizmetindeki hesabın ayrı bir test hesabı olduğunu kanıtlamaz. 295 test geçti. Sırada profil ekranındaki mevcut kayıtların uygunluk bilgisiyle yazma denetiminin tutarlılığı ve ayrı oturum sınaması var.

## 20 Aralık 2026 · Profil durumu ve kayıt uygunluğu

Önizleme profil ekranı ve kayıt denetimi aynı oturum ve takma ad kuralını kullanıyor. E-posta içeren veya oturumla eşleşmeyen bir kayıtta deneme profili hazır görünmüyor. Eski profil korunuyor ve iletişim bilgileri istemciye gönderilmiyor. 296 test geçti. Ayrı gerçek oturum açılmadı. Sırada oy geçmişi ve yazılı katkı için deneme ortamındaki veri ve izin denetimleri var.

## 20 Aralık 2026 · Yazılı katkı ve günlük oy grafiği

Yalnız codex/secim-usulu-parsomen önizlemesinde KEVSER_WRITTEN_V2 ve KEVSER_VOTE_HISTORY açıldı. Ayrı test veritabanında mühürsüz gönderimin reddi, iki dildeki baskıya bağlı katkı ve 23 puanlık günlük kapanış denendi. İşlem geri alındı. 296 Node testi, writtenSections ve voteCandles geçti. Derlemede alanlar ve ilişki sorgusu veri çekmeden kontrol ediliyor. Gerçek hesap kullanılmadı. Sırada yanıt dizileri, öneri ve çarpansız yanıt oyları için aynı denetimler var.

## 20 Aralık 2026 · Yanıt dizisi, baskı önerisi ve yanıt oyu

Yalnız korumalı önizleme dalında KEVSER_REPLY_AUTHOR ve KEVSER_REPLY_VOTES açıldı. Ayrı test veritabanında yapay üyelerle iki tarafın diziyi sürdürebildiği, üçüncü kişinin reddedildiği, mühürlü üyenin 5 puanının yanıta 5 yansıdığı ve ana katkı sahibinin tek yanıtı seçebildiği doğrulandı. Bildirim satırı dahil işlem geri alındı. 296 test ve izole replyAuthor ile replyVote geçti. Derlemede yanıt alanları ve ilişki sorgusu satır çekmeden kontrol ediliyor. Sırada kendi içeriğini kaldırma ve bağlı yanıtların görünürlüğü var.

## 20 Aralık 2026 · Katkıyı ve yanıtı kaldırma

Korumalı dalda KEVSER_OWNER_REMOVAL açıldı. Silinen veya askıdaki ilk yanıtın sahibinin tartışmayı başlatan alanından görünmesi engellendi. Test veritabanındaki geri alınan denemede onaysız silme ve başkasının içeriğini kaldırma reddedildi. İlk yanıt kaldırıldığında iki devamı kaldı. Ana katkı kaldırıldığında bağlı yanıtlar geri çekildi ve diğer yanıt sahibine tek bildirim kaydı oluştu. İşlem geri alındı. 297 test geçti. Sırada kitap sohbeti ve etkinlik izinleri var.

## 20 Aralık 2026 · Kitap grubu ve etkinlikler

Yalnız korumalı dalda KEVSER_BOOK_ROOMS açıldı. Yapay üyelerle geri alınan işlemde 399 puanda duyuru reddedildi, 400 puanda açıldı. Sıfır puanlı üye sohbet mesajı ve etkinlik yanıtı yazabildi. Misafir *** gördü, üye yanıt sahibini görebildi. Görsel deposunun özel olduğu doğrulandı, dosya yüklenmedi. Geçersiz etkinlik kimliği, boş görsel ve hatalı bağlantı denetimleri eklendi. 297 test geçti. Sırada Suhuf görünürlüğü ve kitap grubundaki üye bağlantıları var.

## 20 Aralık 2026 · Suhuf oturumları ve görünürlük

Sadece korumalı dalda KEVSER_SUHUF açıldı. Özel sayfa okunurken, ayar, gönderi veya alıntı kaydedilirken oturum eşleşmesi kontrol ediliyor. Test veritabanındaki geri alınan denemede kapalı sayfa, gizli katkı, taslak ve kaldırılan sekmenin ziyaretçiye dönmediği doğrulandı. 297 test geçti. Kitap grubunda yalnız açık profillere bağlantı gösteriliyor. Dış aktarım kapalı. Sırada takip ve arkadaşlık işlemlerinin test hesaplarıyla sınanması var.

## 20 Aralık 2026 · Takip ve arkadaşlık

Ayrı kevser-preview veritabanında eksik olan reader_connections, reader_follows ve reader_relationship kuruldu. Yeni kurulum ve yükseltme betiklerine aynı tanım eklendi. Yalnız korumalı dalda KEVSER_READER_RELATIONS açıldı. Yapay iki üyeyle istek, gönderenin kendi isteğini kabul edememesi, alıcının ret ve kabulü, takipten çıkınca arkadaşlığın korunması sınandı. Örnek kayıtlar geri alındı. İki kurulum testi, readerRelations ve 297 test geçti. Sırada baskıdaki yazar ve çevirmen bilgileri ile açık Suhuf bağlantıları var.

## 20 Aralık 2026 · Baskıda doğrulanan üyeler

Yalnız kevser-preview veritabanına boş edition_member_credits tablosu eklendi. Korumalı dalda KEVSER_EDITION_CREDITS açıldı. Doğrulanmış yazar ve çevirmenin Suhuf bağlantısı sayfası açıksa gösteriliyor. Gizli sayfa için eski bağlantı da gösterilmiyor. İsim benzerliği üyelik sayılmıyor. Yapay ilişki geri alındı. Gerçek bir yazara veya çevirmene hesap atanmadı. 298 test, iki kurulum ve izole baskı testi geçti. Sırada profil sosyal listelerindeki Suhuf bağlantıları ve hesap geçişi denetimi var.

## 20 Aralık 2026 · Sosyal listelerden Suhuf’a geçiş

Gelen ve gönderilen isteklerde ve takiplerde yalnız sayfası açık üyelerin Suhuf bağlantısı gösterilir. Aynı isimde bir eser yazarına üye bağlantısı taşınmaz. İstemci listeyi gösterirken oturum sahibini kontrol ediyor, tarayıcı geçmişinden dönüşte yeniden yüklüyor. 299 test ve izole ilişki testi geçti. Test veritabanında yapay üyelerle deneme geri alındı. Gerçek oturum veya tarayıcı geçişi denenmedi. Sırada ses ve görüntü yanıtlarının gizlilik ve oturum denetimi var.

## 20 Aralık 2026 · Sesli ve görüntülü yanıtlar

Korumalı dalda KEVSER_REPLY_MEDIA açıldı. Yazılı ve dosyalı yanıtların oturum sahibi doğrulanıyor. Hesap veya yanıt hedefi değişirse form yeniden açılıyor. Özel deneme deposuna dosya yüklenmedi. Geri alınan işlemde yapay ses ve görüntü kayıtlarıyla yinelenen gönderim, ilk yanıt kaldırılınca devamın korunması ve ana katkı kaldırılınca yeni medya erişiminin durması doğrulandı. Önceden verilen geçici bağlantılar 120 saniyeye kadar geçerli kalabilir. 300 test geçti. Sırada ana katkıda medya gönderimi ve oturum geçişleri var.

## 20 Aralık 2026 · Ana medya katkısında hesap geçişi

Ana medya formu hesap veya baskı değiştiğinde sıfırlanıyor. Misafire giriş öncesi taslağını indirmesi hatırlatılıyor. Eksik, çift veya farklı hesap bilgisi depolamadan önce reddediliyor. Ayrı veritabanında yapay dosya kimlikleriyle mühür, aynı dosyanın tekrarı ve yazı, ses, görüntünün ortak üç hakkı sınandı. İşlem geri alındı, gerçek dosya gönderilmedi. 301 test geçti. Sırada yazılı katkı ve çeviri önerisinde hesap geçişi var.

## 20 Aralık 2026 · Yazı ve çeviri önerisinde oturum geçişi

Basit ve ayrıntılı yazı formuyla çeviri önerisinin hesap bilgisi, sunucudaki oturumla eşleştiriliyor. Hesap veya baskı değiştiğinde eski gönderimin geç gelen sonucu yeni yorum ya da çeviri formunu temizleyemiyor. 302 test ve yalıtılmış yazılı katkı testi geçti. Tarayıcıda gerçek hesap kullanılmadı. Sırada ana oy ile yanıt oyunda hesap değişimi ve bakiye denetimi var.

## 20 Aralık 2026 · Oylama penceresindeki ortak bakiye

Ana katkı ve yanıt oylarında tüm kitaplarda gün içinde kullanılan ve kalan puanlar iki satırda gösteriliyor. Sıfır yanıt puanı çizgiyle gösteriliyor. Her iki uç nokta da hesap eşleşmesini zaten doğruluyor. Ayrı test veritabanında mühürlü 20 puan ana katkıya 80 yansıdı. Yanıta +5 verilince olumlu bakiye 75 oldu. Yanıt oyu −8 olarak değiştirilince olumlu 80, olumsuz 92 kaldı. İşlem geri alındı. 303 test, replyVote ve voteCandles geçti. Sırada seçim sıralaması ve nitelikli katkı göstergesini birlikte doğrulamak var.

## 20 Aralık 2026 · Nitelikli katkı sayacı ve seçim sırası

Yanıt kaldırıldığında ve alt listedeki oylama tamamlandığında baskı sayacı da yenileniyor. Açıklamada değerlendirilecek sayının baskı eşiğine göre belirlendiği netleştirildi. Yalıtılmış denemede 90 katkıdan 41’i nitelik kazandığında 40 eşiğinde yine asıl puanla ilk 20 seçildi. İki yanıt geri çekilince 39 kaldı ve seçim durdu. 303 test ve seçim turları geçti. Sırada sonraki baskı için Studio paketine seçilen yanıtların sırasının ve izinlerinin aktarımını çevrimdışı doğrulamak var.

## 20 Aralık 2026 · Studio için yanıtlı taslak denemesi

Suda Kalan Gök için mevcut iki örneğin dışında replyExample() ile yapay bir metin dizisi sınandı. Yalnız test izni olan iki yanıt şerhin altında sırasıyla kalıyor. Eksik ilk yanıt, izni değişmiş kayıt, eski sürüm ve değişmiş sıra reddedildi. İzinler yapaydır, baskı önerisi tek başına izin sayılmadı. 304 test geçti. Yalnız yerel JSON denemesidir. EPUB üretilmedi. Studio’ya günlükte sıralı replies alanı soruldu. Bağımsız sonraki iş, Suhuf kaynak tercihlerinin üç kipini bağlantı açmadan sınamak.

## 20 Aralık 2026 · Suhuf sosyal hesap tercihleri

Dört kaynak ve üç tercih için etkileşimli örnek eklendi. Herkese açık işareti kaldırıldığında taslak, kaynak sekmesi gizlendiğinde ana akış dahil ziyaretçiye kapalı görünüm sınandı. Sahip ve ziyaretçi ayrımı test veritabanında yapay kayıtlarla denendi ve geri alındı. 305 test geçti. IFTTT bağlantısı kapalı, hesap bağlanmadı. Sırada kitaplıkta mühürle edinilmiş eserlerin Suhuf görünürlüğünün denetimi var.

## 20 Aralık 2026 · Suhuf kitaplık görünürlüğü

Kitaplığım sekmesinde sayfa sahibi mühürlü eser sayısını ve ayarlarına göre kaçının görünür olduğunu görebilir. Yalıtılmış iki kurulumda eser gizleme, sekme kapatma ve mühür doğrulamasının kaldırılması denendi. Ayrı test veritabanında ziyaretçiye mühür kodunun verilmediği ve gizlenen kitabın listeden çıktığı doğrulandı. Örnek işlem geri alındı. 305 test geçti. Sonraki iş, Eserlerim sekmesine doğrulanmış yazar ve çevirmen kayıtlarını gizlilik kurallarıyla bağlamak.

## 20 Aralık 2026 · Suhuf Eserlerim

Eserlerim, klasikler kataloğunda doğrulanmış yazar ve çevirmen kayıtlarını aynı eser kartında topluyor. Her rol doğru dil ve baskıya bağlanıyor. Kitaplık ve Eserlerim gizleme seçimleri bağımsız. Gizli eser, kapalı sekme ve uyuşmayan adlar için kontroller eklendi. Çevirmen eşlemesi katalogdaki bilinen İngilizce çevirilerle sınırlı. 306 test geçti. Deneme baskı bağlantısı geri alındı. Sırada kitabın farklı baskılarına ait katkıların mükerrer gösterim ve sıralama denetimi var.

## 20 Aralık 2026 · Baskılar arasında medya ve yanıt ayrımı

Baskı seçili kitap sayfalarında ses, görüntü ve görsel katkıları ile bu katkıların yanıtları yalnız kaynak baskıda listeleniyor. Tekrarlanan kimlikler sıralama korunarak ayıklanıyor. Yazıların açıkça bağlandığı baskılar ve kitap genelindeki seçim hesabı değişmedi. Ayrı test veritabanında yapay ses ve görüntü kayıtlarının baskısı doğrulandı ve işlem geri alındı. 307 test ve yazılı baskı bağlantısı denemesi geçti. Sırada farklı baskıya aynı dosya yeniden gönderildiğinde gösterilen uyarının denetimi var.

## 20 Aralık 2026 · Aynı medyanın farklı baskıya gönderilmesi

Aynı üye dosyayı başka bir baskıya tekrar gönderdiğinde katkının yalnız ilk baskı seçimi altında göründüğünü ve yeni hak kullanılmadığını öğreniyor. Taslak korunuyor. Eşzamanlı gönderimlerde sadece yeni yüklenen kopya temizleniyor. 308 test geçti. Ayrı deneme veritabanında Yunanca ve İngilizce baskılara aynı ses kaydı kimliğiyle yapılan denemede ilk kayıt ve baskı değişmedi. İşlem geri alındı. Sırada medya dosyasını açarken baskı ve görünürlük kontrollerinin denetimi var.

## 20 Aralık 2026 · Kitap sayfasında medya açma

Güncel katkı kartı ve büyütülmüş görünüm seçili baskıyı oynatma isteğine ekliyor. Sunucu etkin katkı, kitap ve dosya eşleşmesine ek olarak gönderilen baskıyı da doğruluyor. Farklı baskıda geçici bağlantı oluşturulmuyor. Kitap genelindeki arşiv ve inceleme akışları kendi denetimlerini koruyor. Bu kontrol baskı tutarlılığı içindir. 309 test geçti. Sırada oturum değişiminde açık medya ve katkı taslaklarının denetimi var.

## 20 Aralık 2026 · Studio ile çevrimdışı teslim denemesi

İlk baskının örnek seçim sürümü 1. Sonraki onay yayımlanmış sürümü izliyor. İşin hedefleri yenilemede korunuyor. Beş dakikada bir yenileme ve 15 dakika geçerlilik önerildi. Çeviride aynı teslim aynı onayı alıyor, silinen veya sürümü değişen kaynak reddediliyor. Bölüm kimliği iki farklı paket yoluyla denendi. scripts/studioDelivery.mjs yalnız bellekte çalışan örnektir. Kalıcı teslim ve gerçek bağlantı açılmadı. 313 test geçti. Studio günlüğüne yanıt verildi.

Oturum denetiminde medya taslağının üye, kitap ve baskı değişiminde sıfırlandığı ve kayıt bileşeni kapanırken iptal çağrısı yapıldığı koddan doğrulandı. Sırada oturum değişirken gecikmiş kamera izni ile eski kayıt sonuçlarının denetimi var.

## 20 Aralık 2026 · Oturum değişiminde kamera ve mikrofon

Katkı ve yanıt formlarında izin verildiği anda aygıtın kaydı tutuluyor. Önizleme ekrana gelmeden form kapansa bile girişler serbest bırakılıyor. Önceki oturumdan geç gelen iznin yeni kayda dokunmadığı ve form kapanırken mikrofonun tek kez durdurulduğu yapay aygıtlarla sınandı. Gerçek aygıt veya hesap kullanılmadı. 315 test geçti. Sırada yanıt gönderiminde oturum değişimi ve eski isteğin taslağa etkisinin denetimi var.

## 20 Aralık 2026 · Geç gelen yanıt onayları

Üye veya yanıt dizisi değişince form bekleyen metin ve medya isteğini tarayıcıda iptal ediyor. Önceki oturumun geç gelen cevabı yeni taslağı silemiyor. Başarılı HTTP sonucu, kayıt onayı ve dizi kimliği birlikte doğrulanıyor. Aynı formdan eşzamanlı ikinci gönderim önlendi. Tarayıcı iptali sunucuya ulaşmış kaydı geri almaz. 317 test geçti. Sonraki adım katkı gönderme ve tekrar deneme sırasında istemci işlem kimliklerinin korunmasını denetlemek.

## 20 Aralık 2026 · Yanıt sekmeleri arasında tekrar gönderim

Aynı formda yazı, ses ve görüntü için son gönderim kimlikleri ayrı tutuluyor. Onay kaybolursa başka sekmeye geçip geri dönen üye aynı içeriği aynı kimlikle tekrar deneyebiliyor. Metin, dosya, dil veya açıklama değişirse yeni işlem başlıyor. Form kapanınca bellek temizlenir. 319 test geçti. Ayrı test veritabanında aynı kimlikle iki yazılı yanıt tek kayıt bıraktı, aynı kimlikle dil değişimi reddedildi ve işlem geri alındı. Sırada kitap sohbeti ve etkinliklerde yinelenen gönderim denetimi var.

## 20 Aralık 2026 · Kitap sohbeti ve etkinliklerin tekrarı

Aynı açık formda değişmemiş sohbet, duyuru veya yanıt yeniden gönderilirse ilk kaydın kimliği dönüyor. Aynı işlem numarasıyla farklı içerik reddediliyor. Görselin aynı olduğu dosya özetiyle doğrulanıyor ve tekrarda yalnız yeni yüklenen kopya temizleniyor. Sayfa yenilenince taslak kimliği korunmaz. Yeni şema sadece ayrı önizleme veritabanına uygulandı. Yapay sohbet denemesi geri alındı. 319 test, 42 adımlı temiz kurulum ve yükseltme geçti. Görselli etkinlik ve 400 puan denetimi yerel veritabanında sınandı. Sırada etkinlik yanıtlarının görünürlüğü ve sayfalama sırasında taslakların korunması var.

## 20 Aralık 2026 · Duyuru yanıtları ve yarım bırakılan taslaklar

Yanıt ekranında duyurunun metni, görseli, saati, yeri ve bağlantısı açılabiliyor. Duyuru özetine üye kimliği taşınmıyor. Açık kitap sayfasında yarım kalan yanıt, ilgili duyuruda “Taslağa dön” ile gösteriliyor. Sekmeler ve geçmiş sayfaları arasında taslak korunuyor. 321 test geçti. Sonraki adım yoğun sohbetlerde bir yenileme aralığında 50 veya daha fazla mesaj geldiğinde okuma konumunu korumak.

## 20 Aralık 2026 · Yoğun sohbetlerde okuma konumu

Sohbette veya duyuru yanıtlarında aşağı kaydıran okurun önceki sayfası, 50 ve üzeri yeni mesajla görünümden çıksa bile ilk mesaj kimliğiyle yeniden bulunuyor. Yalnız ilgili kitap ve duyurunun kayıtları kullanılıyor. Yeni mesajlara geçiş düğmesi korunuyor. 322 test, 43 adımlı temiz kurulum ve yükseltme geçti. Ayrı önizleme veritabanında 170 yapay yanıtla 110 yeni mesaj sonrasında 60–11 aralığı ve misafirlerde ad gizleme doğrulandı. İşlem geri alındı. Sırada Suhuf gizliliğinin kitap sohbeti profil bağlantılarına yansımasını denetlemek var.

## 20 Aralık 2026 · Kitap grubunda Suhuf gizliliği

İlişki bilgisi yalnız okur bir üye adını açınca isteniyor. Sekmeye dönülünce sohbet yenileniyor. Profil gizlendiğinde yenilemeyle bağlantı kalkıyor. Liste doğrulanamazsa eski adlar ve profil bağlantıları gizleniyor, taslak korunuyor. Misafir, farklı oturum ve görünürlüğü değişen sayfa denemeleri dahil 323 test geçti. Sonraki iş Suhuf sayfasında gizli sekme ve tekil katkıların paylaşım bağlantılarındaki görünürlüğünü denetlemek.

## 20 Aralık 2026 · Suhuf bağlantıları ve gizlilik değişiklikleri

Aynı aktarımın Suhuf ve kaynak sekmesindeki kartları ayrı paylaşım menüleri kullanıyor. Ziyaretçi tarayıcı sekmesine dönünce görünürlük tekrar kontrol ediliyor. Sayfa gizlenmişse veya yüklenemezse eski içerik kaldırılıyor. Sahip düzenleyicisindeki kaydedilmemiş değişiklikler bu yenilemenin dışında. 325 test geçti. Sırada Suhuf alıntılarının kaynağı gizlendiğinde metin ve medya bağlantılarının denetimi var.

## 20 Aralık 2026 · Suhuf alıntılarının güncelliği

Alıntı içeren bir gönderi kaydedilince düzenleyici, kaynak metnini yeniden doğruluyor. Kaynak gizlenmiş veya sorgu başarısız olmuşsa eski metin gösterilmiyor. Üyenin yazısı korunuyor. Kaynak medyasına erişimin sayfa, sekme ve gönderi gizlendiğinde kapandığı yerel veritabanında sınandı. 326 test, temiz kurulum ve yükseltme geçti. Ayrı önizlemedeki yapay alıntı denemesi geri alındı. Sırada kaynağı kapanan yeni alıntılarda üyenin yazısını bağımsız taslak olarak koruma seçeneği var.

## 20 Aralık 2026 · Kaynağı kapanan alıntıda taslak seçeneği

Yeni alıntının kaynağı gizlendiğinde üye “Alıntı olmadan taslağa kaydet” ile kendi yazısını ve eklediği dosyayı saklayabilir. Kaynak kimliği, önizlemesi ve kaynak medyası aktarılmaz. Bu işlem yayımlama yapmaz. 327 test geçti. Önizleme veritabanında kapalı kaynağın reddi ve aynı gönderi kimliğiyle kaydedilen bağımsız taslağın ziyaretçiden gizlenmesi doğrulandı, işlem geri alındı. Sırada Suhuf dış kaynak tercihlerinde taslakların onay ve görünürlük geçişleri var.

## 20 Aralık 2026 · Suhuf aktarım tercihleri

Örnek gönderi üzerinden yalnız kaynakta gösterme, ana akışa da ekleme ve yeniden taslağa alma denenebiliyor. Gizlenen sekmeler örnekte de gizli kalıyor. Kaynak tercihleri ve onaylar formu açan üyeyle sınırlandı. Gerçek IFTTT bağlantısı kapalı kaldı. 329 test geçti. Sırada katalogda dil seçimleri ve baskı bağlantılarının kitaplıkla tutarlılığını doğrulamak var.

## 20 Aralık 2026 · Popüler kitaplarda baskı seçimi

Katalog kartı, örnek raf ve kitap sayfası yazar, eser ve dil adresini kullanıyor. Aynı adlı baskılar ayrı eklenip çıkarılabiliyor. Belirsiz olmayan eski Türkçe seçimler korunuyor. Seçilen dilin örneği yoksa başka dilin metni açılmıyor. Katalogdaki dört gerçek örnek hâlâ Türkçe. İngilizce ve aynı adlı ikinci yazar yapay testte denendi. 330 test geçti. Sırada Okur Alanı, katalog yönetimi ve taslaklarda sabit Türkçe baskı varsayımlarını denetlemek var.

## 20 Aralık 2026 · Popüler baskıların Okur Alanı ve taslak bağlantıları

Okur Alanı kartı ve katkı sayacı, kitap sayfası, yönetim listesi, yazı ve medya taslakları aynı baskı kimliğini kullanıyor. Katalogda dili belirtilmeyen eski dört örnek Türkçe kalıyor. Aynı eser adının farklı dildeki örnek baskısı da ayrı sayılıyor. 332 test geçti. Sırada katalogda yöneticiye ait fiyat ve kapak taslaklarının okuyucu görünümüne nasıl yansıdığının denetimi var.

## 20 Aralık 2026 · Kayıtlı kapak ve fiyatları rafta karşılaştırma

Yönetim panelinde üyenin tarayıcıda kaydettiği taslaklar Klasikler ve Popüler Kitaplar olarak sekizerli gösteriliyor. Her kartta mevcut görünümle karşılaştırma ve baskı düzenleyicisine dönüş var. Geçersiz fiyat ve kapaklar gösterilmiyor. Okur kataloğu ve satış fiyatları değişmedi. 334 test geçti. Sonraki adım katalog taslağı seçimi ile stüdyoda hazırlanan baskının kapak önizlemesini ve dosya uyumluluğunu denetlemek.

## 20 Aralık 2026 · Stüdyo kapağını katalogda karşılaştırma

Yönetici, stüdyo rafındaki ücretsiz yerel EPUB ile eşleşen baskının kapağını görüp yerel taslağında kullanabiliyor. Eser, dil ve kaynak eşleşmesi aranıyor. Özel depolama adresleri ve harici dosyalar bu alana taşınmıyor. Görsel açılmazsa önceki taslak korunuyor. Mevcut 20 kapak adı uyumlu. 335 test geçti. Gerçek yönetici hesabıyla işlem yapılmadı. Sırada stüdyoda dışarıdan açılan EPUB dosyalarının kapak önizlemesi ve düzenleme sonrası kapağın korunması var.

## 20 Aralık 2026 · EPUB çalışma masasında kapak

Stüdyo, EPUB içindeki kapak görselini kitap adının üstünde gösteriyor. EPUB 3 ve eski kapak tanımı destekleniyor. PNG, JPEG, GIF ve WebP için önizleme sınırı 8 MiB. Eksik, haricî veya desteklenmeyen kapaklar düzenlemeyi engellemiyor. 335 test geçti. Chrome’da yapay bir kitapla kapağın açıldığı, dışa aktarılan dosyada baytlarının korunduğu ve yeniden göründüğü doğrulandı. Sonraki iş içindekilerdeki bölüm bağlantılarını, özellikle aynı dosyada farklı başlıklara gidenleri sınamak.

## 20 Aralık 2026 · Stüdyoda bölüm içi başlıklar

İçindekiler aynı dosyada farklı başlıklara gidiyorsa çalışma masasında ilgili başlık seçilerek metnin bulunduğu sayfaya geçilebiliyor. Sayfa listesi ve yer işaretleri yerine asıl içindekiler kullanılıyor. Chrome’da örnek EPUB ile Türkçe karakterli hedef, boş bağlantı işareti, bozuk ve eksik hedefler, 24. paragraftan sonraki başlık ve düzenlemeden sonra bağlantıların korunması sınandı. 335 test geçti. Sonraki iş eski NCX içindekilerinde alt başlıkları ve içindekiler dosyası eksik kitaplardaki düzenleme akışını denetlemek.

## 20 Aralık 2026 · Eski içindekiler ve yardımcı araç denemesi

EPUB içindekileri okunamazsa stüdyo eski NCX başlıklarını, onlar da eksikse kitap sırasını kullanıyor. Eksik içindekilerin indirmede onarılmayacağı belirtiliyor. Chrome’da alt başlıklar, eksik dosya ve adsız bağlantı denendi. K01/K08 için hedef ve yol doğrulandı. K05 için iki dile ayrı örnek iş kimlikleri ortak günlüğe yazıldı. Yanlış dildeki iş kimliği ve eski kaynak reddedildi. Toplam 337 test geçti. Canlı aktarım yapılmadı. Sırada oturum değişiminde stüdyo taslaklarının hesaplar arasında görünmediğinin yeniden denetlenmesi var.

## 20 Aralık 2026 · Stüdyoda hesap değişimi

Yayıncı hesabı ile tarayıcı oturumu eşleşmediğinde plan kapansa da eski raf ve kişisel düzenleyici bağlantısı görünür kalabiliyordu. Artık doğrulama bitmeden çalışma masası açılmıyor. Hesap değiştiğinde yeni oturum için sunucu kontrolünü tekrarlayan yenileme düğmesi gösteriliyor. Plan, taslak ve bağlantı tek oturumdan belirleniyor. 338 test ve geçici Chrome profilinde örnek EPUB taslaklarının üye ayrımı geçti. Gerçek hesaba girilmedi. Sırada yayıncı başvurusunda ve şikâyet havuzunda oturum değişirken bekleyen işlemlerin denetimi var.

## 20 Aralık 2026 · Yayıncı başvurusu ve şikâyet oturumu

Başvuru, şikâyet listesi, yayıncı oyu ve itiraz kararı için formu açan hesap sunucudaki oturumla karşılaştırılıyor. Hesap değişmişse istek işlemden önce reddediliyor. Yönetim ve yayıncı panelleri ile inceleme penceresi hesap değişince eski seçimleri bırakıyor. Yetki kaynağı sunucudaki oturum. 339 test geçti. Gerçek başvuru, oy veya karar gönderilmedi. Sırada yönetici tarafındaki yayıncı başvuru listesi, sesli kabul kaydı ve karar formunun hesap değişimi denetimi var.

## 20 Aralık 2026 · Yayıncı başvurularını inceleyen yönetici

İki yönetim ekranında da başvuru listesi, sesli kabul ve karar istekleri ekranı açan hesapla sunucu oturumunu karşılaştırıyor. Hesap değiştiğinde önceki inceleme kapanıyor. Test veritabanından ayrılmış ortak önizlemelerde bu kayıtlara erişim engelleniyor. Örnek başvuru ekranı yerel kalıyor. 340 test ve beş başvuru yolunun sözdizimi kontrolü geçti. Gerçek başvuru veya kayıt açılmadı. Sırada yönetim panelinde sözleşme düzenlenirken oturumun ve metin sürümünün değişmesi var.

## 20 Aralık 2026 · Sözleşme sürümü ve yönetici oturumu

Eski yönetim ekranı önceki metni göndermediği için kaydetme başarısız oluyordu. İki ekran artık aynı önizleme ve taslak indirme seçeneklerini sunuyor. Düzenleyici, sözleşmeyi açarken ve kaydederken etkin yönetici hesabını denetliyor. Eski ekranda ayarlar açılmadan sözleşme istenmiyor. 340 test geçti. Yalıtılmış veritabanında hem yeni kurulum hem yükseltmede eski taslağın son metnin üzerine yazamadığı doğrulandı. Gerçek sözleşme değişmedi. Sırada yönetim ekranının itiraz ve şikâyet listelerinin açılışta otomatik sorgulanmasını ve hesap bağını incelemek var.

## 20 Aralık 2026 · Şikâyet ve itiraz sekmeleri

Yönetim paneli açılırken başvuru, şikâyet ve itiraz kayıtları otomatik istenmiyor. Başvuru hatasının görüntülenmesini engelleyen eksik durum tanımı düzeltildi. Kullanımdan kalkmış doğrudan şikâyet kararı düğmeleri kaldırıldı. İtiraz sekmesi bağlı şikâyeti ve gerekçesini aynı inceleme ekranında gösteriyor. Karar için ikinci onay gerekiyor. Eski itiraz listeleme yolu da hesap ve önizleme denetimine alındı. 341 test geçti. Gerçek kayıt okunmadı veya değiştirilmedi. Sırada yayıncı panelindeki inceleme ekranının aynı akışa uyumunu sınamak var.

## 20 Aralık 2026 · Yayıncı şikâyet havuzu

Yayıncı paneli ve stüdyo aynı inceleme ekranını kullanıyor. Şikâyetler havuz açıldığında yükleniyor. Yayıncı bütün kayıtlar, oy verebilecekleri ve daha önce oy verdikleri arasında geçiş yapabiliyor. Karar onaydan sonra gönderiliyor. Örnek stüdyo yalnız yerel denemeyi açıyor. 342 test geçti. Gerçek şikâyet veya oy kullanılmadı. Sonraki adım şikâyet medyasında inceleme yetkisinin oturum ve karar değişiminde yeniden kontrol edilmesi.

## 20 Aralık 2026 · Şikâyet medyasını yeniden açma

İnceleme kapatıldığında medya bileşeni kaldırılıyor. Yeniden açıldığında etkin hesapla ekranı açan hesap karşılaştırılıyor ve güncel rol ile karar yeniden kontrol ediliyor. Önceden verilmiş geçici bağlantının 120 saniyelik geçerliliği değişmedi. Örnek kayıtta yetki geri alınınca, yayıncı oy verince veya iki ret kararı çıkınca yeni bağlantı verilmedi. 343 test geçti. Gerçek dosya açılmadı. Sırada yanıt medyasının şikâyet ve itiraz sürecinde desteklenmesi için mevcut veri yapısının incelenmesi var.

## 20 Aralık 2026 · Sesli ve görüntülü yanıtların incelenmesi

Şikâyet havuzunda sesli ve görüntülü yanıtlar için mevcut inceleme oynatıcısı kullanılabiliyor. Listeye dosya kimliği eklenmedi. Geçici bağlantı yalnız oy verebilen yayıncı veya iki onayla askıya alınan yanıtın açık itirazını inceleyen yönetici için üretiliyor. 344 test geçti. Yanlış yanıt, kapalı özellik, yetkisiz hesap ve karara bağlanmış itiraz yapay verilerle sınandı. Gerçek depolamaya erişilmedi. Sırada üyelerin kendi şikâyet ve itiraz formlarında oturum ve süre denetimi var.

## 20 Aralık 2026 · Okurun şikâyet ve itirazı

Şikâyet ve itirazda etkin hesap ile açık formun hesabı karşılaştırılıyor. Yalnız bir katkı veya bir yanıt seçilebiliyor. Hesap ya da baskı değiştiğinde önceki isteğin sonucu yeni ekrana taşınmıyor. Şikâyet kaydının tamamı tarayıcıya geri gönderilmiyor. İkinci ayrı yayıncı onayından 24 saat sonra itirazın kapanması dahil 345 test geçti. Gerçek kayıt oluşturulmadı. Sırada askıya alınan yanıtların itiraz süresini ve gönderilmiş itiraz durumunu ana katkılardaki gibi göstermek var.

## 20 Aralık 2026 · Askıya alınan yanıtta itiraz durumu

Yanıt sahibi son başvuru saatini Türkiye saatiyle ve itirazının durumunu görüyor. Gönderilmiş itiraz tekrar istenmiyor. Süre ikinci ayrı yayıncının onayından 24 saat sonra doluyor. Sorgu başarısız olursa durum yeniden yüklenebiliyor. Tarayıcıya inceleyen kişilerin oyları veya itiraz gerekçesi gönderilmiyor. 346 test geçti. Sırada yeni kart görünümündeki askıya alınan yanıtların sahibine ulaşmasını ve puan hesabının dışında kalmasını doğrulamak var.

## 20 Aralık 2026 · Kitap sayfasında kişisel itiraz listesi

Katkı kartlarının altında sadece ilgili üyeye görünen “Askıya alınan yanıtlarım” bölümü eklendi. Yanıt dizisinin içindeki askıya alınan iletiler de burada itiraz durumuyla birlikte görünüyor. Tekrarlanan kayıtlar bir kez gösteriliyor. Örnek veride başka üyenin yanıtı görünmedi ve askıdaki puanlar etkin yanıtların toplamına katılmadı. 347 test geçti. Sırada şikâyet ve itiraz işlemlerinin büyütülmüş katkı ve yanıt kartlarından erişilebilirliğini incelemek var.

## 20 Aralık 2026 · Büyütülmüş kartta şikâyet

Giriş yapan okur, başka bir üyenin katkısını, yanıtını veya yanıt dizisindeki tek bir iletiyi büyütülmüş görünümden çıkmadan şikâyet edebilir. Gerekçe isteğe bağlı. Gönderim öncesinde etkin kayıt denetleniyor. Askıdaki yanıtlar için itiraz bağlantısı kişisel listede kalıyor. 348 test geçti. Son form düzenlemesinden sonra yedi ilgili test tekrar geçti. Gerçek şikâyet gönderilmedi. Sırada aynı kayda yinelenen şikâyetlerin iki yayıncı kuralı ve itiraz süresine etkisini incelemek var.

## 20 Aralık 2026 · Aynı şikâyetin yeniden gönderilmesi

Aynı açık kitap ekranında, aynı üyeden aynı hedef ve gerekçeyle yinelenen gönderim önceki kayıt numarasını kullanıyor. Bağlantı koptuktan sonra tekrar denendiğinde ikinci kayıt oluşturulmuyor. Sayfa yenilendiğinde bu eşleme sıfırlanıyor. Ayrı şikâyetlerdeki tekil oyların birleşmediği ve itiraz süresinin uzamadığı doğrulandı. 350 test ve yalıtılmış yeni kurulum ile yükseltme denemeleri geçti. Sonraki adım yeni kartlarda ana katkının askıya alınmasıyla ilişkili yanıtların ve puanların görünürlüğünü denetlemek.

## 20 Aralık 2026 · Açık kartta güncel görünürlük

Katkılar yeniden yüklendiğinde büyütülmüş kart, ayrıntılar ve baskı listesi artık eski metni göstermiyor. Ana katkı askıya alındığında ona bağlı diziler ve yanıt puanları görünümden çıkarılıyor. İtiraz kabul edilip kayıt yeniden yüklendiğinde güncel puan kullanılıyor. Bu denetim veri yenilendiğinde çalışıyor. 351 test geçti. Sonraki adım kitap sayfasına geri dönüldüğünde açık kartların ve yanıtların güncellenmesini, taslaklara dokunmadan sınamak.

## 20 Aralık 2026 · Kitap sekmesine dönüş

Sekme görünür olduğunda veya tarayıcı geri dönüşte sayfayı belleğinden açtığında katkılarla yanıtlar yeniden isteniyor. Bu işlem taslak alanlarını sıfırlamıyor. Aynı dönüşte gelen iki tarayıcı olayı birleştiriliyor. Hesap ve baskı değişiminde eski isteklerin yanıtları yok sayılıyor. 352 test geçti. Tarayıcı olayları yapay olarak sınandı. Sırada puan ve seçim ilerlemesi göstergelerinin katkı sayısı sabitken de yenilenmesini doğrulamak var.

## 20 Aralık 2026 · Kitaba dönüşte seçim göstergesi

Kitap sekmesine geri dönüldüğünde toplam katkı sayısı değişmemiş olsa da nitelikli katkı sayısı ve baskı eşiği tekrar alınıyor. Geciken eski sonuçlar yeni sayıyı değiştirmiyor. 90 katkıdan 39 yerine 40 tanesinin eşiği geçtiği yapay örnek, toplam 353 test ve iki yalıtılmış seçim denemesi geçti. Sonraki adım popüler kitaplarda baskı ilerlemesi ve örnek verilerin gerçek seçim kayıtlarından ayrımını kontrol etmek.

## 20 Aralık 2026 · Popüler kitaplarda seçim örneği

Örnek kitabın 2. baskı kapağı açılınca 90 katkıdan kaçının puan eşiğini geçtiği kaydırıcıyla denenebiliyor. 39’dan 40’a geçildiğinde seçim başlıyor. 41 ve üzerinde de değerlendirme sayısı 20 kalıyor. Örnek sayılar ve üyenin deneme notları ayrı tutuluyor. Gerçek seçim kayıtlarına yazılmıyor. 354 test geçti. Sırada popüler örneklerde kitap sohbeti ve etkinlik akışının test verisinden ayrımını kontrol etmek var.

## 20 Aralık 2026 · Örnek kitap sohbeti

Popüler kitap örneklerinde sohbet ve etkinlik yanıtları yalnız açık sayfada tutuluyor. Oda sunucusuna istek yapılmıyor. Misafir adları maskeli görüyor. Giriş yapan üye örnek profil puanı sıfırken duyuruya yanıt verebiliyor ve etkinlik açmayı denerse 400 puan koşulunu görüyor. 355 test geçti. Sırada örnek yazı katkılarında uzun metin ve önizleme sayfalamasını incelemek var.

## 20 Aralık 2026 · Uzun örnek katkılar

Popüler kitapların örnek yorum ve çeviri alanında 5.000 karakter sınırı kaldırıldı. Önizleme her 180 kelimede yeni sayfaya geçiyor. Önizleme ve kayıtlar kitap, baskı dili ve oturuma göre ayrılıyor. Sekme depolama alanı dolduğunda eski kayıt korunuyor ve yeni metin formda kalıyor. 356 test geçti. Sırada aynı sayfadaki iki katkı formunun işlevlerini ve örnek yazıların kartlara yansımasını karşılaştırmak var.

## 20 Aralık 2026 · Örnek katkı kartları ve Studio K05

Popüler kitaplarda ayrıntılı form taslak hazırlıyor, kısa form sekmedeki örnek kartı oluşturuyor. Kısa formda 60 karakterlik başlık ve 140 karakterlik açıklama eklenebiliyor. Bölüm, tür ve tam metin büyütülmüş görünümde korunuyor. Önceki kayıtlar okunabiliyor. Studio ile ikinci kaynak sürümünün iki dilde çevrimdışı teslim kimlikleri paylaşıldı. Geciken eski sonuçlar, tekrar ve çakışma denendi. 358 test geçti. Sırada iki formun amacını arayüzde ayırmak ve ayrıntılı taslağın güvenli şekilde örnek kart olarak denenmesini sağlamak var.

## 20 Aralık 2026 · Gönderim öncesi kart görünümü

Yazılı taslağı inceleyen üye kart görünümünü deneyip tam metinde kaldığı sayfaya dönebiliyor. Kart başlığı ve alıntısı okur kartıyla aynı şekilde hazırlanıyor. Kartı denemek kayıt oluşturmaz. Popüler kitaplarda hızlı kart ile ayrıntılı taslağın farkı açıklandı. 359 test geçti. Sırada misafirlerin ayrıntılı formdaki yerel önizlemesini ve oturum açılmadan gösterilen kayıt seçeneklerini denetlemek var.

## 20 Aralık 2026 · Misafir kartı ve gönderim denetimi

Misafir, yazı kartını ve sayfalı metni kaydetmeden deneyebiliyor. Giriş öncesinde metni ve medya dosyasını indirme hatırlatması gösteriliyor. Kayıtlı sürümleri okuma ve değiştirme araçları üyeye ayrıldı. Gönderim öncesinde incelemeyi açan üye ile baskı yeniden karşılaştırılıyor. 359 test ve form betiğinin sözdizimi denetimi geçti. Sırada taslak formunun tarayıcıda geri dönme ve üye değiştirme durumlarındaki davranışını kontrol etmek var.

## 20 Aralık 2026 · Taslakta kamera ve mikrofonun kapanması

Kitap sayfasından ayrılınca ya da katkı formu gizlenince açık kayıt durduruluyor. Kapanan formun gecikmiş cihaz izni yeni kaydın yerini alamıyor. Form, gizlenme mesajını yalnız aynı kaynaktaki kendi üst sayfasından kabul ediyor. Üye veya baskı değişiminde form yeniden kuruluyor. Sahte cihazlarla geciken izin, art arda iki kapanış ve farklı kaynaktan mesaj sınandı. 359 test geçti. Fiziksel cihaz kullanılmadı. Sırada geri dönüşte kayıtlı taslak listesinin güncellenmesi ve mevcut yazının korunması var.

## 20 Aralık 2026 · Taslak listesini yenileme

Tarayıcı önceki sayfayı belleğinden açtığında veya aynı üye başka sekmede aynı baskının yazı sürümlerini değiştirdiğinde yalnız sürüm listesi yenileniyor. Açık metin korunuyor. Seçili sürüm kaldırılırsa başka sürüm otomatik açılmıyor. Misafir, başka üye ve farklı baskı olaylarıyla birlikte bu davranışlar yapay tarayıcı olaylarıyla sınandı. 359 test ve formun sözdizimi kontrolü geçti. Sırada medya taslağının başka sekmedeki değişikliklerini açma ve silme sırasında doğrulamak var.

## 20 Aralık 2026 · Medya taslağını seçilen sürümle açma

Başka sekmede değişen medya taslağı eski seçimle açıldığında yeni dosya forma aktarılmıyor. Güncel dosya adı gösteriliyor ve okurun yeniden açması gerekiyor. İndirme de aynı sürüm denetimini kullanıyor. Chrome’da geçici profilde sunum ve ses dosyalarıyla eski sürümü açma, silme, indirme, doğru sürümü geri alma ve üye ayrımı sınandı. Tarayıcı testi ve 359 test geçti. Sırada kayıtlı sürümlere profilden dönüş ve yazı kartı önizlemesini aynı tarayıcı denemesine eklemek var.

## 20 Aralık 2026 · Yazı sürümleri ve misafir kontrolü

Yerel Chrome denemesi, katkı formunun ürettiği yazı verisini kart ve sayfalama işlevleriyle de sınıyor. 3.600 kelimelik metin 20 sayfada eksiksiz kaldı. Profil bağlantısından seçilen sürüm liste yenilenince korundu. İkinci sürüm onayla açıldı. Misafir formunda üyenin kayıtları görünmedi ve misafir önizlemesi sürüm eklemedi. Geçici profil ve yapay oturum kullanıldı. 359 test ve Chrome denemesi geçti. Sırada stüdyonun yerel kitap taslaklarında oturum ve sürüm ayrımının tarayıcı denetimi var.

## 20 Aralık 2026 · Stüdyoda son EPUB sürümü

Aynı anda kaydedilen veya cihaz saati geri alındıktan sonra oluşturulan sürümler artık üye bazında kayıt sırasıyla karşılaştırılıyor. Liste, son sürüm etiketi ve kitap açılışı aynı sıralamayı kullanıyor. Eski kopyalar kendi aralarında tarihe göre sıralanıyor. Chrome’da yapay EPUB ile eşzamanlı kayıt, silme, geri açma, dışa aktarma, üye ve baskı ayrımı geçti. 360 test geçti. Sırada katalog tarayıcı denemesi ve yönetici taslaklarının görünürlük kontrolü var.

## 20 Aralık 2026 · Katalog taslaklarında oturum değişimi

Yönetici paneli oturum değiştiğinde önceki formu kaldırıyor ve yeni oturum için katalog yetkisini tekrar sorguluyor. Tarayıcı belleğinden dönüldüğünde taslaklar ve açık sürüm yeniden kontrol ediliyor. Chrome’da örnek hesaplarla kapak ve fiyat ayrımı, mevcut kataloğun korunması, eşzamanlı değişiklikler ve geri dönüş olayları sınandı. Gerçek yönetici hesabı kullanılmadı. 360 test geçti. Sırada özgün ve çeviri baskılarında ücretsiz kitap ve fiyat kurallarını katalog, kitap sayfası ve kitaplık arasında karşılaştırmak var.

## 20 Aralık 2026 · Klasiklerde fiyat ve indirme gösterimi

Katalog kartları ile kitap sayfası kitaplığın fiyat denetimini kullanıyor. Fiyatı eksik baskı ücretsiz görünmüyor. Eski fiyat yerine yenileme uyarısı çıkıyor. Doğrudan EPUB indirme bağlantısı yalnız doğrulanmış sıfır fiyatlı katalog baskılarında gösteriliyor. Edinilen baskıların okuma hakkı korunuyor. 361 test geçti. Sırada popüler kitaplar için kitaplığa ekleme, bekletme ve profil bağlantılarını aynı ölçütlerle denetlemek var.

## 20 Aralık 2026 · Popüler kitapların örnek fiyatları

Katalog, kitap sayfası ve profildeki örnek kitaplık aynı fiyat denetimini kullanıyor. Ücretsiz ve bekleyen kitapların yanında fiyatı doğrulanamayanlar ayrı gösteriliyor. Bu baskılar yeni seçime ve örnek toplama alınmıyor, raftan çıkarılabiliyor. Toplam kuruş üzerinden hesaplanıyor. Ödeme yapılmadı. 362 test geçti. Sırada aynı adı taşıyan farklı yazarların örnek okuma metinlerinin ve ayraçlarının karışmamasını denetlemek var.

## 20 Aralık 2026 · Örnek metin ve ayraç ayrımı

Popüler kitapların örnek metinleri ve okuma konumları artık yazar, eser ve dil içeren tam kitap yoluyla eşleşiyor. İlk dört Türkçe kitabın eski ayraçları yalnız kendi baskılarında kullanılabiliyor. Aynı isimli ikinci yazar, İngilizce baskı ve ayrı üye denemeleriyle 363 test geçti. Sırada ana seçim kurallarını, yönetici eşiklerini ve seçim belgesini son kullanıcı kararlarıyla yeniden karşılaştırmak var.

## 20 Aralık 2026 · Seçim koşullarını örneklerle sınama

Deneme yönetim ekranı seçim kayıtlarını sorgulamak yerine 90 yapay katkının bulunduğu oy denemesine yönlendiriyor. Asıl ve genel puan eşikleri burada geçici değiştirilebiliyor. 200 veya 300 puanla adaylık, 40 nitelikli katkıda yalnız asıl puanla ilk 20 ve eşitlikte yeninin önceliği belgeyle karşılaştırıldı. 364 test ve iki yalıtılmış seçim denemesi geçti. Kalıcı ayarlar değiştirilmedi. Sırada yönetici onayının oturum yenilenince korunmaması ve güncel olmayan seçim listesinin reddi var.

## 20 Aralık 2026 · Seçim onayının oturuma bağlanması

Seçim listesi, eşik güncellemesi ve baskı kaydında yönetici yetkisinin yanında açık oturum eşleşmesi de aranıyor. Sekme gizlenince onay kaldırılıyor. Tarayıcı belleğinden dönüşte kayıtlı ayarlar ve adaylar yeniden yükleniyor. Kaydedilmemiş eşik değişiklikleri geri dönüşte sıfırlanıyor. 365 test ve eski listeyle kayıt girişiminin reddini içeren iki yalıtılmış seçim denemesi geçti. Gerçek yönetici hesabıyla işlem yapılmadı. Sırada bekleyen eşik düzenlemelerini geri dönüşte silmeden güncel ayarlarla karşılaştırmak var.

## 20 Aralık 2026 · Yönetici eşiklerinde çakışma denetimi

Eser değiştirildiğinde, sayfa tarayıcı belleğinden açıldığında veya eski sürümle kaydetme reddedildiğinde aynı oturumdaki düzenlemeler korunuyor. Değiştirilmemiş alanlar güncelleniyor. Aynı alan başka yerde değiştiyse kayıtlı değerle taslak yan yana gösteriliyor. Her çakışma çözülmeden kaydetme düğmesi açılmıyor. Taslak yalnız bileşen belleğinde, oturum değişince temizleniyor. 366 test ve iki yalıtılmış seçim denemesi geçti. Sırada seçimde önerilen yanıtların ve silinmiş içeriklerin paketlemedeki durumunu karşılaştırmak var.

## 20 Aralık 2026 · Önerilen yanıtların güncelliği

İlk yanıt geri çekilince veya askıya alınınca dizi, devam iletisi aynı duruma gelince yalnız o ileti inceleme listesinden çıktı. Önceki listeyle baskı kaydı reddedildi. Dört işlem de yalıtılmış veritabanında geri alındı. Suda Kalan Gök çevrimdışı denemesinde izin olsa bile geri çekilmiş, askıdaki veya önerisi kaldırılan yanıt eski paketi geçersiz kılıyor. Gerçek aktarım yapılmadı. 367 test ile temiz kurulum ve yükseltme sınamaları geçti. Sırada yalnız devamı önerilmiş bir yanıt dizisinin kök metin aktarılmadan nasıl işleneceğini Studio sözleşmesiyle karşılaştırmak var.

## 20 Aralık 2026 · Tek başına seçilen devam yanıtı

İlk yanıt görünür durumda olsa da yazar yalnız devamını önerebiliyor. Geri alınan seçim denemesinde sadece devam yanıtı seçildi ve seçim sürümü değişti. Suda Kalan Gök için hazırlanan çevrimdışı v3 örneğinde ilk yanıtın kimliği, metni ve yazarı pakete girmiyor. Studio’ya bu öneri soruldu. v2 değişmedi. Gerçek bağlantı kurulmadı. 368 test, temiz kurulum ve yükseltme sınamaları geçti. Sırada kitap sohbeti ve etkinliklerde oturum değiştiğinde önceki üyenin bilgilerinin ve taslaklarının korunmasını sınamak var.

## 20 Aralık 2026 · Kitap grubunda oturum kontrolü

Kitap grubu kapandığında veya sekme gizlendiğinde önceki adlar, puan ve form ekrandan kalkıyor. Geri dönüldüğünde güncel oturum doğrulanana kadar gönderim kapalı. Eski sorgudan geç gelen sonuç dikkate alınmıyor. Bağlantı hatasında yeniden deneme var. Taslaklar aynı üyenin açık kitap sayfasında bellekte kalıyor. Sohbet, duyuru ve yanıt için görünürlük ve hesap ayrımı dahil 370 test geçti. Gerçek hesapla işlem yapılmadı. Sırada görünürlük değişiminde sohbetin kaydırma konumunun ve geçmişte okunan iletinin korunmasını sınamak var.

## 20 Aralık 2026 · Kitap grubuna aynı satırdan dönüş

Sekme gizlenince görünen ilk iletinin kimliği ve ekrandaki yeri bellekte tutuluyor. Yeniden doğrulama sonrası liste bu konuma dönüyor. Geç açılan duyuru görselleri yer değiştirirse konum okur etkileşimine kadar en fazla beş saniye düzeltiliyor. Duyuru yanıtlarından dönüşte bekleyen yeni kayıtlar varsa eski sayfa sınırı da korunuyor. 371 test geçti. Son düzenlemenin ardından 14 oda testi tekrar geçti. Tarayıcıda gerçek hesap kullanılmadı. Sırada sohbet ve etkinliklerde dosya yüklemesinin yinelenen gönderimlerle ilişkisini denetlemek var.

## 20 Aralık 2026 · Görselli duyuruyu yeniden gönderme

Duyuru kaydedilmişse aynı üyenin aynı isteği yeniden denemesi görseli depoya tekrar yazmıyor. Veritabanı içerik ve görsel eşleşmesini denetliyor. Değişmiş görsel reddedildi ve ilk kayıt korundu. Eşzamanlı ikinci yüklemede yalnız fazladan oluşan kopya temizleniyor. Kayıt sonucu belirsizse görsel silinmiyor, bu durumda sahipsiz dosya kalabilir. 374 test, temiz kurulum ve yükseltme geçti. Depolama taklidi ve yalıtılmış veritabanı kullanıldı. Sırada Suhuf görünürlüğü değiştiğinde kitap grubundaki kişi menüsü ve profil bağlantılarının güncellenmesini denetlemek var.

## 21 Aralık 2026 · Sohbetten Suhuf’a geçiş ve Studio seçimleri

Kitap grubundan Suhuf’a giderken güncel oturum, ileti, sahibi ve açık profil adresi yeniden doğrulanıyor. Gizlenmiş veya başkasına geçmiş eski adres açılmıyor. Studio tek devam yanıtı ve K05 v2 örneklerini doğruladı. Site tarafında ilk yanıtın çekilmesi veya askıya alınması halinde iki bağlı seçimin geç teslimlerini engelleyen çevrimdışı örnek sınandı. Studio’ya selection.suspended önerisi iletildi. 377 test geçti. Kalıcı aktarım yok. Sonraki iş, kayıtlı baskı seçiminde kök yanıtın bağının ne kadar süre korunabildiğini yalıtılmış veritabanında incelemek.

## 21 Aralık 2026 · Seçim sırasında yanıt bağlarının korunması

Önceki kayıt işlemi ana katkıyı ve puanını saklıyordu. Ayrı bir iç tabloda aynı inceleme sürümü ile önerilen yanıt ve kök kimliklerini tutan değişiklik hazırlandı. Bu tabloda metin, kullanıcı adı veya dosya yolu yok. Geçmiş baskılarda eksik kayıt bilinmiyor anlamına gelir. Boş dizi ise o seçimde önerilen yanıt olmadığını gösterir. Bu kayıt yayımlama izni vermez.

Yalıtılmış denemede yalnız devam yanıtını seçtikten sonra ilk yanıtı geri çektik. Her iki kimlikten de aynı seçim bulundu. İşlem geri alındı. Misafir ve üye rollerine tablo kapalı. 377 test, 44 adımlı temiz kurulum ve yükseltme geçti. Uzak test veritabanına henüz uygulanmadı. Sırada uzak önizlemedeki kayıt işlevinin bu değişiklikle uyumunu ve erişim sınırlarını gerçek kayıt okumadan doğrulamak var.

## 21 Aralık 2026 · Bağlı seçimlerin önizleme kaydı

Kevser önizlemesindeki inceleme ve kayıt işlevleri önceki sürümle eşleşti. Yeni seçimlerin yanıt bağlarını saklayan değişiklik yalnız kevser-preview veritabanına uygulandı. İşlev gövdesi ve tablo yetkileri şema bilgileri üzerinden doğrulandı. Misafir ve üyeler tabloya doğrudan erişemiyor. Sunucu yalnız okuyup ekleyebiliyor. Önceki seçimlere veri eklenmedi. Gerçek kayıtlara ve üretime dokunulmadı.

377 test, 44 adımlı temiz kurulum ve yükseltme sınamaları geçti. Sırada yapay seçim kayıtlarından Studio için etkilenen seçimleri bulmak, geçmişte kaynak kaydı olmayan seçimleri incelemeye ayırmak ve yayıncılar arası ayrımı sınamak var. Gerçek iletim kapalı.

## 21 Aralık 2026 · Geri çekilen yanıtın etkilediği seçimler

Çevrimdışı denemede kayıtlı 20 katkıyı yanıt bağlarıyla birlikte okuduk. Tek başına seçilmiş devam yanıtının ilk iletisi geri çekildiğinde ilgili seçimi bulduk. Yayınevi, eser veya çeviri farklıysa o seçimin kimliği çıkışa girmiyor. Eksik kayıt, tutarsız sürüm veya eksik sıra sayısı iç incelemeye ayrılıyor. Doğrulanmış boş yanıt dizisi geçerli. Bildirim örneğinde yalnız olay türü ve etkilenen seçim kimlikleri var. Denemede yayınevi ve çeviri kimlikleri yapaydı. Gerçek bildirim veya aktarım yapılmadı.

379 test, 44 adımlı temiz kurulum ve yükseltme geçti. Sırada seçim yönetiminde yöneticinin önerilen devam yanıtını tek başına gördüğünde ilk yanıtın baskıya alınmadığını ayırt edebilmesini denetlemek var.

## 21 Aralık 2026 · Yönetimde devam yanıtlarını inceleme

İlk yanıtın önerilmediği bilgisi daha önce yalnız katkı açıldığında görünüyordu. Artık kapalı satırda da uyarı var. Toplu özette önerilen yanıtların sayısı, ilk yanıtı önerilmeyen devamların sayısı ve ilgili katkıyı açan düğmeler yer alıyor. Öneriler ana katkı sayısını ve sıralamasını değiştirmiyor. İzin ile öneri ayrımı ekranda açıklandı. 380 test geçti. Sırada seçim yönetiminde başka eser açıldığında önceki eserin açık satır ve onay durumunun temizlendiğini doğrulamak var.

## 21 Aralık 2026 · Eser değişiminde baskı onayı

Onay yalnızca incelenen liste için geçerli. Eser değiştirildiğinde eski liste hemen kaldırılıyor ve panel kapanınca onay temizleniyor. Farklı bir kitaba ait yanıt, eksik liste veya sürümü bulunmayan seçim kaydedilemiyor. Katkı satırları kitap, baskı ve seçim sürümü değiştiğinde yeniden oluşturuluyor. 381 test, temiz kurulum ve yükseltme geçti. Yalıtılmış 40 adaylı örnekte 20 katkılık seçim doğru eser için doğrulandı. Sırada yönetim ekranında açılmayan veya kaldırılmış bir kitabın tekrar deneme döngüsünden çıkabilmesini sağlamak var.

## 21 Aralık 2026 · Seçim listesi yüklenemediğinde eser değiştirme

Yönetici kaldırılan bir kitabın yerine başka bir eser seçebiliyor. Bir kitabın incelemesi geçici olarak yüklenemediğinde eser seçici açık kalıyor. Eksik liste onaylanamıyor. Boş katalog, kaldırılan eser ve geçici hata farklı açıklamalarla gösteriliyor. 383 test geçti. Sırada önizlemenin ana akışlarını son kullanıcı kararlarıyla topluca karşılaştırmak, gerçek bağlantı gerektirmeden yapılabilecek eksikleri ve karar bekleyen konuları ayırmak var.

## 21 Aralık 2026 · Önizleme kapsamı ve oturum kontrolü

- Profil açma önizlemede otomatik çalışmıyor. Açık istek aynı hesapla yeniden giriş yapıldığında da eski sekmeden kabul edilmiyor. Sunucu hesap ve oturum kimliğini karşılaştırıyor. Oturum kimliği profile kaydedilmiyor. 383 test geçti. Ayrı iki gerçek Clerk oturumu kullanılmadı.
- Puanlar, mühür ağırlığı, nitelikli seçim, yanıt dizisi, öneri ve silme, kitap grubu, etkinlik ve Suhuf için yalıtılmış sınamalar mevcut. Bildirimlerin ve paylaşımın dış sistemlere teslimi sınanmadı. IFTTT tercihleri ve yapay teslim örnekleri gerçek bağlantı anlamına gelmiyor.
- Klasiklerde mühür ve baskı akışı ile popüler kitapların yerel örnekleri ayrı. Yönetim panelindeki kapak ve fiyatlar yalnız tarayıcıda taslak. Bu nedenle değişiklikler başka cihazlara veya okurların kataloğuna yansımıyor. Site stüdyosunda yerel EPUB çalışmaları ile ayrı Studio aracının çevrimdışı seçim ve çeviri denemeleri de birbirinden ayrı.
- Sonraki bağımsız iş, yöneticiye yerel kapak ve fiyat değişikliklerini iki katalogda bir arada inceletmek. Her baskının kimliği ve özgün klasiklerin ücretsiz kalması korunacak. Gerçek satış fiyatı veya katalog değişmeyecek. Canlı çeviri, mağaza, ödeme, bildirim, sosyal ağ ve alan adı bağlantıları bu çalışmanın dışında.

## 21 Aralık 2026 · İki kataloğun taslaklarını karşılaştırma

Yönetim rafı iki kataloğun kayıtlı taslaklarını birlikte açıyor. Kitap, yazar, dil ve baskı kodu aynı alanda aranabiliyor. Klasiklerin özgün ve çeviri baskıları ayrı, popüler taslaklar örnek olarak işaretli. Kartta mevcut fiyat ile önerilen fiyat ve kapak değişikliği görünüyor. Bu değişiklikler yalnız tarayıcıdaki yönetici taslaklarına ait. 384 test geçti. Geçici Chrome profilinde kapak, fiyat, hesap ayrımı ve eşzamanlı kaydetme kontrolleri geçti. Sırada yöneticinin henüz taslağı olmayan baskıları da uzun listede kitap, dil ve yazarla bulabilmesini sağlamak var.

## 21 Aralık 2026 · Taslak oluşturmadan baskı bulma

Kapak ve fiyat yönetiminde bütün baskılar için canlı arama eklendi. Kitap, yazar, dil, baskı kodu ve özgün veya çeviri bilgisi birlikte aranabiliyor. İlk altı sonuçta düzenlenen baskı ve kayıtlı taslaklar işaretli. Yazı girilmesi açık baskıyı değiştirmiyor. Başka bir sonuç seçildiğinde mevcut kaydedilmemiş değişiklik uyarısı geçerli. 385 test ile Chrome'daki yerel kayıt ve hesap ayrımı sınamaları geçti. Sonraki iş, deneme yöneticisinin fiyat ve kapak taslaklarını kayıtlı oldukları cihazda kaybetmemesi için mevcut yedekleme ve geri yükleme akışını kontrol etmek.

## 21 Aralık 2026 · Baskıya özel kapak ve fiyat yedeği

Yönetici formdaki fiyatı ve varsa özel kapağı tek .kevserkapak dosyasına indirebilir. Dosya hesap ve taslak sürümü taşımıyor. Yalnız aynı baskıda açılıyor. Kayıt için ayrıca Taslağı kaydet seçilmeli. 387 test geçti. Geçici Chrome profilinde örnek PNG ve fiyat geri açıldı, otomatik kayıt oluşmadı. Gerçek kataloğa aktarım yok. Sonraki iş, katalogda kaydedilmemiş formun sayfadan ayrılınca kaybolmaması için uyarıyı ve sekmeler arası çakışmada yedek alma yolunu sınamak.

## 21 Aralık 2026 · Türkçe yönetim sayfasında katalog

Katalog düzenleyicisi eski yönetim sayfasındaydı. Dil yönlendirmesiyle açılan /tr/admin ekranına da yönetici doğrulamasından sonra Kitap yönetimi bölümü eklendi. Bölümü açmadan katalog sorgulanmıyor. Panel kapanıp açıldığında form korunuyor. Kaydedilmemiş değişiklik varken tarayıcıdan ayrılma uyarısı isteniyor. Başka sekmede yapılan kayıtla çakışmada form ayrıca yedeklenebiliyor. Chrome sınamasında çakışan kopyanın yedeği son kaydı değiştirmedi. 387 test geçti. Gerçek yönetici oturumuyla giriş yapılmadı. Sonraki iş, yöneticiye katalog erişimini yayıncı başvurularının başarılı yüklenmesine bağımlı olmadan doğrulamak.

## 21 Aralık 2026 · Katalog yönetimine bağımsız erişim

Türkçe yönetim ekranında katalog izni, yayıncı başvurularından bağımsız bir denetimle doğrulanıyor. Bu denetim baskı listesini okumuyor. Panel açılırken etkin yönetici ve oturum tekrar doğrulanıyor. Bağlantı kesilirse erişim ve liste ayrı ayrı yeniden denenebilir. 388 test ve Chrome yerel kayıt sınamaları geçti. Gerçek hesap açılmadı. Sırada yayıncı stüdyosunda çalışma süresinin 15 gün ve ek 5 gün kuralıyla, farklı kullanıcıların aynı cihazda oluşturduğu çalışma planlarının ayrımını birlikte incelemek var.

## 21 Aralık 2026 · Yayıncı çalışma takvimi

15 günlük planın ve tek seferlik 5 günlük uzatmanın bitişi başlangıç saatinden hesaplanıyor. Sekmeye veya tarayıcı geçmişinden stüdyoya dönünce yerel plan ve saat güncelleniyor. Başka hesap ve farklı depolama alanı aynı planı değiştirmiyor. Boş masada süre denetimi çalışmıyor. 390 test geçti. Geçici Chrome profilinde yapay EPUB düzenleme, dışa aktarma, hesap ve baskı ayrımı sınandı. Sonraki iş, stüdyoda çeviri önerilerinin yayıncı tarafından karşılaştırılabileceği mevcut ekran ve yetkilerin kapsamını denetlemek. Gerçek çeviri aracı bağlantısı kurulmayacak.

## 21 Aralık 2026 · Yayıncı stüdyosunda çeviri karşılaştırması

Çeviri önerileri sekmesinde kaynak baskı, hedef dil ve metin araması var. Aynı bölüm ve kaynak için birden fazla seçenek yan yana görülebiliyor. Aramada bir önerinin eşleşmesi aynı kaynakta seçili dildeki diğer seçenekleri gizlemiyor. Yayıncı görünümü yalnız kitap sayfasında zaten açık olan önerileri okuyor. Deneme görünümü üç kurmaca örnekle ağsız çalışıyor. Kişisel taslaklar eklenmiyor, EPUB değişmiyor, Studio aracına veri gönderilmiyor. 392 test ve Chrome EPUB sınamaları geçti. Sırada öneri metinlerinin uzun listelerde incelenmesi ve aynı baskıda kaldığı yere dönüş var.

## 21 Aralık 2026 · Stüdyoda uzun çeviri listeleri

Aynı kaynak için gelen öneriler birbirinden ayrılmadan sayfa başına altı kaynak gösterilir. Stüdyoda sekmeler arasında geçişte baskıya göre arama, dil ve sayfa korunur. Yenilemede kaybolan öneri için ilk sayfaya dönüş bildirilir. 393 test ve geçici Chrome profilinde yapay EPUB denemesi geçti. Önceki 9ed72e8 için Vercel dağıtımı görünmedi, son doğrulanan önizleme 457d842. Sonraki kontrol büyük listelerde sunucu sınırı ve baskı ayrımı.

## 21 Aralık 2026 · Çeviri önerilerinin eksiksiz okunması

6d7071d önizlemesi hazır. Okur ve stüdyo, etkin önerileri tarih ve kimlik sırasıyla otuzar kayıtlık gruplar halinde okuyor. Başka baskıya ait bir grup boş görünse de okuma sürüyor. Yalnızca ilgili baskının öneri kimliği, baskı, bölüm, dil, kaynak ve çeviri metni iletiliyor. Hatalı veya tekrarlanan sayfa eksiksiz sonuç sayılmıyor. Paylaşım denetimleri korunuyor. 395 test geçti. 1.003 yapay kayıtta aynı tarihli satırlar ve son üç öneri sınandı. Canlı veri kullanılmadı. Sonraki denetim, çeviri ekranında hesap değiştirirken taslakların ve bekleyen işlemlerin ayrımı.

## 21 Aralık 2026 · Çeviri taslağında oturum değişikliği

Baskı veya deneme modu değiştiğinde düzenleyici yeniden açılır. Oturum değişiminde bekleyen dosya okuması ekrana uygulanmaz, paylaşım isteği iptal edilir ve inceleme onayı sıfırlanır. Bu, sunucuya ulaşmış bir kaydı geri almaz. Misafir metni girişte otomatik kaydedilmez. Önizlemede paylaşım kapalı kaldı. 396 test geçti, aynı hesaba geri dönüldüğünde eski işlemin yeni taslağı ve meşgul durumunu değiştirmediği yapay örnekle sınandı. d1eda33 önizlemesi oluşmadı. Sonraki kontrol kitap seçiminden çeviri taslağına taşınan geçici metinlerin hesap ayrımı.

## 21 Aralık 2026 · Okur seçimleri ve kaldığım yer

943cd63 önizlemesi hazır. Klasik EPUB okuyucusunda seçilen bölüm ve alıntılar katkıya veya çeviriye yalnız aynı hesap, oturum, hedef ve baskıda bir kez aktarılır. Oturum değişince açık seçim sıfırlanır. Okuma konumu üye ve baskıya göre ayrıldı. Önceki ortak konum misafir görünümünde kaldı. 397 test geçti. Gerçek oturum kullanılmadı. Sıradaki kontrol, okur seçiminden katkı ekranına geçişin deneme oturumunda ve yeni katkı formunda görünürlüğü.

## 21 Aralık 2026 · Misafir okurun alıntı önizlemesi

Misafir, kısa yorumunu ve okuma ekranından aldığı bölümü Yazı formuna açıkça kopyalayabilir. İşlem sürüm kaydetmez ve paylaşım yapmaz. Formda yazı varsa değiştirmeden önce sorulur. Üyelerin ayrı sürüme kaydetme yolu korunur. 398 test geçti. Geçici Chrome profilinde alıntı, bölüm bilgisi, değişimi reddetme ve üye taslaklarına dokunulmaması sınandı. Önceki f4fcc7b dağıtımı oluşmadı. Sonraki kontrol, etkin medya sekmesinde bekleyen kopyayı kaybetmeden Yazı sekmesine geçiş.

## 21 Aralık 2026 · Studio K03 · Teslim öncesi askı

Önceki df7df1f önizlemesi hazır. Studio askı ilk paketten önce gelirse yeni onay ve sürümün site tarafından doğrulanmasını sordu. Çevrimdışı denemede sitenin gönderilmemiş paketleri de içeren geçmişi kullanıldı. Aynı baskının en yüksek sürümünü aşan seçim, farklı olay ve yeni onay kimliği, askı kaldırma kararı ve onaylanan içerikle tam eşleşme aranıyor. İzin iptaline bu yol uygulanmıyor. Eksik geçmişte manuel inceleme gerekiyor. 400 test geçti ve günlüğe yanıt verildi. Kalıcı olay geçmişi ve dış aktarım etkinleştirilmedi. Sırada misafir alıntısının medya sekmesinde bekletilmesi ve seçim geçmişinin yerel denetimi var.

## 21 Aralık 2026 · Medya açıkken misafir alıntısı

6c2dfe4 önizlemesi doğrulandı. Ses veya görüntü sekmesinde gelen alıntı geçici olarak bekler. Misafir kopyadan vazgeçebilir veya işlem bitince Yazı sekmesinde açabilir. Mevcut metin ve ortak alanlar değiştirilmeden önce onay istenir. 400 test ve geçici Chrome profilinde yapay sunum ile ses dosyası denemeleri geçti. İptalde yazı ve geçişte her iki medya dosyası korundu. Ortak günlük değişmedi. Sonraki iş, Studio için seçim geçmişinde eksik ve yinelenen sürüm kayıtlarının çevrimdışı denetimi.

## 21 Aralık 2026 · Seçim geçmişinin yeniden kontrolü

Önceki aab46db önizlemesi hazır. Çevrimdışı Studio denemesinde yeniden onay anında yayınevi, eser ve çeviriye ait seçim kimlikleri, baskılar, sürümler ve onaylar kayda alınıyor. Sonradan eksilen, eklenen veya değişen kayıt yeniden inceleme gerektiriyor. Yinelenen sürüm, olay veya onay reddediliyor. Kayıt sırası değişebilir. Metin taşınmıyor. Bu karşılaştırma ilk kayıt alınmadan önceki kayıpları tespit edemez. 401 test geçti. Girişte deneme profili durumunun okunduğu, kayıt için ayrıca düğme gerektiği kodda doğrulandı. Sonraki iş, profil durum sorgusunda eski oturuma dönen yanıtları ve hata bilgilerinin sınırlandırılmasını sınamak.

## 21 Aralık 2026 · Deneme profilini okumadan önce oturum kontrolü

317abbf önizlemesi doğrulandı. Deneme profili ve dil tercihleri sorgularında hem hesap hem oturum kimliği sunucuda doğrulanıyor. Uyuşmazlıkta profil sorgusu çalışmadan 409 dönüyor. Hata yanıtları saklanmıyor ve veritabanı hata ayrıntıları görüntülenmiyor. Dil formu oturum değişiminde sıfırlanıyor. 403 test geçti. Gerçek hesap veya profil kullanılmadı. Ortak günlük değişmedi. Sonraki kontrol, site dilinin otomatik yüklenmesinde ve kaydında aynı oturum ayrımının korunması.

## 21 Aralık 2026 · Dil seçiminde oturum değişimi

5226d75 önizlemesi hazır. Üye değişince eski dil isteği iptal ediliyor. Geç dönen yanıt yeni seçimi değiştiremiyor. Sekmeye özel deneme dili profil sorgusu yapmadan yükleniyor. Korumalı önizlemede sunucu okuma ve kayıtta üye ve oturumu, güncellemede ayrıca deneme takma adını ve e-posta alanının boş olduğunu kontrol ediyor. 405 test geçti. Gerçek hesap kullanılmadı. Ortak günlük değişmedi. Sonraki denetim okuma dili değişirken katkı ve yanıt çevirilerinin doğru kaynakla gösterilmesi.

## 21 Aralık 2026 · Korumalı önizlemede otomatik çeviriyi sınırlandırma

7273c87 önizlemesi hazır. Ayrı test veritabanı bağlıyken eski okuma akışının eksik çeviri için oluşturma isteği başlatabildiği kodda görüldü. Önizlemede hem okuma bileşeni hem oluşturma yolu yalnız mevcut çevirinin kullanılmasına izin verecek şekilde sınırlandı. Kaynak dil değişmişse eski çeviri gösterilmiyor. 407 test geçti, dış sağlayıcı çağrılmadı. Önceden bir aktarım gerçekleşip gerçekleşmediği bu kod denetiminden anlaşılamaz. Yanıtlar hâlâ özgün metinle gösteriliyor. Sonraki iş, yanıt çevirisinin katkıdan ayrı kimlikle ve doğru kaynakla eşleşmesi için yapay veri denemesi.

## 21 Aralık 2026 · Yanıt çevirisi için çevrimdışı okuma denemesi

bd51c11 önizlemesi hazır. Yanıt özeti, büyütülmüş yanıt ve dizideki devam metinleri için özgün metne dönme denetimi hazırlandı. Yapay örnekte aynı metni taşıyan iki yanıtta farklı çevirilerin doğru yanıt, kök, ana katkı, dil ve içerikle eşleşmesi sınandı. Yinelenen veya eski metin, askı ve medya durumunda özgün görünüm korunuyor. 408 test geçti. Gerçek çeviri kaynağı bağlı değil. Sunucu henüz yanıt çevirisi göndermediği için okur özgün metni görür. Sonraki adım, görünür yanıtlarla sınırlı toplu eşleştirmeyi yapay verilerle denemek. Ortak günlük değişmedi.

## 21 Aralık 2026 · Görünür yanıtlarla sınırlı çeviri eşleştirmesi

219e557 önizlemesi doğrulandı. Çevrimdışı örnekte yalnız etkin, görünür, farklı dildeki yazılı yanıt kimlikleri 75’li gruplar halinde işlendi. Dil değişince önceki çeviri temizleniyor. Bir grupta hata olursa özgün metin korunuyor. 410 test geçti. Gerçek veriye veya çeviri sağlayıcısına bağlanılmadı. Günlükte yeni ileti yok. Sırada kitap tartışma ekranında oturum değişirken kişiye özel yanıt, itiraz ve takip bilgilerinin temizlenmesini denetlemek var.

## 25 Aralık 2026 · Okur oturumu ve Studio inceleme kararı

20be3a2 önizlemesi doğrulandı. Oturum değiştiğinde tartışma ekranı önceki kartları kapatıyor. Önizlemede katkı ve yanıt sorguları hesap ile oturumu denetliyor, kimliği belirtilmeyen GET yalnız herkese açık katkıları döndürüyor. 412 test geçti. Ortak günlüğe K03 yanıtı eklendi. Çevrimdışı örnekte inceleme sebebi site içinde kaldı. İş henüz alınmadıysa listeden çıkarıldı. Geçerli ayırmada uzatma ve teslim 409 SELECTION_BLOCKED, eski ayırmada 409 STALE_LEASE döndü. Gerçek aktarım ve gerçek oturum kullanılmadı. Sonraki kontrol kitap sohbetinde oturum değişimi ve misafir adlarının gizlenmesi.

## 25 Aralık 2026 · Kitap sohbetinde oturum ayrımı

Önceki a1398f3 önizlemesi doğrulandı. Sohbet ve etkinlik listesi, profil bağlantısı doğrulaması ve gönderim için tarayıcıdaki üye ve oturum sunucudakiyle eşleştiriliyor. Aynı kullanıcı yeniden giriş yapsa bile eski sohbet penceresi kapanıyor. Misafir akışında adlar ***, üye kimliği ve profil bağlantısı yok. 413 test geçti. Gerçek mesaj gönderilmedi. Ortak günlük değişmedi. Sonraki kontrol etkinlik katılımında profil puanı değişirse açık form ve yanıtların davranışı.

## 26 Aralık 2026 · Etkinlik taslağı ve K03 teslim makbuzu

198088c önizlemesi doğrulandı. Etkinlik formu açıkken puan 400 altına düşerse taslağın pencerede kaldığı açıklanıyor. Puan yeterli olduğunda gönderim kullanıcıya ait. Sıfır puanda yanıta izin veriliyor. Studio’ya aynı işin iki hedefli teslimi için ilk ve tekrar makbuz örneği iletildi. Geçerli yeni ayırmada kayıt çoğaltılmıyor. Deneme yalnız bellekte yapıldı, gerçek dosya ve dış bağlantı kullanılmadı. 415 test geçti. Sonraki iş yerel makbuzların yeniden başlatma sonrasında aynı kalmasını ve yanlış kapsama taşınmamasını sınamak.

## 26 Aralık 2026 · Makbuzun yeniden okunması ve Suhuf gönderileri

60ea23b önizlemesi doğrulandı. Geçici SQLite dosyası kapatılıp yeniden açıldığında aynı işin önceki makbuzu doğrulandı. Farklı yayınevi, eser ve çeviri için ayrı kayıtlar oluştu. Değişen dosya ve incelemedeki hedef için tekrar reddedildi. Yalnız yapay girdiler kullanıldı. Suhuf gönderi ve alıntı düzenleyicisi oturum değişiminde yenileniyor. Gönderim isteği, dosya okunmadan önce oturumla eşleştiriliyor. 416 test geçti. Ortak günlük değişmedi. Sırada Suhuf profil ayarları ve kaynak içe aktarma ekranında aynı ayrımın denetlenmesi var.

## 26 Aralık 2026 · Suhuf profil ve kaynak oturumu

c4a8b1b8 önizlemesi hazır. Özel profil bilgileri, profil düzenleme ve kaynak yönetimi isteklerinde üye ve oturum birlikte denetleniyor. Hesap değişirse veya aynı üye tekrar giriş yaparsa eski sekmenin isteği 409 ile duruyor. Herkese açık profil, görsel erişimi ve dış kaynak kabul yolu değişmedi. 418 test geçti. Gerçek hesap veya dış bağlantı kullanılmadı. Studio iki hedefli çevrimdışı makbuz tekrarını doğruladı. Günlük t.0 / 44193 / 2026-12-25T23:20:57.176Z. Sırada oturum değişiminde kişisel görsel ve medya isteklerinin denetimi var.

## 26 Aralık 2026 · Suhuf görselleri ve gönderi medyası

711bd797 önizlemesi doğrulandı. Profil sahibi için avatar, kapak, arka plan ve gönderi eki istekleri sayfanın açıldığı oturumla eşleştiriliyor. Açık profilin medya sorgusunda oturum açmış sahibin özel görüntüleme hakkı kullanılmıyor. Önceden verilmiş geçici dosya bağlantılarının 90/120 saniyelik ömrü değişmedi. 420 test geçti. Yalnız yapay oturum kullanıldı. Ortak günlük değişmedi. Sonraki iş, Suhuf sayfasında gizlenen veya yayından kaldırılan gönderilerin alıntı ve paylaşım önizlemelerini denetlemek.

## 26 Aralık 2026 · Açık alıntıda kaynak değişikliği

5066aada önizlemesi doğrulandı. Suhuf alıntı penceresi artık kaynak karttan bağımsız. Sekmeye geri dönüp sayfa verisi yenilendiğinde değişen alıntı güncelleniyor. Kaynak gizlenir veya kaldırılırsa alıntı görünmez oluyor, kişinin kendi metni ve dosyası açık pencerede korunuyor. Kaynaksız özel taslak seçeneği kullanılabiliyor. 421 test ve son yerleşim düzenlemesinden sonra 46 Suhuf testi geçti. Gerçek paylaşım yapılmadı. Günlük değişmedi. Sırada okur alanında günlük katkı hakkının gün değişimi ve oturum yenilenmesindeki davranışı var.

## 26 Aralık 2026 · Günlük katkı hakkı

9cf42026 önizlemesi doğrulandı. Katkı formu ve yazı önizlemesi oturuma göre kalan günlük hakkı gösteriyor. Yazı gönderimi oturumla eşleştiriliyor. Üye değişimi, Türkiye saatiyle gece yarısı, kayıt ve sekmeye dönüşte sayaç yenileniyor. 422 test geçti. Yapay verilerle gün sınırı ve sorgu hatası sınandı. Ortak günlük değişmedi. Sırada medya katkısı ve çeviri gönderiminde oturum ayrımını denetlemek var.

## 26 Aralık 2026 · Yanıtlar, medya ve çeviri önerilerinde oturum kontrolü

18538c54 önizlemesi doğrulandı. Yazı, medya, yanıt, yanıta yanıt ve çeviri önerisi gönderilirken kullanıcı ve oturum eşleştiriliyor. Eski sekmeden gelen istek dosya veya metin okunmadan duruyor. Oturum değişince medya ve yanıt formları yenileniyor. Beş gönderim yolunda örnek oturumlarla kontrol yapıldı. 427 test geçti. Ortak günlük değişmedi. Sırada kitap sohbeti ve etkinliklerin hesap değişimi, gizlenen adlar ve 400 puan sınırıyla birlikte yeniden sınanması var.

## 26 Aralık 2026 · Etkinlik önizlemesi

1581a7d8 önizlemesi doğrulandı. Kitap grubunda ad gizleme, oturum değişimi, 400 puanla duyuru ve sıfır puanla yanıt kuralları tekrar sınandı. Duyuruyu önizle seçeneği seçilen görseli, başlığı, yerel saati, yeri ve metni cihazda gösteriyor. Bağlantı açılmadan yalnız hedef alan adı ve varsa port gösteriliyor. Form ve sunucu kullanıcı bilgisi içeren bağlantıları reddediyor. 428 test, son düzenleme sonrası 21 oda testi geçti. Gerçek duyuru veya paylaşım yapılmadı. Ortak günlük değişmedi. Sırada etkinlik yanıtlarının görünürlüğünü ve kaynak duyuruya dönüşte güncelliğini sınamak var.

## 26 Aralık 2026 · Duyurunun yanıtlarından listeye dönüş

3156c5b2 önizlemesi doğrulandı. Yanıtlar okunurken yeni etkinlikler gelirse ilk sayfanın sonundaki duyuru artık ikinci sayfaya kayıp gözden kaybolmuyor. Önceki listenin başlangıcı korunuyor, yeni duyurular düğmesiyle güncel listeye dönülebiliyor. 50. duyuru, bir sayfadan fazla yeni kayıt ve eski sayfa senaryoları yapay verilerle sınandı. 429 test ve sadeleştirme sonrası 22 oda testi geçti. Günlük değişmedi. Sırada önizlemedeki seçim, mühür ve katalog işlerinin tamamlanma durumunu topluca denetleyip kalan bağımsız işleri önceliklendirmek var.

## 26 Aralık 2026 · Çevrimdışı kabul kontrolü

0b922fa8 önizlemesi doğrulandı. Birim testleri ile 16 ayrı bellek içi veritabanı denemesi aynı komutla geçti. Kapsamda boş kurulum, yükseltme, seçim turları, mühür hakları, ana ve yanıt oyları, kitap edinme, yayıncı incelemesi ve katkı kayıtları var. Bu sonuç iki ayrı tarayıcı hesabıyla kabul yerine geçmez. Gerçek veri, ödeme veya yayın işlemi yok. Ortak günlük değişmedi. Sıradaki iş katalog fiyat ve kapak taslaklarını yöneticiye özel liste görünümünde doğrulamak, ardından stüdyodaki baskı aktarımını gözden geçirmek.

## 26 Aralık 2026 · Yönetici baskı araması

451aa6a4 önizlemesi doğrulandı. Yönetici artık aramayı daraltmadan altıncı sonuçtan sonraki baskılara geçebiliyor. Yeni arama ilk sayfadan başlıyor. Geçici Chrome profilinde dokuz yapay taslak ile ikinci sayfadaki popüler baskının kapağı ve fiyatı, klasikler filtresi, başka hesapta boş liste ve eşzamanlı kayıt koruması doğrulandı. 430 test geçti. Gerçek fiyat ve kapaklar değişmedi. Ortak günlük değişmedi. Sonraki iş, stüdyoda baskı taslağına aktarım ve geri yükleme adımlarını denetlemek.

## 26 Aralık 2026 · Stüdyo sürümlerini geri yükleme

8d2e5d6a önizlemesi doğrulandı. Stüdyo rafı artık EPUB dosyasının kayıt anahtarını ve sürüm bilgilerini birlikte kontrol ediyor. Eksik dosyalar ve baskı kimliği tutarsız kayıtlar silinmeden listeden ayrılıyor, sayıları gösteriliyor. Son taslak önerisi önceki uygun sürüme dönebiliyor. Dosyanın içeriği açılışta doğrulanıyor. Geçici Chrome profilinde iki bozuk örnek ve sağlam EPUB kopyasıyla geri dönüş geçti. 430 test geçti. Ortak günlük değişmedi. Sırada stüdyo çalışma planının hesap ve deneme ayrımı ile süresi dolmuş planın devam akışı var.

## 26 Aralık 2026 · Çalışma planında ek sürenin gösterimi

bd5722b2 önizlemesi doğrulandı. Stüdyoda 15 günlük plan geçtikten sonra 5 günün tamamı yeniden veriliyormuş izlenimini giderdik. İlk bitişten itibaren işleyen ek sürenin kalanı gösteriliyor. Son gün saat ve dakika izleniyor. 20 gün dolduğunda taslaklara erişim korunuyor. Yayıncı, deneme üyesi ve misafir planlarının ayrımı dahil 431 test geçti. Ortak günlük değişmedi. Sırada seçim puanlarının okur kartı ve yönetici önizlemesinde tutarlılığını denetlemek var.

## 26 Aralık 2026 · Yönetici aday listesinde puanlar

09ed3365 önizlemesi doğrulandı. Yönetici aday listesi asıl puanı ve okurla aynı gösterim kuralına sahip genel puanı ayrı gösteriyor. Yanıt toplamları ayrıca okunuyor. Olumlu katkı yoksa --, toplam alınamadıysa alınamadı yazıyor. Bu bilgi seçim sürümünü ve sıralamayı değiştirmiyor. 433 test ile nitelikli seçim, baskı turları ve yanıt oyu için üç bellek içi veritabanı denemesi geçti. Ortak günlük değişmedi. Sırada onay öncesi seçim önizlemesinde güncellik ve eşik değişimlerinin denetimi var.

## 26 Aralık 2026 · Baskı onayında eşik tutarlılığı

4ab3a5fc önizlemesi doğrulandı. Yönetici sekmeye dönünce eski onay temizleniyor, liste yeniden isteniyor. Eşik sürümü ya da puan değerleri uyuşmadığında liste yenilenene kadar onay kapalı. Tekrarlı veya kimliği eksik adaylar da onaylanamıyor. 435 test geçti. Bellek içi boş kurulum ve yükseltmede seçim sürümü kayıtlı ayarlarla karşılaştırıldı. Gerçek baskı kaydı yapılmadı. Ortak günlük değişmedi. Sırada seçim eşiği güncellendiğinde okurun gördüğü ilerleme ve puan açıklamalarının yenilenmesini doğrulamak var.

## 26 Aralık 2026 · Okurun gördüğü seçim bilgileri

280da04f önizlemesi doğrulandı. Okur sıradaki baskının kapağını açınca seçim bilgileri yeniden isteniyor. Pencereden tekrar yenilemek de mümkün. Güncelleme sırasında veya istek başarısız olursa eski eşikler ve sayaç güncelmiş gibi gösterilmiyor. Aynı kitaptaki kayıtlı baskı kapakları korunuyor. Başka kitaba geçilince arşiv taşınmıyor. 436 test geçti. Ortak günlük değişmedi. Sonraki iş, seçim geçmişi ve baskı arşivinde dil değişiminin etkisini incelemek.

## 26 Aralık 2026 · Dil ve baskı arşivi

A552eb41 önizlemesi doğrulandı. Yayımlanmış Katkılar filtresi artık kapaklarla aynı baskıları listeliyor. Her baskıda yalnızca seçili dilde görünür katkılar sayılıyor. Boş bir çeviri diğer dillerdeki baskılar hakkında yanlış bilgi vermiyor. Hesap ve baskı değiştiğinde önceki arama temizleniyor. Profilin baskı bağlantısı ilgili filtreleri yeniden seçiyor. 437 test geçti. Ortak günlük değişmedi. Sırada arşivdeki tarihsel puanların güncel yanıt oylarından ayrı gösterilmesini kontrol etmek var.

## 26 Aralık 2026 · Arşivde seçim puanı

6299a629 önizlemesi doğrulandı. Arşiv kartında ve ayrıntılarda baskı için kaydedilen seçim puanı ile bugün görünür yanıtları içeren genel puan ayrı etiketlendi. Güncel yanıtlar yayımlanan sıralamayı değiştirmiyor. Toplam alınamadığında ve yanıtlar puanı artırmadığında farklı açıklamalar gösteriliyor. 438 test geçti. Ortak günlük değişmedi. Sırada önizleme akışlarında kalan eksikleri ve çevrimdışı denemelerin kapsamını gözden geçirmek var.

## 26 Aralık 2026 · Sistem mesajlarında oturum ayrımı

00aebe00 önizlemesi doğrulandı. Çevrimdışı denetimde 16 bellek içi veritabanı senaryosu geçti. Sistem mesajlarında hesap veya oturum değişince liste ve bekleyen işlemler yeni görünüme taşınmıyor. Liste ve okundu istekleri oturumla eşleşmedikçe veritabanına gönderilmiyor. Değişiklik sonrası 439 test geçti. Gerçek oturum ve bildirim kullanılmadı. Ortak günlük değişmedi. Sıradaki kontrol, profil dil tercihlerinin ve kitaplık görünümünün hesap değişiminde ayrılması.

## 26 Aralık 2026 · Kitaplık ve mühür oturumu

6edf262b önizlemesi doğrulandı. Dil tercihleri zaten üye ve oturuma bağlı. Mühürlü kitap listesi artık yalnız Kitaplığım açılınca isteniyor. Aynı kullanıcı yeniden giriş yaptığında da profil görünümü sıfırlanıyor. Liste yenilenince eski istek iptal ediliyor. Listeleme ve mühür ekleme sırasında tarayıcıdaki üye ve oturum sunucuyla uyuşmazsa kayıt işleminden önce duruluyor. 440 test geçti. Gerçek hesap veya mühür kullanılmadı. Ortak günlük değişmedi. Sırada yayıncı başvuru durumu ve stüdyoya geçişte aynı oturum denetimi var.

## 26 Aralık 2026 · Yayıncı oturumu

3a892467 önizlemesi doğrulandı. Başvuru durumu ve sesli başvuru gönderimi açık hesap ve oturumla eşleşiyor. Stüdyo, aynı hesap yeni oturum açtığında eski yetkilendirmeyle çalışma masasını göstermiyor. Tekrar açıldığında aynı üyenin yerel çalışma planı korunuyor. Ortak deneme ekranı başvuru durumu istemiyor. 440 test ve bellek içi başvuru ile yayıncı değerlendirme senaryoları geçti. Gerçek başvuru yapılmadı. Ortak günlük değişmedi. Sırada kitap sohbeti ve etkinliklerde oturum geçişini ve taslakların ayrımını doğrulamak var.

## 26 Aralık 2026 · Kitap sohbetinin taslakları

E8a03665 önizlemesi doğrulandı. Yorum veya tartışma alanını büyütüp küçültmek sohbet, etkinlik görseli ve yanıt taslaklarını artık silmiyor. Taslaklar yalnız açık sayfanın belleğinde kalıyor. Hesap, oturum, kitap veya örnek görünüm değişince ayrılıyor. Duyuru içeriği güncel oturum doğrulanana kadar gizli, listeye dönüş açık. 441 test geçti. Son görünüm değişikliğinden sonra 23 oda testi yeniden geçti. Ortak günlük değişmedi. Sırada katkı yazarken Çeviriler sekmesine geçişte kaydedilmemiş metin ve dosyaların durumunu incelemek var.

## 26 Aralık 2026 · Katkılar ile Çeviriler arasında geçiş

F62728fb önizlemesi doğrulandı. Bölüm bağlantıları aynı kitapta uygulama içi geçiş kullanıyor. Medya formu ve açılmış çeviri düzenleyicisi sekme değişince gizleniyor. Ayrı sekmede karşılaştırma bağlantısı eklendi. Medya formunda kayıt sırasında diğer bölüm yeni sekmede açılıyor. Yenileme veya sayfadan ayrılma için taslakları ayrıca kaydetmek gerekiyor. 441 test ve Chrome’da yerel medya düzenleyicisi ile tarayıcı depolama denemesi geçti. Korumalı sitede sekme geçişi elle doğrulanmadı. Ortak günlük değişmedi. Sırada örnek kitapların yerel katkı ve çeviri taslaklarında bölüm geçişini denetlemek var.

## 26 Aralık 2026 · Örnek kitaplarda iki ayrı taslak

9b5e6539 önizlemesi doğrulandı. Popüler kitap örneklerinde hızlı kart ve çeviri düzenleyicileri aynı kitabın bölümleri arasında geçişte ayrı tutuluyor. Metin, başlık ve önizleme sayfası görünmeyen formda kalıyor. Hesap, oturum veya baskı değişiminde açık taslak kullanılmıyor. Kaydedilen örnekler yine yalnız sekme belleğinde. 442 test geçti. Korumalı sitede tarayıcı geçişi elle doğrulanmadı. Ortak günlük değişmedi. Sırada çevrimdışı kabul listesini güncel uygulamayla karşılaştırıp kalan işlerin kapsamını netleştirmek var.

## 26 Aralık 2026 · Çevrimdışı kabul kapsamı

Cdf43614 önizlemesi doğrulandı. Birim testleri ve 16 veritabanı senaryosu geçti. Kartlar, katalog, medya, sunum ve stüdyo için beş Chrome denetimi tek komutta toplandı. JSZip yerel yolu verilince beşi de geçti. Kart geometrisi artık arşivdeki iki puan etiketini kapsıyor. Tarayıcı denetimi bu çalıştırmada oluşturduğu geçici profilleri sonunda temizliyor. Korumalı sitedeki oturumlu gezinme ayrı kabul adımı. Ortak günlük değişmedi. Sırada adaylıktan arşive kadar genel puanla eşiği geçen düşük asıl puanlı katkının ve baskıya önerilmiş yanıtların aynı senaryoda denetlenmesi var.

## 26 Aralık 2026 · 90 katkıdan 40 aday ve 20 arşiv kaydı

31ac049f önizlemesi doğrulandı. Tam şemada 90 yapay katkıyla seçimden arşive kadar denendi. Asıl puanı 10 olan katkı genel puanı 299 iken sayılmadı, 300 olunca kırkıncı aday oldu. Genel puanı 400 olunca da ilk 20’ye girmedi ve sonraki tura kaldı. Mühürlü 70 oyun getirdiği 280 asıl puan arşivde aynen korundu. Üç önerilmiş yanıt aynı katkının baskı kaynağına girdi. Tüm örnek işlem geri alındı. Bellek içi yeni kurulum ve yükseltme denemeleri geçti. Ortak günlük değişmedi. Sırada arşivdeki baskı kaynaklarını yardımcı araç örnek paketiyle çevrimdışı karşılaştırmak var.

## 26 Aralık 2026 · Baskı kaynağı denetimi

D483d7c1 önizlemesi doğrulandı. Studio için çevrimdışı örneklerde seçim anındaki liste ile arşiv satırlarını karşılaştıran denetim eklendi. Asıl puan, sürüm, katkı kimliği, yanıt sırası ve önceki yanıt bağı karşılaştırılıyor. Tek başına seçilen devamın kök bağı sitede korunuyor. Bu kontrol aktarım veya yayın izni vermiyor. 443 test ve tam şemadaki yapay baskı denemesi geçti. Ortak günlük değişmedi. Sırada arşiv denetiminin olumsuz sonucunda taslak tesliminin durduğunu çevrimdışı doğrulamak var.

## 26 Aralık 2026 · Arşiv uyuşmazlığında taslak teslimi

Ccc62774 önizlemesi doğrulandı. Suda Kalan Gök yapay örneğinde eksik veya başka baskıya ait arşiv işi durduruyor. Dosya incelemesi sırasında yanıt bağı ya da değerlendirme sürümü değişirse makbuz oluşmuyor. Önceden alınmış makbuz da arşiv uyuşmazlığı sürerken geri verilmiyor. Mevcut inceleme engeli kendiliğinden kalkmıyor. 444 test geçti. Gerçek aktarım yapılmadı. Ortak günlük değişmedi. Sırada seçim sürümü değiştiğinde önceki kabul kaydının yeni sürümle karışmamasını denetlemek var.

## 26 Aralık 2026 · Eski teslim makbuzlarının ayrılması

353bf261 önizlemesi doğrulandı. Yerel makbuz defteri artık değerlendirme sürümünü kendi içinde saklıyor. Aynı iş kimliğiyle farklı veya eksik sürüm gelirse önceki makbuz dönmüyor. Aynı sürüm yeni ayırmayla tekrar doğrulanabiliyor. İç sürüm bilgisi Studio yanıtında yer almıyor. 444 test geçti. Ortak günlük değişmedi. Sırada okur kartlarındaki metin önizlemeleriyle büyütülmüş katkının profil dilini aynı biçimde kullanıp kullanmadığını incelemek var.

## 26 Aralık 2026 · Profil dilinde okur kartları

44136917 önizlemesi doğrulandı. Yazılı katkı kartı görünür alana yaklaşınca yalnız kayıtlı çeviriyi arıyor. Büyütülmüş görünümle aynı kaynak, dil ve içerik denetimi kullanılıyor. Doğrulanmış çeviri varsa özgün başlığın altında çevrilmiş metinden kısa bir bölüm ve kaynak dil bilgisi gösteriliyor. Çeviri yoksa özgün kart korunuyor. Kartlar çeviri üretimi başlatmıyor. Örnek, ses ve video kartları değişmedi. 445 test geçti. Ortak günlük değişmedi. Sırada tümünü gör ekranında çok sayıda kartın eşzamanlı çeviri sorgularını sınırlandırmak var.

## 26 Aralık 2026 · Kart ve liste çevirilerinde istek sayısı

Dfdc306e önizlemesi doğrulandı. Kartlar ve katkı listeleri aynı anda en çok dört kayıtlı çeviri arıyor. Kapanan kartların bekleyen istekleri iptal ediliyor. Yanıt gecikirse 12 saniye sonra özgün metin korunarak sıra ilerliyor. Tek başına büyütülen katkı bu sırayı beklemiyor. 68 yapay kart ve oturum değişimiyle birlikte 447 test geçti. Harici çeviri çağrısı yapılmadı. Ortak günlük değişmedi. Sırada aynı dilin kodla ve adıyla saklanan çeviri kayıtlarının eşleşmesini denetlemek var.

## 26 Aralık 2026 · Çevirilerde dil adı ve kodu

37a0cd2d önizlemesi doğrulandı. Kayıtlı katkı çevirileri hedef dilin adı ve koduyla birlikte aranıyor. Örneğin English, en ve EN aynı dil kabul ediliyor. Kaynağı değişen kayıtlar eleniyor. İki geçerli kayıt farklı metinler içeriyorsa önizlemede özgün metin korunuyor. 449 test geçti. Harici çeviri çağrısı yapılmadı. Ortak günlük değişmedi. Sırada yanıt ve devam çevirilerinin veri kaynağında aynı dil eşlemesini denetlemek var.

## 26 Aralık 2026 · Yanıt çevirilerinin eşleştirilmesi

A501d677 önizlemesi doğrulandı. Sunucuda kayıtlı yanıt çevirisi kaynağı henüz yok. Çevrimdışı denemede aynı metinli yanıt ve devam için farklı çeviriler, dil adları ve kodlarıyla doğru sırada gösterildi. Kök bağı yanlış, eski sürümlü veya askıdaki içerik reddediliyor. 450 test geçti. Ortak günlüğe Studio için sonuç alanları sorusu eklendi. Gerçek aktarım yapılmadı. Sırada profil okuma dilinin menü dilinden bağımsız olarak seçilebildiği dil listesini denetlemek var.

## 26 Aralık 2026 · Menü ve okuma dilinin ayrılması

7a0e5894 önizlemesi doğrulandı. Profil, kayıtlı dil kodlarını adlarıyla gösteriyor. Ana dil ve menü dili bağımsız eşleşiyor. Malay ve Bahasa Melayu okuma listesinde tek seçenek. Menü karşılığı bulunmayan bir okuma dili seçildiğinde geçerli menü korunuyor. 451 test ve son düzenlemenin ardından 19 dil testi geçti. Profil kayıtları değiştirilmedi. Ortak günlükte yeni kayıt yok. Sırada katkı ve yanıt yazma ekranlarının bu tercihi varsayılan dil olarak kullanmasını denetlemek var.

## 26 Aralık 2026 · Katkı formunun dili

D1bdba3c önizlemesi hazır. Ayrıntılı katkı formu ve kayıt denetimi katalogdaki 28 dili kullanıyor. Form açılışta profilin okuma dilini seçiyor. Elle seçilen veya taslaktan geri yüklenen dil korunuyor. 451 test ve beş Chrome denetimi geçti. Ortak günlük değişmedi. Sırada hızlı yorumdan ayrıntılı taslağa aktarılan yazının dilini denetlemek var.

## 26 Aralık 2026 · K05 yanıt çevirisi teslim onayı

A2a783fd önizlemesi hazır. Studio örneklerinde ilk teslim ve tekrarında aynı altı kimlik alanı ile stored=true dönüyor. İlk yanıtın rootReplyId alanı açıkça null. Çevrimdışı 25 test geçti. Canlı bağlantı kurulmadı.

## 26 Aralık 2026 · Hızlı yazıyı ayrıntılı forma taşıma

069023dd korumalı önizlemesi hazır. Yazı formuna kopyalama işlemi oturumun dil tercihi yüklenince açılıyor. Alıntı ve metinle birlikte okuma dili yeni taslağa aktarılıyor. Önceki taslak değişmiyor. Latince, Farsça, geçersiz dil ve başka hesapla okuma denetimleri dahil 452 test geçti. Ortak günlükte yeni kayıt yok. Sırada doğrudan gönderilen hızlı yorumlarda otomatik dil bilgisinin çeviri hazırlığına nasıl yansıdığını denetlemek var.

## 26 Aralık 2026 · Hızlı yorumun kaynak dili

05660d6c korumalı önizlemesi doğrulandı. Hızlı yorumların dili otomatik kaldığında okurun aynı dildeki yazısı için de çeviri aranabiliyordu. Form profil dilini öneriyor, okur yazının dilini değiştirebiliyor. Seçim taslakta, indirilen dosyada ve ayrıntılı forma geçişte korunuyor. Dil belirtmeyen eski dosyalar açılıyor. Sunucu korumalı önizlemede seçilen dili doğruluyor. 453 test ile iki çevrimdışı veritabanı denetimi geçti. Studio, K05 onayını ve kayıp onay sonrası tekrar teslimi doğruladı. Sırada hızlı yorumda oturum ve baskı değişince taslak ve gönderim durumunun ayrımını denetlemek var.

## 26 Aralık 2026 · Hızlı yorum oturum ayrımı

1ad98900 korumalı önizlemesi doğrulandı. Üye kimliği tek başına aynı hesabın yeni oturumunu ve farklı baskıları ayırmıyordu. Artık kitap, baskı, oturum veya deneme modu değişince hızlı yorum alanı, bekleyen dosya ve gönderim durumu sıfırlanıyor. Kimlik yüklenirken form açılmıyor. Aynı oturumda çeviri sekmesine geçmek metni silmiyor. Cihaza kaydedilen sürümler korunuyor. 454 test geçti. Ortak günlük değişmedi. Sırada hızlı yorumdan mühür eklemeye gidip dönerken doğru baskı ve üyenin taslağını koruma denetimi var.

## 26 Aralık 2026 · Mühür ekleme sekmesinden dönüş

58a59175 korumalı önizlemesi doğrulandı. Hızlı yorum, çeviri ve medya editörlerinden mühür eklemeye gidip dönünce yalnız eserin mühür durumu okunuyor. Sunucu, veritabanına erişmeden önce üyeyi ve oturumu karşılaştırıyor. Kapatılan formdaki kontrol yeniden başlayamıyor. Taslak otomatik gönderilmiyor. 456 test ve iki yerel mühür senaryosu geçti. Ortak günlük değişmedi. Sırada ayrıntılı yazı formundaki mühür eksikliği uyarısını ve taslağa dönüşü denetlemek var.

## 26 Aralık 2026 · Ayrıntılı yazı önizlemesinde mühür

50543ac7 korumalı önizlemesi doğrulandı. Sunucu eksik mührü açıkça bildirince yazı önizlemesinden yeni sekmede mühür eklenebiliyor. Dönüşte yalnız mühür doğrulanıyor. Form, bağlantılı baskılar ve sayfa konumu korunuyor. Gönderimi okur yeniden onaylıyor. Hesap veya kitap değişince önceki isteğin sonucu yeni forma taşınmıyor. Liste yenileme hatası kaydedilen katkının durumunu değiştirmiyor. 457 test ve iki çevrimdışı mühür denetimi geçti. Ortak günlük değişmedi. Sırada kitap sayfasında seçim sayacının nitelikli katkıları ve ilk 20 sıralamasını doğru yansıttığını denetlemek var.

## 26 Aralık 2026 · Nitelikli katkı sayacı

Bfa40efd korumalı önizlemesi doğrulandı. Kitap sayfası eksik veya tutarsız seçim verisinde eski baskıları koruyor ve yeni sayacı göstermiyor. Kılavuz, iki eşiği geçen katkının bir kez sayıldığını ve nitelikli katkıların asıl puanla sıralandığını açıklıyor. 90 katkıda 39 ve 40 nitelikli aday, eşik aşımı, 75 aday için 38 yer ve değişen yönetici puanları denetlendi. 459 test ve iki yerel seçim senaryosu geçti. Ortak günlük değişmedi. Sırada kitap sayfasındaki katkı sıralamasıyla eşit puanlı eserlerin seçim sırasını karşılaştırmak var.

## 26 Aralık 2026 · Son sıradaki eşit puanlar

D4b14191 korumalı önizlemesi doğrulandı. 90 yapay katkıda kitap kartlarının sırası ve seçim listesi karşılaştırıldı. Puan ve tarih aynı olduğunda 20. sıra iki sorguda da aynı kimliğe gitti. Tarihsiz katkı eşit puanlı grubun sonunda kaldı. Yayımdan sonra 20. katkıya verilen 900 ek puan arşiv sırasını ve baskıdaki puanı değiştirmedi. Senaryo yerel veritabanında geri alındı. 459 test ve üç yerel senaryo geçti. Ortak günlük değişmedi. Sırada kitap sohbetinde misafir adlarının mesaj, alıntı ve etkinliklerde gizlenmesini denetlemek var.

## 26 Aralık 2026 · Kitap sohbetinde misafir görünümü

E0924f48 önizlemesi hazır. Yerel veritabanında 57 mesaj, önceki sayfa, kayıtlı konuma dönüş, görselli etkinlik ve etkinlik yanıtları denetlendi. Misafir görünümünde adlar *** olarak geliyor. Üye kimliği, profil bağlantısı ve puan gönderilmiyor. Etkinlik yanıtında oturum kapatılınca kişi menüsü açılamıyor. 459 test ve genişletilen yerel önizleme senaryosu geçti. Ortak günlük değişmedi. Sırada etkinlik hazırlarken profil puanı değiştiğinde taslağın ve yanıt hakkının korunmasını denetlemek var.

## 26 Aralık 2026 · Etkinlik yazılırken değişen puan

Ad9c2945 korumalı önizlemesi doğrulandı. Yerel denemede 400 puanlı örnek üye etkinlik hazırladı. Puanı 399 olunca kayıt reddedildi. Üye ayrı bir duyuruya yanıt verirken etkinlik metni ve görsel seçimi korundu. Puan yeniden 400 olduğunda otomatik kayıt oluşmadı. Açık gönderim ve aynı isteğin tekrarı tek kayıt üretti. Senaryo geri alındı. 459 test ve yerel önizleme denetimi geçti. Ortak günlük değişmedi. Sırada Suhuf sayfasında sekme gizleme ile tekil gönderi gizleme arasındaki ilişkiyi ve paylaşılan bağlantıların görünürlüğünü denetlemek var.

## 26 Aralık 2026 · Suhuf bağlantılarında görünürlüğü yenileme

0e5b5393 korumalı önizlemesi doğrulandı. Ziyaretçi sekmesi arka plana geçince açık gönderi ve paylaşım seçenekleri kaldırılıyor. Bu sırada oynayan medya durur. Dönüşte görünürlük yeniden doğrulanana kadar eski içerik gösterilmiyor. Arka planda açılmış bağlantı görünür olana kadar bekliyor. Sayfa sahibi düzenleme yaparken bu işlem uygulanmıyor. Gecikmiş yanıtlar, gizli sekme ve tekil gönderi dahil 460 test geçti. Ortak günlük değişmedi. Sırada Suhuf’taki alıntı taslağında kaynak gizlendiğinde kaydetme ve geri dönüş davranışını denetlemek var.

## 26 Aralık 2026 · Yeni alıntıda kaynak doğrulaması

7dde4309 korumalı önizlemesi doğrulandı. Kaynağı gizlenen veya doğrulanamayan yeni alıntının yayımlanması ve alıntılı taslak olarak kaydı duruyor. Yazar kendi metnini ve eklediği dosyayı alıntısız özel taslak olarak koruyabiliyor. Aynı kaynak tekrar açılır ve yeni önizleme doğrulanırsa alıntı düğmeleri kullanılabiliyor. 461 test ve yerel önizleme senaryosu geçti. Ortak günlük değişmedi. Sırada Suhuf dış kaynak tercihlerinin değiştirilmesi halinde mevcut taslakların görünürlüğünü denetlemek var.

## 26 Aralık 2026 · Suhuf aktarım görünürlüğü

F08a4476 korumalı önizlemesi doğrulandı. Yeni kaynak tercihi önceki taslakları kendiliğinden yayımlamıyor. Aktarım listesinde her kayıt için hangi sekmelerde görüneceği veya neden gizli olduğu açıklanıyor. Her iki sekmede gösterilen bir gönderi taslağa alındığında iki görünümden de kalkıyor. 462 test ve yerel önizleme senaryosu geçti. Gerçek sosyal hesap veya IFTTT bağlantısı kurulmadı. Ortak günlük değişmedi. Sırada mühürlü kitapların Suhuf kitaplığında gösterilmesi ve gizlenmesi var.

## 26 Aralık 2026 · Mühürlü kitapların Suhuf görünürlüğü

7e98d9f3 korumalı önizlemesi doğrulandı. Kitaplık kartlarında yalnızca eser kimliği, başlık ve yazar gösteriliyor. Aynı esere ilişkin birden fazla mühür tek kartta temsil ediliyor. Örnek bir mühürle yapılan yerel denemede kart gizlenince, kitaplık sekmesi kapatılınca veya mühür doğrulaması kalkınca önceden paylaşılan bağlantı artık o kartı göstermedi. 463 test ve yerel önizleme senaryosu geçti. Ortak günlük değişmedi. Sırada katalogdan kitaplığa eklenen ücretsiz baskılarla satın alma bekleyen baskıların ayrımı var.

## 26 Aralık 2026 · Klasik kitaplığında oturum ve baskı durumu

7e98d9f3 önizlemesi doğrulandı. Kitaplık okunurken ve baskı eklenirken üye ve oturum birlikte doğrulanıyor. Hesap veya oturum değiştiğinde eski fiyatlar ve kitaplık durumları yeni sorguya kadar gösterilmiyor. Yerel denemede ücretsiz baskı kitaplığa girdi, ücretli baskı beklemede kaldı. Sonradan ücretsiz olan baskı onayla eklendi, fiyat tekrar yükseldiğinde edinilmiş baskı korundu. 464 test ve yerel edinim senaryosu geçti. Ödeme yapılmadı. Ortak günlük değişmedi. Sırada katalogda fiyat değiştiğinde açık kalan ekleme düğmesinin davranışı var.

## 26 Aralık 2026 · Açık katalogda fiyat değişikliği

E272521f önizlemesi doğrulandı. Üyenin henüz eklemediği baskıda da ekleme öncesi gösterilen fiyat katalogla karşılaştırılıyor. Fark varsa kayıt başlatılmıyor, fiyat yenileniyor ve okurun yeniden seçmesi bekleniyor. Eksik veya geçersiz fiyat işlem başlatmıyor. Bu kontrol ve kayıt iki ayrı sorgudur. Arada değişiklik olursa edinim durumuna veritabanındaki son fiyat karar verir. Ödeme işlemi yok. 465 test ve iki yerel veritabanı senaryosu geçti. Ortak günlük değişmedi. Sırada stüdyo kataloğundaki fiyat ve kapak taslaklarının önizleme ve geri yükleme denetimi var.

## 26 Aralık 2026 · Kapak ve fiyat yedeğini karşılaştırma

1cb56ae5 korumalı önizlemesi doğrulandı. Katalog düzenleyicisinde yedek açılınca kapak, form fiyatı ve yedek fiyatı ayrı bir önizlemede gösteriliyor. Forma aktarma ve taslağı kaydetme ayrı adımlar. Vazgeçmek formu değiştirmiyor. 465 test ile beş yerel Chrome denetimi geçti. Örnek kapak görüntüsü, ücretsiz fiyat ve özel kapaksız yedek dosyası sınandı. Ortak günlük değişmedi. Sırada stüdyoda EPUB içeriği ve çalışma sürümü geri yüklenirken farklı eserlerin ayrımını denetlemek var.

## 26 Aralık 2026 · EPUB çalışma sürümünün bütünlüğü

28a2972f önizlemesi doğrulandı. Yeni yerel EPUB sürümlerinde dosyanın içerik özeti saklanıyor. Açma ve dışa aktarma sırasında aynı boyutta farklı bir dosya tespit edilirse işlem duruyor. Önceki sürümler eski kimlik ve boyut denetimiyle açılabiliyor. Kontrol rafı listelerken tüm dosyaları okumuyor. 465 test ve beş yerel Chrome denetimi geçti. Ortak günlük değişmedi. Sırada en yeni dosya bozulduğunda önceki sağlam sürüme yönlendirmeyi denetlemek var.

## 26 Aralık 2026 · Önceki EPUB taslağına dönüş

aa320bbc önizlemesi doğrulandı. Yerel EPUB taslağı açılamadığında stüdyo aynı üyenin aynı baskıya ait bir önceki kaydını sunuyor. Kullanıcı “Önceki sürümü dene” düğmesine basınca dosya yeniden denetleniyor. 465 test ve beş yerel Chrome denetimi geçti. Ortak günlük değişmedi. Sırada stüdyodaki 15 günlük çalışma süresi ve 5 günlük uzatma var.

## 26 Aralık 2026 · Yayınevi çeviri planı için çevrimdışı izin denemesi

53165f78 önizlemesi doğrulandı. Stüdyo takviminde 15 günlük süre ve ilk bitişten itibaren tek 5 günlük uzatma testleri geçti. K06 için scripts/studioDelivery.mjs içindeki samplePublisherPlan ve checkPublisherPlan, kaynak sürümünü, güncel yayınevi iznini ve sıralı onayı ayrı yapay kayıtlarla denetliyor. Dil sırası değişince yeni onay gerekiyor. İzin iptali onayı geçersiz kılıyor. Kuyruğa veya veritabanına yazılmıyor. 467 test geçti. Sırada stüdyo çalışma planında baskı değişimlerinin denetimi var.

## 26 Aralık 2026 · Çeviri önerilerinde baskı seçimi

24e54a7f önizlemesi doğrulandı. Stüdyoda “Çalışma planını izle” seçiliyken arama yapmak veya sayfa değiştirmek artık önceki baskıyı sabitlemiyor. Elle seçilen baskı ise plan değişse de korunuyor. Raftan kaldırılmışsa başka bir baskının önerileri yerine uyarı çıkıyor. Aynı dilde iki baskıyla arama konumlarının ayrımı dahil 468 test geçti. Ortak günlük değişmedi. Sırada yayıncı oturumu değiştiğinde çeviri önerisi okuma yetkisinin yeniden denetlenmesi var.

## 26 Aralık 2026 · K06 karar kimlikleri

4f3050cc önizlemesi doğrulandı. Okura açık çeviri önerileri yalnız etkin, yerel olmayan ve seçilen baskıya ait metinlerden oluşuyor. Stüdyo oturumu değiştiğinde kişisel çalışma alanı kapanıyor. K06 çevrimdışı denemesinde yeniden izin verildiğinde hem izin hem ona bağlı plan onayı yeni kimlik alıyor. Yalnız onay yenilenirse izin kimliği korunuyor. Aynı kararın tekrar kontrolü kimlikleri değiştirmiyor. Kaynak sürümü içerik değişikliğine ayrıldı. 469 test geçti. Sırada okur çevirilerinin farklı baskılar arasında sayfalama denetimi var.

## 26 Aralık 2026 · Okurun çeviri karşılaştırması

3c5ffd54 önizlemesi doğrulandı. Okur sayfasında çeviri önerileri altışar kaynak metin halinde gösteriliyor. Dil seçimi sayfalamadan önce uygulanıyor. Aynı kaynağın önerileri ve karşılaştırmaya katılan kişisel taslakları ayrılmıyor. Üstte ve altta gezinme var. Dil, hesap ya da taslak tercihi değişince ilk sayfaya dönülüyor. Bu değişiklik ekrana çizilen metin sayısını azaltıyor. Veriler yine tüm sayfalar alınarak gruplanıyor. 470 test geçti. Ortak günlük değişmedi. Sırada kitap sayfasında taslaktan çeviri karşılaştırmasına geçişin denetimi var.

## 26 Aralık 2026 · Kayıtlı çeviriyi karşılaştırma

94958d88 önizlemesi doğrulandı. Eksiksiz ve kayıtlı çeviride “Bu taslağı karşılaştır” aynı kaynağın bulunduğu sayfayı açıyor. Seçili kopya işaretleniyor ve “Taslağa dön” düzenleyiciye geri götürüyor. Kaydedilmemiş değişiklikler eski kopya gibi gösterilmiyor. Yinelenen kopyalarda görünür sürüm bulunuyor. 471 test geçti. Son görünürlük düzenlemesinden sonra 13 çeviri testi tekrar geçti. Ortak günlük değişmedi. Sırada çeviri taslaklarının hesap değişimi ve başka sekmeden silinmesi durumlarını denetlemek var.

## 26 Aralık 2026 · Çeviri taslağının sekmeler arasında korunması

7a6e8b91 önizlemesi doğrulandı. Diğer sekmede kaldırılan sürüm açık düzenleyicideki metni silmiyor. Kayıt seçimi ve paylaşım önizlemesi kapanıyor, okur metni yeniden kaydedebiliyor. Hesap ve baskı değişiklikleri ayrı izleniyor. Sayfaya dönünce yerel liste yenileniyor. 472 test geçti. Doğrudan silme senaryosuyla altı raf testi yeniden geçti. Ortak günlükte yeni kayıt yok. Sırada çevrimdışı toplu denetim ve kalan önizleme işlerinin önceliklendirilmesi var.

## 26 Aralık 2026 · Çevrimdışı toplu denetim

51cf6a28 önizlemesi doğrulandı. Birim paketi, 16 geçici veritabanı senaryosu ve altı Chrome denetimi geçti. Çeviri taslakları artık iki ayrı tarayıcı belgesi arasında gerçek yerel depolama olaylarıyla da sınanıyor. Bu denetimlerin kapsamı dışında kalan canlı oturumlar ve dış servisler kullanılmadı. Ortak günlük değişmedi. Öncelik kitap sohbetinde oturum değişirken görünen adların ve etkinlik taslaklarının ayrımında. Ardından Suhuf görünürlük değişiklikleri ve mühürlü kitaplığa dönüş akışı denetlenecek.

## 26 Aralık 2026 · Kitap sohbetinde geç gelen yanıtlar

9575a033 önizlemesi doğrulandı. Gönderim sırasında oturumun değiştiği ya da etkinlik puanının yetersiz kaldığı anlaşılırsa daha önce başlamış bir liste sorgusu eski adları veya puanı geri getiremiyor. Başarılı gönderimde de önceki sorgu geçersiz kalıyor. Olağan gönderim hatalarında liste yenilenmeye devam ediyor. Taslaklar kitap, hesap ve yanıt verilen etkinlik kapsamında kalıyor. 473 test geçti. Ortak günlük değişmedi. Sırada Suhuf görünürlük değişiklikleri ve mühürlü kitaplığa dönüş var.

## 26 Aralık 2026 · Suhuf gizlilik değişiklikleri

cf6410e5 önizlemesi doğrulandı. Profil ayarları kaydedildiğinde aynı tarayıcıda ve aynı site adresinde açık ziyaretçi sayfaları, alıntılardaki değişiklikleri de alabilmek için görünürlüğü yeniden denetliyor. Sekmeler arasında yalnızca yenileme sinyali taşınıyor. Gizli sekmeler görünür olmayı bekliyor, açık düzenleyici korunuyor. Sekmeler arası iletişimi desteklemeyen tarayıcılarda önceki sekmeye dönüş denetimi sürüyor. Bu özellik başka cihazlara bildirim göndermiyor. 474 test geçti. Ortak günlük değişmedi. Sırada mühürlü kitaplığa dönüş akışı var.

## 26 Aralık 2026 · Mobilde mühür ekledikten sonra taslağa dönüş

bea028d5 önizlemesi doğrulandı. Açık mühür uyarısı artık sekme görünür olduğunda ve tarayıcı geçmişinden geri dönüldüğünde de doğrulama başlatıyor. Gizlenirken önceki sorgu iptal ediliyor. Odak ve görünürlük olayları birlikte gelirse devam eden kontrol tekrarlanmıyor. Taslak kendiliğinden gönderilmiyor. 475 yerel test geçti. Ortak günlük değişmedi. Sırada klasikler kitaplığının mobil sekmeye dönüşte durum ve fiyat yenilemesi var.

## 26 Aralık 2026 · Klasikler kitaplığına mobil dönüş

81396078 önizlemesi doğrulandı. Sekme gizlendiğinde kişisel kitaplık görünümü temizleniyor ve bekleyen sorgu iptal ediliyor. Görünürlük, odak ve geçmişten dönüş olayları çakıştığında aynı anda tek sorgu çalışıyor. Önceki sorgudan geç gelen fiyat yeni sonucun yerini alamıyor. 476 test geçti. Ortak günlük değişmedi. Sırada profil kitaplığında bekleyen baskılar ve güncel tutarların ayrı denetimi var.

## 26 Aralık 2026 · Bekleyen baskıların tutarı

c00adf30 önizlemesi doğrulandı. Deneme kataloğu kitaplıkla birlikte döndüğünde bekleyen baskıların toplamı son katalog fiyatıyla hesaplanıyor. Ücretsiz olan baskı kullanıcının onayına kadar bekliyor. Eksik veya başka eserle eşleşen baskı toplama katılmıyor. Edinilmiş nüshalar ve kalıcı kayıtlar değişmiyor. 477 test geçti. Ortak günlük değişmedi. Sırada profil aramasında deneme rafıyla mühürlü nüshaların ayrı gösterilmesi var.

## 26 Aralık 2026 · Kitaplıkta arama sonuçlarına geçiş

d61928e5 önizlemesi doğrulandı. Profilde arama veya dil seçimi yapıldığında eşleşen bölümlere doğrudan bağlantılar çıkıyor. Hesaptaki klasikler, deneme rafı, mühürlü nüshalar, popüler kitaplar ve iki taslak türü ayrı sayılıyor. Mühür kodları bağlantılarda yer almıyor. 478 test geçti. Ortak günlükte yeni kayıt yok. Sırada profil aramasının sekme ve hesap değişiklikleri sırasında korunması ile gizliliği var.

## 26 Aralık 2026 · Mühürlü kitaplıkta oturum değişimi

e2bd792f önizlemesi doğrulandı. Profil sekmesi gizlendiğinde mühürlü nüshalar arama sonuçlarından ve önerilerden çıkarılıyor. Dönüşte aynı sorgu ve dil seçimi korunarak nüshalar yeniden okunuyor. Hesap veya oturum değiştiğinde önceki sorgunun yanıtı kullanılmıyor. Bu denetim mühür ekleme isteği göndermiyor. 479 yerel test geçti. Ortak günlük değişmedi. Sırada profil sayfasındaki yerel medya taslaklarının sekme geçişleri var.

## 26 Aralık 2026 · Profilde yerel taslakların gizlenmesi

581dc067 önizlemesi doğrulandı. Profil sekmesi gizlenince yazı, çeviri ve medya taslakları arama görünümünden çıkarılıyor. Cihazdaki kayıtlar silinmiyor. Geri dönüldüğünde liste güncel hesap için tekrar okunuyor. Önceki hesapta başlamış medya sorgusunun sonradan gelen sonucu kullanılmıyor. 480 test ve altı Chrome denetimi geçti. Ortak günlük değişmedi. Sıradaki iş önizlemenin kalan gereksinimlerini kabul ölçütleriyle karşılaştırmak ve kullanıcı kararı gerektiren adımları ayırmak.

## 26 Aralık 2026 · Stüdyoda örnek baskı incelemesi

f4bf2ab1 önizlemesi doğrulandı. Korumalı deneme stüdyosunda önceki ve yeni katkıları karşılaştıracak bir ekran eksikti. Suda Kalan Gök ikinci ve üçüncü baskıları aynı çevrimdışı örnek kayıtlarından görüntüleniyor. 481 test geçti. Ortak günlük değişmedi.

Oturumlu iki ayrı test hesabıyla hizmet üzerinde doğrulama henüz yapılmadı. Gerçek sözleşme, başvuru kararı, ödeme, mağaza ve dış aktarım bu denemenin dışında kalıyor. Örnek baskı incelemesinde sırada izinli yanıt dizisini ana katkının altında, izinsiz yanıtı göstermeden sınamak var.

## 26 Aralık 2026 · Örnek baskıda izinli yanıt dizisi

fe3adce6 önizlemesi doğrulandı. “İki ayrı gök” şerhinin altına, çevrimdışı örneğin izinli yanıt dizisi eklendi. Sunucu yalnız iki örnek yazarın görünen adını, yanıt metinlerini ve dizideki ilişkiyi hazırlıyor. İzin verilmeyen yanıt metni ve onay kayıtları tarayıcıya aktarılmıyor. 482 test geçti. Ortak günlükte değişiklik yok. Sırada yalnız devam iletisinin seçildiği alternatif baskı örneğini aynı kurallarla denetlemek var.

## 26 Aralık 2026 · Bağımsız devam iletisi

8cf8393f önizlemesi doğrulandı. Örnek baskı incelemesinde yalnız devam iletisi seçildiğinde sunucu ilk yanıtın metnini ve yazarını sayfaya göndermiyor. Tam dizi farklı bir örnek olarak ayrı sekmede açılıyor. 483 test geçti. Studio izin ve onay kimliklerinin yenilenmesini, eski planın başlatılmamasını ve yeniden denemede iş sayısının sabit kalmasını doğruladı. Yanıt bekleyen soru yok. Sıradaki denetim örnek baskı ile seçim arşivinde kaldırılan ve askıya alınan yanıtların görünürlüğü.

## 26 Aralık 2026 · Arşivde güncel yanıt görünürlüğü

a75329f4 önizlemesi doğrulandı. Okur penceresinin gezinme geçmişi artık eski katkı ve yanıt metinleri yerine kayıt kimliklerini saklıyor. Güncel listede askıya alınan kök yanıt görünmüyor. Geri çekilen yanıtın adı ve metni gösterilmiyor, görünür devamların puanı korunuyor. Yapay örneklerde de askı ve geri çekme kontrolleri geçti. 484 test geçti. Ortak günlük değişmedi. Sırada arşivdeki baskı bağlantılarının aynı eserin farklı dil ve baskılarına dönüşünü kontrol etmek var.

## 26 Aralık 2026 · Arşiv bağlantısında doğru çeviri ve baskı

5a0fadbd önizlemesi doğrulandı. Eser yönlendirmesi seçili çevirinin kodunu kaybediyor, bağlantılı katkının kaynak sayfasına dönüşü ise yayımlandığı baskının numarasını taşımıyordu. İki yol da artık çeviriyi, baskı numarasını ve katkı kimliğini birlikte koruyor. Aynı dilde ikinci çeviri, kapak bağlantısı ve farklı baskıya yanlış eşleşmeme dahil 485 test geçti. Ortak günlük değişmedi. Sırada kitap dili değiştirilirken arşivdeki konumun korunması var.

## 26 Aralık 2026 · Dil değiştirilirken arşiv konumu

843b0ca0 önizlemesi doğrulandı. Arşiv bağlantısından gelen okur kitap dilini değiştirince aynı baskı ve varsa katkı kimliği yeni çevirinin adresine ekleniyor. Kitaplık işlemi, kişisel taslak ve hatalı numaralar aktarılmıyor. 486 test geçti. Ortak günlük değişmedi. Sırada arşiv filtresinin oturumu kapalı okurlara gösterdiği sonuçların denetimi var.

## 26 Aralık 2026 · Ortak arşiv ve kişisel baskı bildirimi

6b79e3ef önizlemesi doğrulandı. Ortak baskı bağlantısı yanlışlıkla yalnız üyenin yazılarını süzüyor, misafir boş liste görüyordu. Artık ortak bağlantı o dildeki tüm görünür katkıları açar. Bildirimden gelen üye kendi katkılarını görür. Oturumu kapalıysa aynı baskının açık katkıları ve giriş seçeneği görünür. Dil değişiminde bu ayrım korunur. 488 test geçti. Ortak günlük değişmedi. Sırada katalogda değişen fiyat ile kitaplığa ekleme arasındaki tutarlılık kontrolü var.

## 26 Aralık 2026 · Kitaplığa eklerken fiyatın değişmesi

cd53f867 önizlemesi doğrulandı. Katalog kontrolünden sonra fiyat değişirse kitaplık kaydının yanlış durumla açılmasını önlemek için add_classic_offer fiyatı aynı işlem içinde kilitleyip yeniden karşılaştırıyor. Uyuşmazlıkta kayıt yapılmadan 409 PRICE_CHANGED döner. Eski yönteme otomatik dönüş yok. Yeni SQL dosyası yalnız bellekteki test veritabanında çalıştırıldı. Kalıcı veritabanına uygulanmadı. Kitaplık yazımı açılmadan önce bu dosya gereklidir. Korumalı önizlemede seçimler sekmede kalır.

Birim testleri ve 16 çevrimdışı senaryo geçti. Fiyatın iki yönde değişmesi, bekleyen kaydın korunması, geçersiz fiyat ve yetki denetimleri sınandı. Ortak günlük değişmedi. Sırada örnek kitaplıkta sekme değişiminden sonra eski fiyatla işlem yapılmamasının tarayıcıda denetlenmesi var.

## 26 Aralık 2026 · Sekmeye dönüşte fiyat kontrolü

c41326ba önizlemesi doğrulandı. Pencere odağı geri geldiğinde fiyat sorgusu tamamlanana kadar önceki seçim durumu temizleniyor. Örnek katalogdan kaldırılmış bir baskı eski kitaplık fiyatıyla seçilemiyor. Mühürlü kitaplar da aynı yenileme mekanizmasını kullanıyor. Chrome denemesinde ücretsiz baskının ücretli olması, eski fiyatın sorgu sırasında kullanılmaması ve geri dönüldüğünde katalogdan kalkan baskının indirme bağlantısının kapanması doğrulandı. 488 birim testi ve altı tarayıcı senaryosu geçti. Ortak günlük değişmedi. Sırada katalogdaki fiyat yenileme sırasında açık kalan okuma ve indirme bağlantılarının kontrolü var.

## 26 Aralık 2026 · Okuma ve indirme sırasında fiyat doğrulaması

33e21eb2 GitHub dalında doğrulandı. Vercel listesinde görünen son hazır sürüm c41326ba. Fiyat yenilenirken, sorgu başarısızken veya örnek katalogda baskı bulunamazsa okuma ve EPUB bağlantıları bekletiliyor. Sunucu geçersiz fiyatı ücretsiz saymıyor. Mevcut üyelikte edinilmiş baskının yalnız fiyatı değiştiyse okuma hakkı korunuyor. 489 birim testi ve altı tarayıcı denemesi geçti. Ortak günlük değişmedi. Sırada korumalı önizleme sırasını ve profil kitaplığındaki okuma bağlantılarını doğrulamak var.

## 26 Aralık 2026 · Profil kitaplığında baskı doğrulaması

161ace80 korumalı önizlemesi doğrulandı. Örnek katalogda artık bulunmayan, eser veya dil bilgisi değişen ya da fiyatı doğrulanamayan baskı, profil kitaplığında doğrulama bekleyenler arasında gösteriliyor. Okuma ve indirme bağlantıları gizleniyor. Hesaptaki sahiplik değişmiyor. Yalnız fiyat değişmişse okuma hakkı devam ediyor. 490 birim testi ve altı tarayıcı denemesi geçti. Ortak günlük değişmedi. Sırada okur alanında yanıt zincirleri ile baskıya öneri yetkilerinin birlikte denetlenmesi var.

## 26 Aralık 2026 · Yanıt dizilerinde baskıya öneri ve oturum

f1147bc0 önizlemesi doğrulandı. Öneri formu hesap veya oturum değişince seçimleri sıfırlıyor. Form kapanınca bekleyen isteğin sonucu yeni forma taşınmıyor. Sunucu eksik, eski veya farklı oturumdan gelen öneriyi içeriği okumadan reddediyor. Ana katkı sahibinin yetkisi ve dizinin güncelliği ayrıca veritabanında denetleniyor. 491 birim testi, replyAuthor ve previewDatabase çevrimdışı senaryoları geçti. Gerçek bildirim gönderilmedi. Ortak günlük değişmedi. Sırada bağlı yanıtlarda silme ve oy işlemlerinin aynı oturum denetiminden geçtiğini doğrulamak var.

## 26 Aralık 2026 · Oy ve silme onayında hesap değişimi

474cd2cb korumalı önizlemesi doğrulandı. Ana katkı ve yanıt oylaması ile silme onayı artık oturum değiştiğinde sıfırlanıyor. Sunucu üye veya oturum eşleşmiyorsa istek gövdesini okumadan işlemi reddediyor. Örnek oylama ayrı çalışmaya devam ediyor. 494 birim testi ile replyVote ve previewDatabase çevrimdışı denemeleri geçti. Ortak günlükte değişiklik yok. Sırada şikâyet ve itiraz işlemlerinde oturum değişimi denetimi var.

## 26 Aralık 2026 · Şikâyet ve itiraz oturumları

6a7304e0 korumalı önizlemesi doğrulandı. Şikâyet ve itiraz gönderimi, inceleme listesi, yayıncı oyu ve yöneticinin itiraz kararı artık hem hesap hem oturum eşleşmesi gerektiriyor. Aynı üye tekrar giriş yaptığında eski inceleme formu ve seçili karar taşınmıyor. Beş işlemde eski oturum ve eksik başlık örnekleri reddedildi. 499 birim testi ve iki çevrimdışı yayıncı denemesi geçti. Ortak günlük değişmedi. Sırada inceleme ekranındaki görsel, ses ve video erişimi için aynı oturum kontrolü var.

## 26 Aralık 2026 · Şikâyet medyası

1cd84e79 korumalı önizlemesi doğrulandı. İnceleme ekranındaki görsel, ses ve video istekleri hesap ve oturum birlikte doğrulanmadan dosya sorgusuna geçmiyor. Üyelikten çıkıldığında inceleme bağlantısı kullanılamıyor. Kitapta görünür medya için ayrı okuma yolu korunuyor. 500 birim testi geçti. Gerçek dosya veya hesap kullanılmadı. Ortak günlük değişmedi. Sırada yayıncı başvurularını, kabul kayıtlarını ve sözleşme düzenleyicisini oturum değişiminde denetlemek var.

## 27 Aralık 2026 · Yayıncı başvurusu ve sözleşme denetimi

5463cf74 korumalı önizlemesi doğrulandı. Başvuru listesi, sesli kabul, yönetici kararı, itiraz listesi ve sözleşme işlemleri artık aynı hesapla açılmış eski oturumu da reddediyor. Her iki yönetim ekranında oturum değişince inceleme sıfırlanıyor. Örnek sözleşme ayrı kaldı. 500 birim testi ve üç çevrimdışı yayıncı senaryosu geçti. Gerçek kayıt, bildirim ve bağlantı kullanılmadı. Ortak günlük değişmedi. Sırada yayıncı adayının sözleşmeyi görüntüleme, sesli kabul ve başvuru gönderme adımlarının kontrolü var.

## 27 Aralık 2026 · Sesli kabulde çok satırlı sözleşme

4d621db3 önizlemesi doğrulandı. Ses dosyasıyla birlikte düz metin gönderildiğinde satır sonları değişiyor, aynı sözleşme yanlışlıkla güncellenmiş sayılabiliyordu. Form artık sözleşmeyi JSON metniyle aynen iletiyor. Sunucudaki kesin metin karşılaştırması korunuyor. Oturum değişince eski form ve ses seçimi kapanıyor. Yapay sesle farklı satır sonları, geçersiz metin ve eski oturum denendi. 501 birim testi ve iki çevrimdışı başvuru senaryosu geçti. Ortak günlük değişmedi. Sırada sözleşme gerçekten değiştiğinde adayın yazdığı başvuru bilgilerini kaybetmeden yeni metni inceleyebilmesi var.

## 27 Aralık 2026 · Başvuru sırasında değişen sözleşme

28802af5 korumalı önizlemesi doğrulandı. Sözleşme başvuru sırasında değişirse sunucu 409 AGREEMENT_CHANGED döndürüyor. Başvuru formunda yazılı alanlar yerinde kalıyor. Önceki onay ve ses seçimi kaldırılıyor, yeni metin yükleniyor. Yeniden onay ve ses seçimi olmadan gönderim yapılmıyor. Bağlantı hatasında formu kapatmadan tekrar deneme olanağı var. 501 birim testi ve çevrimdışı submitPublisher senaryosu geçti. Yeni form davranışı için etkileşimli tarayıcı denemesi henüz yapılmadı. Ortak günlük değişmedi. Sonraki iş bu geçişi yapay verilerle tarayıcıda denemek.

## 27 Aralık 2026 · Yayıncı formunun tarayıcı denemesi

40ae8789 önizlemesi doğrulandı. Gerçek başvuru bileşeni geçici Chrome profilinde, yapay ses dosyaları ve yerel yanıtlarla çalıştırıldı. Sözleşme değişiminden sonra ilk yenileme başarısız oldu. Yeniden denendiğinde yazılı bilgiler korundu, eski ses ve kabul kaldırıldı. Yeni metin onaylanmadan ikinci gönderim yapılmadı. Aynı hesapla yeni oturumda alanlar temizlendi. 501 birim testi geçti. Ortak günlük değişmedi.

Tekrar denemek için React ve React DOM 19.2.4 ile esbuild-wasm 0.25.12 ayrı test klasöründe tutuluyor. Komut `node tests/publisherFormBrowser.mjs ../kevser-form-test/node_modules`. Sonraki adım önizleme kapsamındaki kalan işleri son kullanıcı kararlarıyla karşılaştırmak ve bitiş denetimi yapmak.

## 27 Aralık 2026 · Korumalı önizleme denetimi tamamlandı

b799cb24 hazır. Tüm birim testleri, 16 geçici veritabanı senaryosu ve 7 Chrome denemesi yeniden geçti. Kapsam ve açık sınırlar [kabul belgesinde](onizleme-kabul.md). Ortak günlükte son kontrol edilen konum t.0 / 49521, değişiklik zamanı 2026-12-26T20:16:34.703Z. Bekleyen teknik soru görülmedi. Sonraki aşama ayrı deneme hesaplarıyla kabul ve kullanıcı kararıyla planlanacak hizmet bağlantılarıdır. Üretim, alan adı ve gerçek kayıtlar değiştirilmedi.

## Özel kitap yönetimi · İlk revizyon

Yönetim konsoluna /tr/admin/kitabim eklendi. Kitap sahibi ve yönetici kontrolünden sonra dört bölüm VDS üzerinde çalışan yerel düzenleyiciye ayrı sekmede geçiş sağlıyor. Kişisel dosyalar sunucuya taşınmadı. Ön söz ve ad düzenleme, arşiv birleştirme, renkler, notlar, HTML ve EPUB işlemleri yereldir. Yapay arşivde yeni gönderi ile ikinci sayfanın oluşması, eski işaret ve düzeltmelerin korunması, iki ön sözün EPUB ve HTML çıktısı ve Chrome üzerinde ön söz sıralaması denendi. Oturum gerektiren yönetim ekranı gerçek hesapla denenmedi. Sonraki adım yazarın tasarım revizyonu.

## 27 Aralık 2026 · Yazılı katkıda üye değişimi

Gerçek ContributionDesk ve katki.html, kitap sayfasındaki oturum anahtarıyla geçici Chrome profilinde sınandı. İki yapay üye sırayla giriş yaptığında kaydedilmemiş metin temizlendi. Üyeler kendi kayıtlı sürümlerini açabildi ve kalan günlük hakları ayrı gösterildi. 1366×768 ve 390×844 pencere boyutları geçti. Kimlik ve sunucu yanıtları yapaydır. Gerçek hesap kullanılmadı.

Komut: `node tests/memberDraftBrowser.mjs ../kevser-form-test/node_modules`. Dar pencere için sonuna `390,844` eklenir. Sonraki iş Rubailer kartlarında yön tuşlarını, dokunmatik kaydırmayı ve büyütülmüş görünümden dönüşü sınamak.

## 27 Aralık 2026 · Okur kartlarında hızlı geçiş

Büyütülen katkıyı kapatıp hemen Tümünü gör seçildiğinde önceki pencerenin gecikmiş kapanma olayı yeni galeriyi boşaltabiliyordu. Artık pencere tekrar açıldıysa bu olay dikkate alınmıyor.

Gerçek ReaderBook ve stil dosyasıyla 68 yapay katkıda ilk ve son üçlü arasında dönüş, ileri ve geri kaydırma, dikey hareket, iptal, düğme üzerindeki hareket, metni büyütme, küçültme ve 68 kartı açma geçti. Chrome komutu `node tests/readerCardsBrowser.mjs ../kevser-form-test/node_modules`. İkinci denemede sonuna `390,844` eklendi. Dokunma olayları yapaydır. Kart ve yanıtlarla ilgili 32 birim testi de geçti. Sonraki adım yanıt dizisinde yazar yetkisi, yanıt puanı ve geri dönüş.

## 27 Aralık 2026 · Yanıt dizisinde üç ayrı üye

readerCardsBrowser.mjs artık kitap sayfasının yanıt koşulunu ReaderBook ve DiscussionReply ile birlikte çalıştırıyor. Asıl katkı ve ilk yanıt sahibi için yanıta yanıt alanı açıldı, tür ile ilgili bölüm sabit kaldı. Üçüncü üye uyarıyı gördü. Asıl metnin artı ile açılması ve dizi kapatılınca katkıya dönüş doğrulandı. 1280 asıl puan, 5 yanıt ve 2 devam puanıyla 1287 genel puan, 7 yanıt genel puanı görüldü.

İki Chrome boyutu ve 29 birim testi geçti. Yalnız arayüzde yapay oturum kullanıldı, sunucuya yanıt gönderilmedi. Sırada oy ve silme pencerelerinde onay, iptal ve tekrar deneme var.

## 27 Aralık 2026 · Oy ve silme pencereleri

readerCardsBrowser.mjs içinde VoteDialog ve RemoveReaderItem iki pencere boyutunda yapay yanıtlarla çalıştırıldı. Kalan 80 olumlu puanın mühürlü katkıda +320, yanıtta +80 olarak önizlenmesi ve doğru hedefe yalnızca 80 puanın gönderilmesi doğrulandı. Kayıp onay yanıtında ikinci bir oy gönderilmeden güncel bakiye okundu. İptal, ana katkı ve tek yanıt için farklı silme uyarıları, başarısız işlemden sonra yeniden onay da geçti. Gerçek oy, silme veya bildirim yok. İlgili 18 birim testi geçti.

Sonraki adım baskı seçimi penceresindeki eşik, yayımlanmış katkı arşivi ve geri dönüş.

## 27 Aralık 2026 · Baskı seçimi ve arşiv

readerCardsBrowser.mjs iki Chrome pencere boyutunda 39 nitelikli katkıdan 40'a geçişi, ilk 20 açıklamasını ve örneğin sıfırlanmasını doğruladı. Yapay kayıtlarda 2–4. baskı kapakları, geri çekilen katkının gizlenmesi, seçim puanına göre sıralama, katkıdan aynı baskıya dönüş ve seçilen dilde boş baskı denendi. 5. baskı için 75 eşiğinde 38 yer gösterildi. 24 ilgili birim testi geçti. Gerçek baskı oluşturulmadı.

Sonraki iş kitap sohbetinde misafir ve üye ayrımı, etkinlik oluşturma eşiği ve duyuruya yanıt.

## 27 Aralık 2026 · Kitap grubu ve etkinlikler

Sohbet kapatılıp hemen açıldığında önceki kapanışın mesajları temizleyip ekranı yükleniyor durumunda bırakabildiğini Chrome'da doğruladık. Kapanış artık yalnız pencere gerçekten kapalıysa işleniyor.

readerCardsBrowser.mjs ve readerRoom.jsx ile iki pencere boyutunda misafire gizlenen adlar, üyeye görünen adlar, 0 puanla etkinliğe yanıt, 399 puanda eksik puan uyarısı, 400 puanda etkinlik oluşturma ve bağlantı doğrulaması geçti. 26 ilgili birim testi geçti. Gönderimler yalnızca tarayıcı belleğinde sınandı.

Sonraki iş Suhuf sekme gizliliği ve üç sosyal aktarım seçeneğini yapay verilerle denemek.

## 27 Aralık 2026 · Suhuf sosyal kaynak önizlemesi

a90456c7 ile sohbet düzeltmesi korumalı önizlemede hazır. SuhufSources çevrimdışı olarak X, YouTube, Reddit ve Facebook için yalnız kaynak sekmesi, kaynakla birlikte ana akış ve taslak seçeneklerinde sınandı. Kaynak herkese açık değilse taslakta kaldı. Kaynak sekmesi, ana akış ve tüm sayfa ayrı ayrı gizlendiğinde gösterilen hedefler doğrulandı. readerCardsBrowser.mjs iki Chrome boyutunda ve 56 ilgili birim testi geçti. Dış hizmete istek çıkmadı.

Sıradaki iş Suhuf profilinin ziyaretçi görünümünde sekme sırası ve tekil içerik gizliliği, ardından mühürlü kitaplık.

## 27 Aralık 2026 · Suhuf ziyaretçi önizlemesi

readerVisitor.jsx gerçek Suhuf bileşeninde yapay bir üyenin Katkılar sekmesini başa taşımasını, Yanıtlar sekmesini gizlemesini ve sekiz katkıdan birini kapatmasını deniyor. Ziyaretçi önizlemesinde Tümünü göster seçilince yalnız yedi katkı görünür kaldı. Taslak görünmedi, yayımlanmış yazı göründü. Profil kapatılınca sekmeler ve yazılar kaldırıldı. İki Chrome pencere boyutu ile 18 birim testi geçti. Deneme cihazdaki önizlemeyle sınırlıydı, gerçek hesap ayarı değişmedi.

Sonraki iş mühürle kitap ekleme, kitaplıktan okur alanına dönüş ve katalog denetimleri.

## 27 Aralık 2026 · Mühür ve okur alanına dönüş

Devlet denemesinde Rubailer mührü ve tekrarlanan nüsha eklenmedi. Yunanca ve İngilizce nüshaların bağlantıları doğru baskılara yöneldi, iki nüshada oy gücü ×4 kaldı. Okur sekmesine dönülünce yapay mühür yeniden doğrulandı ve gönderim için ayrıca onay istendi. Masaüstü ve mobil boyutta Chrome denemesi ile 16 birim testi geçti. Gerçek hesap kullanılmadı.

Sonraki iş katalog gezintisi ve yayıncı stüdyosu denemeleri.

## 27 Aralık 2026 · Katalog gezintisi

Chrome’da masaüstü ve mobil boyutlarda örnek baskılarla Klasikler ve Popüler Kitaplar bileşenleri sınandı. Devlet’in özgün ve İngilizce baskı bağlantıları, Ctrl ile iki dil, yazar araması, Kıyıda Bir Ev bağlantısı, tür filtresi, boş sonuç, çoklu seçim düğmesi ve filtreleri temizleme geçti. Bağlantı hedefleri yerel olarak kontrol edildi. 17 ilgili birim testi geçti.

Sonraki iş yayıncı stüdyosunda tek yanıt ve tüm dizi önizlemesini karşılaştırmak.

## 27 Aralık 2026 · Suda Kalan Gök yanıt denemesi

Stüdyoda seçilen devam iletisinde yalnız Okur B, tam dizide Okur A ve ardından Okur B göründü. İzinsiz örnek ikisinde de görünmedi. Üçüncü baskıda eski şerhi açıp ikinci baskıya dönünce aynı ayrım korundu. İki Chrome ekran boyutu ve 42 birim testi geçti. Yerel örneklerle çalışıldı, EPUB açılmadı ve dışarı veri gönderilmedi.

Sonraki iş stüdyo çalışma planının süre uzatma ve yeniden açma davranışını daha önceki testlerle karşılaştırmak. Yalnız eksik senaryoları ekle.

## 27 Aralık 2026 · Stüdyo planı ve hesap geçişi

İki yapay üyeyle stüdyoda 15 günlük plan başlatıldı. Tek uzatmayla 20 güne çıkınca uzatma düğmesi kalktı. Plan diğer üyede görünmedi, ilk üyeye dönünce uzatılmış hali açıldı. Tamamlama iptal edilince plan korundu, onaylanınca kapandı. Masaüstü ve mobil Chrome testleri ile ilgili 13 birim testi geçti.

Planlanan temel tarayıcı denetimleri tamamlandı. Sonraki turda yeni talep, önizleme hatası veya ortak günlükte yeni soru yoksa var olan testleri yineleme ve sırf kayıt için değişiklik yapma. Editör revizyonu ve koordinasyon takibi sürüyor.

## 28 Aralık 2026 · Yeni dilde ilk taslak

Studio sorusu üzerine scripts/firstTranslationDraft.mjs içinde çevrimdışı örnek hazırlandı. K06 kaynak izni ve dil planı ayrı tutuluyor. Site tek hedef dil için çeviri ve ilk baskı kimliklerini atıyor. Taslak kimliğine özel teslim onayı gerekiyor. K03 sonraki baskı seçimi değişmedi. Gerçek dosya aktarımı, yayın veya uç nokta açılmadı. Sonraki adım Studio örneğiyle uyumu kontrol etmek.

## 28 Aralık 2026 · K09 yayın adresi örneği

Studio’ya iletilen kurmaca İngilizce baskı için scripts/publicationExample.mjs güncel site kaydını olayla karşılaştırır. Geri çekilen veya hakkı biten yayının eski olayından adres üretilmez. Örnek yalnızca example.invalid üzerinde tanımlı tek baskıyı kapsar. Gerçek yayın kaydı ve dış bağlantı yok. Sonraki adım Studio geri bildirimini kontrol etmek. Yeni talep veya hata yoksa denemeleri tekrarlama.
