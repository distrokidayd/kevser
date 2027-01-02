# Kevser site ilerlemesi

## 2 Ocak 2027 19.00 UTC · Profilden arkadaşlara ve yazışmalara erişim

Profilde Mesajlar bölümüne Arkadaşlarım sekmesi eklendi. İki yönde de kabul edilmiş arkadaşlıkları gösteriyor. Özel mesaj özelliği açık olan önizlemede aynı yazışma geçmişi buradan da açılıyor. Bekleyen isteklerde mesaj düğmesi yok. Yerel Chrome 390×844 ve 1366×768 üzerinde yapay profil listesi ve geçmişe dönüş ile 4 birim testi geçti. Üretim ayarları değişmedi. Sırada arkadaş listesinde sayfa geçişi ve üyelik değişiminde eski listenin görünmemesini sınamak var.

## 2 Ocak 2027 18.45 UTC · Yazışma geçmişinde bağlantı kesintisi

Elle yenileme veya eski mesajları açma sırasında geçici ağ hatası olursa mevcut iletiler, okuma konumu ve taslak korunuyor. Erişim reddinde geçmiş yine kapanıyor. Chrome 390×844 ve 1366×768 üzerinde yapay bağlantı kesintisi ve tekrar denemeyle 50 iletiden 78 iletiye geçiş sınandı. API ve bellek içi PostgreSQL testleri geçti. Yalnız korumalı önizleme. Sırada okurun profilinden arkadaşlarına ve mevcut özel yazışmalarına ulaşma yolunu denetlemek var.

## 2 Ocak 2027 18.30 UTC · Özel yazışmada arkadaşlık değişimi

Arkadaşlık sona erdiğinde ilk erişim reddinde geçmiş ve yazma alanı kapanıyor. Yetki geri geldiğinde otomatik kontrol artık yazışmayı yeniden yüklüyor. Doğrulanamayan gönderim uyarısı elle yenilemeye kadar korunuyor, otomatik mesaj gönderilmiyor. Yerel Chrome 390×844 ve 1366×768, yapay API oturumu ve bellek içi PostgreSQL ile erişim iptali, geri dönüş ve yinelenen gönderim kontrolü geçti. Yalnız korumalı önizleme. Sırada özel mesajlarda eski iletiler yüklenirken geçici bağlantı hatasında konum ve taslak koruması var.

## 2 Ocak 2027 18.15 UTC · Erişilemeyen duyurunun yanıtları

Yanıtları getirmeden önce sunucu duyurunun aynı kitapta bulunduğunu kontrol ediyor. Duyuru erişilemezse eski metin ve gönderme formu kapanıyor. Okur taslağını kopyalayabiliyor, erişim düzelince yeniden deneyerek sürdürebiliyor. Yerel Chrome 390×844 ve 1366×768 üzerinde yapay 404 ve yeniden deneme senaryosu ile 24 oda testi geçti. Yalnız korumalı önizleme. Sırada özel mesaj penceresi açıkken arkadaşlık sona erdiğinde geçmiş ve gönderme yetkisinin kontrolü var.

## 2 Ocak 2027 18.00 UTC · Girişten sonra kitap sohbetine dönüş

Misafir giriş veya kayıt sonrası aynı baskı ve sohbet sekmesine dönebiliyor. Duyuru yanıtı için seçilen kayıt o kitaptan yeniden alınıyor. Kayıt bulunamazsa uyarı ve güncel duyurular açılıyor. Chrome 390×844 ve 1366×768 üzerinde yapay oturumla giriş iptali, dönüş, kayıp duyuru ve istemsiz gönderim olmaması sınandı. 21 oda testi geçti. Yalnız korumalı önizleme. Sırada duyurunun yanıtları açıkken silinmesi veya erişimin kalkması durumunda eski metnin ve yanıt formunun kontrolü var.

## 2 Ocak 2027 17.45 UTC · Oylamada dizideki yanıta dönüş

Misafir alt yanıtta Oyla dediğinde giriş dönüşü dizinin başına gidiyordu. Artık aynı baskıdaki ilgili yanıt yüklenince odak ona taşınıyor. Yoruma dön düğmesi dizinin başlangıcına dönüyor. Chrome 390×844 ve 1366×768 üzerinde yapay oturumla ikinci Türkçe baskı ve yayınevi kitabında ana yanıt, alt yanıt ve gecikmeli yükleme sınandı. 30 birim testi geçti. Yalnız korumalı önizleme. Sırada kitap sohbetinde girişten sonra etkinlik sekmesine ve seçilen duyuruya dönüş var.

## 2 Ocak 2027 17.30 UTC · Sekme değişiminde baskı seçimi

Katkılar ve Çeviriler arasında geçişte seçilen baskı kayboluyordu. Katalogdan gelen baskı kimliği iki yönde, yeni sekmede ve kayıt sırasında korunuyor. Chrome 390×844 ve 1366×768 üzerinde 246-tr-b ve baskı parametresi olmayan bağlantılar tıklanarak kontrol edildi. 14 birim testi geçti. Yalnız korumalı önizleme. Sırada kitap sayfasında giriş sonrası aynı baskıya ve katkıya dönüşün kontrolü var.

## 2 Ocak 2027 16.14 UTC · Mühürden yayınevi kitabına dönüş

Profilde hedeflenen yayınevi kitabının mührü doğrulanınca mühür alanında doğrudan kitaba dönüş, Katkılar ve Çeviriler bağlantıları gösteriliyor. Kitaplıkta da aynı kısayollar var. Chrome 390×844 ve 1366×768 üzerinde üç bağlantı tıklanarak yayınevi ve kitap kimlikleri doğrulandı. Doğrulanmamış örnek nüshada bağlantı gösterilmedi. Kitaplık ve mühür için 11 test geçti. Yalnız korumalı önizleme. Sırada aynı dilde iki baskı varken Katkılar ve Çeviriler arasında geçişte baskı seçimini korumak var.

## 2 Ocak 2027 15.59 UTC · Mevcut yazılı katkıları koruma

`node scripts/previewPublisherSections.mjs` yalnız eski klasik baskı kısıtı bulunan ve publisher_pages kurulmuş önizlemeler için incelenebilir SQL üretir. Veritabanına bağlanmaz. İşlem tabloyu kilitlediğinden uygun bakım aralığı gerekir. Bellek içi PostgreSQL testinde kasıtlı hata sonrası geri alma, mevcut katkının bölüm ve çeviri bağlantılarının korunması, yeni yayınevi katkısı ve ikinci çalıştırmanın reddi doğrulandı. Chrome 390×844 ve 1366×768 okur testleri geçti. Uzak şema değişmedi. Sırada yayınevi kitaplarında mühür ekleme sonrası profil kitaplığından doğru kitaba dönüşü sınamak var.

## 2 Ocak 2027 15.44 UTC · Yayınevi kitaplarına yazılı katkı

Yazılı katkı şeması yalnız klasik baskı kimliklerini kabul ediyordu. Önizleme kurulumunda yayınevi kitapları kendi kitap kimliklerine bağlandı. API yayınevi ve kitap görünürlüğünü denetliyor. Bellek içi PostgreSQL testlerinde mühürsüz, farklı baskıya bağlı ve yayından kaldırılmış kitap başvuruları reddedildi. Geçerli mühürle başlık ve tür korundu, tekrar gönderim tek kayıt döndürdü. Yeni kurulum, eski temel sürümden yükseltme ve Chrome 390×844 ile 1366×768 genel okur testleri geçti. Yalnız korumalı önizleme kodu. Mevcut uzak şema değişmedi. Sırada önceden kurulmuş written_sections tablosunun mevcut kayıtları korunarak güncellenmesi için ayrı, çevrimdışı sınanmış bir önizleme betiği hazırlamak var.

## 2 Ocak 2027 15.29 UTC · Yayınevi kitabında girişten dönüş

Giriş dönüşü yalnız klasik kitap adreslerini tanıdığı için yayınevi kitaplarında seçili katkı kayboluyordu. Yayınevi ve kitap kimlikleri baskıyla eşleştiğinde Oyla ve Yanıtla işlemleri aynı yoruma veya yanıt dizisine dönüyor. Chrome 390×844 ve 1366×768 üzerinde yapay girişle iki kitap rotası ve iki işlem denendi. 33 test geçti. Yalnız korumalı önizleme. Sırada yayınevi kitaplarında katkı yazma, baskı kimliği ve kitaplık izinlerinin uyumunu sınamak var.

## 2 Ocak 2027 15.14 UTC · Önizlemede sohbet bağımlılıkları

checkReaderSetup.sql yalnız sistem kataloglarını okuyarak beş işlevin ve yazışma tablosunun varlığını ve izinlerini denetliyor. Önizleme yönetiminde sonuçların anlamları açıklandı. Derleme kontrolüne sohbetin tekrar gönderim sütunları ve özellik açıksa özel mesaj tablosu eklendi. Bellek içi yeni kurulum ve yükseltmede salt okunur sorgu, eksik tablo, işlev, sütun ve hatalı izin örnekleri geçti. Chrome 390×844 ve 1366×768 üzerinde açıklamalar açıldı. Yalnız korumalı önizleme. Uzak veritabanında tanı sorgusu çalıştırılmadı. Sırada yayınevi kitaplarından girişe geçerken aynı yorum ve yanıta dönüşü sınamak var.

## 2 Ocak 2027 14.59 UTC · Sohbet ve yazışmanın birlikte kurulumu

Önizlemenin sıfırdan kurulum ve eski temel sürümden yükseltme betiklerine eksik özel yazışma şeması eklendi. İki kurulum da bellek içi PostgreSQL üzerinde geçti. Aynı kitap grubundaki bekleyen arkadaşlık isteğiyle özel yazışma açılamadı. Kabul sonrası ileti yalnız ilgili yazışmada göründü. Çevrimdışı test dizisine özel mesaj izinleri ve tekrar gönderim denemeleri eklendi. Chrome 390×844 ve 1366×768 geçti. Hiçbir uzak veritabanına SQL uygulanmadı. Kod yalnız korumalı önizlemede. Sonraki iş mevcut önizleme kurulumları için veri değiştirmeyen bağımlılık kontrolü ve eksik yazışma şemasını güvenle ayırt etme.

## 2 Ocak 2027 14.44 UTC · Yönetimde Okur Alanı ayarları

Yetkili yönetici sayfasında sohbet, etkinlik, arkadaşlık, özel mesaj ve veritabanı yapılandırması özetleniyor. Sunucu anahtarları tarayıcıya aktarılmıyor. Sohbet ve özel mesaj API’leriyle ortak koşullar kullanılıyor. Bu kontrol veritabanı işlevlerinin kurulu olduğunu doğrulamıyor. Canlı ortamda özel mesajlar kapalı kalıyor. Yapay ayarlarla 27 test ve Chrome 390×844 ile 1366×768 açma kapatma denemeleri geçti. Yalnız korumalı önizleme. Sırada sohbet ve özel mesajların gerektirdiği veritabanı işlevlerini bellek içi kurulumda birlikte doğrulamak var.

## 2 Ocak 2027 14.29 UTC · Girişten yanıt dizisine dönüş

Yanıt oylaması açıkken misafir Oyla düğmesini de görüyor. Oy kaydı hâlâ üye girişi gerektiriyor. Yanıtla ve Oyla sonrasında aynı baskı, katkı ve yanıt dizisi açılıyor. Yanıtlar gecikirse yüklenme durumu, hata olursa yeniden deneme gösteriliyor. Chrome 390×844 ve 1366×768 yapay oturum testlerinde iki düğme, gecikmeli yükleme ve ana yoruma dönüş geçti. İlgili 32 test geçti. Yalnız korumalı önizleme. Sırada üretim için gerekli sohbet, etkinlik ve mesajlaşma bağımlılıklarını örnek yapılandırmayla denetlemek ve yönetimde eksikleri görünür kılmak var.

## 2 Ocak 2027 14.14 UTC · Üye girişinden aynı katkıya dönüş

Büyütülmüş ana yorumda Oyla veya Yanıtla seçildiğinde giriş ve kayıt dönüş adresi aynı baskıyı ve katkıyı açıyor. Oy ya da yanıt otomatik gönderilmiyor. Chrome 390×844 ve 1366×768 üzerinde yapay girişle iki eylem için pencerenin kapanması, ikinci Türkçe çevirinin korunması ve aynı katkının tekrar açılması doğrulandı. Bağlantı, oy ve yanıt testlerinin 32'si geçti. Yalnız korumalı önizleme. Sırada büyütülmüş bir yanıttan girişe gidildiğinde ana katkının yanında ilgili yanıtı da yeniden açmak var.

## 2 Ocak 2027 13.59 UTC · Bağlantı kesildiğinde yazışmalar

Kitap grubu ve özel yazışma arka planda yenilenirken geçici bağlantı veya sunucu hatası son iletileri ve yazma alanını kapatmıyor. Uyarı bağlantı düzelince kalkıyor. Oturum ve izin hatalarında içerik gizleniyor. Chrome 390×844 ve 1366×768 üzerinde yapay 503 ve ağ kesintisiyle taslak, menü, odak ve toparlanma doğrulandı. İlgili 22 test geçti. Yalnız korumalı önizleme. Sonraki iş Okur Alanı kitap kartlarından oy ve yanıta geçişte oturum açıldıktan sonra aynı katkıya dönüşü sınamak.

## 2 Ocak 2027 13.44 UTC · Kitap grubunda yeni iletiler

Üye menüsü açıkken sohbet en üstte olsa bile yeni iletiler okurun isteğiyle gösteriliyor. Geçmişte beklerken görünen ileti konumu kaydediliyor. Chrome 390×844 ve 1366×768 üzerinde 20 örnek iletiyle yenileme sırasında iki pikselden az kayma, açık menü ve Yeni mesajlar düğmesine basınca taslağın korunması doğrulandı. Yalnız korumalı önizleme. Sonraki iş geçici ağ hatasında sohbet ve özel yazışma taslaklarının kurtarılmasını sınamak.

## 2 Ocak 2027 13.29 UTC · Sohbette aynı kişinin kartları

Aynı oturumda bir kişinin birden çok açık kartı tek sorgu kullanıyor. Takip etme, takipten çıkma, arkadaşlık isteği ve geri alma tüm açık kartlara yansıyor. Son kart kapanınca geçici durum temizleniyor. Chrome 390×844 ve 1366×768 üzerinde iki örnek ileti ve üye değişimiyle doğrulandı. Kişi, mesaj ve sohbet gizliliği için 17 test geçti. Yalnız korumalı önizleme. Sırada açık kitap grubunda yeni iletiler gelirken yazılan taslağın, kişi menüsünün ve okuma konumunun korunmasını sınamak var.

## 2 Ocak 2027 13.14 UTC · Kitap grubundan özel yazışmaya geçiş

Sohbetin koyu tema kuralları içteki açık renkli özel yazışma başlığını, düğmelerini ve metin alanını artık etkilemiyor. Chrome 390×844 ve 1366×768 üzerinde yapay arkadaşın adına tıklama, doğru alıcıya ait yazışmayı açma, başlık rengi, kapatınca gruptaki düğmeye dönüş ve başka üyeye geçince özel içeriğin kaldırılması geçti. Yalnız korumalı önizleme. Canlı mesajlaşma açılmadı. Sırada gruptaki aynı arkadaş birden fazla ileti yazdığında arkadaşlık ve takip işlemlerinin diğer kartlara yansımasını sınamak var.

## 2 Ocak 2027 12.59 UTC · Yorum penceresinde klavye odağı

Yazar ayrıntıları ve büyütülmüş yanıt açılınca geri dönüş düğmesi odaklanıyor. Geri dönünce ilgili düğme görünür oluyor ve klavye odağını geri alıyor. Chrome 390×844 ve 1366×768 üzerinde yanıt, yazar ve kart odağı ile misafir sohbetinden girişe geçerken pencerenin kapanması ve tekrar açıldığında isimlerin gizlenmesi geçti. Clerk taklit edildi. Yalnız korumalı önizleme. Sırada kitap sohbetinde üye ayrıntılarından özel yazışmaya geçiş ve oturum değişirken açık pencerelerin kapanması var.

## 2 Ocak 2027 12.44 UTC · Yazışma geçmişi

Özel mesaj penceresinde başlık ve yazma alanı görünür kalırken geçmiş kendi içinde kayıyor. Eski iletiler yüklenirken okunan mesajın ekrandaki konumu korunuyor. Yeni mesajlar düğmesi en son iletiyi gösteriyor. Chrome 390×844 ve 1366×768 testlerinde 79 örnek iletiyle ilk 50 kayıt, eski kayıtların eklenmesi, iki pikselden az konum farkı ve son mesaja dönüş doğrulandı. Yalnız korumalı önizleme. Gerçek mesajlaşma kapalı. Sonraki iş kitap sohbetinden yorumlara ve kişi ayrıntılarına geçişte iç içe pencereleri, girişten dönüşü ve klavye odağını sınamak.

## 2 Ocak 2027 12.29 UTC · Özel yazışmaya dönüş

Arka plana geçince yazışma gizleniyor ve eski istek iptal ediliyor. Dönüşte erişim yeniden denetleniyor. Açık pencerede 15 saniyede bir kontrol yeni mesajları listeyi kaydırmadan bildiriyor. Yerel Chrome 390×844 ve 1366×768 örnek oturum testleri geçti. Gecikmiş yanıt erişim kaldırıldıktan sonra geçmişi geri getirmedi. Yanıt kaybı sonrası aynı kimlikle yinelenen gönderi bir kez göründü. Korumalı önizleme, gerçek mesajlaşma kapalı. Sırada eski mesajlar yüklenirken sayfadaki okuma konumunu koruma ve yeni mesajların görünür olması var.

## 2 Ocak 2027 12.14 UTC · Arkadaşın mesaj penceresi

Arkadaşlık yanıtında özellik açık olduğunda özel mesaj düğmesi, ayrı pencere, eski mesajlar, yenileme ve gönderim eklendi. API’nin yapay oturum testleri ve bellek içi PostgreSQL testi geçti. Chrome 390×844 ve 1366×768 testlerinde örnek mesaj gönderildi, erişim kaldırılınca yenilemede içerik temizlendi. Gerçek API kapalı, kalıcı veritabanı ve üretim değişmedi. Sırada pencere açıkken eski verilerin ekranda kalmaması, sekme değişiminde yetkiyi yeniden doğrulama ve başarısız gönderimin kimliğini koruyarak yeniden deneme kontrolü var.

## 2 Ocak 2027 11.44 UTC · İki kişilik yazışma denetimi

Arkadaşlığın kabulünü her okumada ve gönderimde doğrulayan SQL ve yalnız önizleme için kapalı API eklendi. Bellek içi PostgreSQL’de 52 örnek iletiyle iki yönlü okuma, bekleyen ve kaldırılmış arkadaşlık, üçüncü kişi, anonim erişim, yinelenen gönderim ve sayfalama sınandı. Telefon ve masaüstü Chrome testleri ayrı örnek ekranla geçti. Kalıcı tablo kurulmadı. KEVSER_READER_MESSAGES etkinleştirilmedi. Sonraki adım sunucu oturumu ve API gövdesini yapay isteklerle sınamak ve arkadaş düğmesine bağlanacak pencereyi örnek yanıtlarla denemek.

## 2 Ocak 2027 11.29 UTC · Okur değişimi ve mesaj denemesi

Takip isteğinin geciken sonucu başka okurun arkadaşlık düğmelerini değiştiremiyor. /tr/mesaj-denemesi yalnız önizlemede üç kurmaca okurla çalışıyor. İlk taslakta karşılıklı arkadaşlar seçilebiliyor. Gerçek iletişim ve kalıcı kayıt yok. Telefon 390×844 ve masaüstü 1366×768 Chrome testlerinde alıcı değişiminde taslak temizliği, iki yönlü yanıt, üçüncü okurun başka yazışmayı görmemesi ve geciken takip yanıtı geçti. Sonraki adım sunucu tarafında arkadaşlık doğrulaması ve yalnız iki katılımcının okuyabildiği ileti modelini bellek içi PostgreSQL üzerinde sınamak. Önizleme örneği gerçek erişim kontrolü sağlamaz.

## 2 Ocak 2027 11.14 UTC · Sohbet taslakları

Oda artık kitap, üye veya oturum değiştiğinde kendi durumunu sıfırlıyor. Balonda toplam taslak sayısı, iki sekmede kendi taslak sayıları gösteriliyor. Devlet ile Rubailer arasında ve aynı üyede iki oturum arasında eski taslağın taşınmadığı, sekme değişiminde korunduğu ve örnek gönderimle sayacın temizlendiği doğrulandı. 24 oda testi ve yerel Chrome 390×844 ile 1366×768 geçti. Yalnız korumalı önizleme. Sonraki iş üyeler arası özel mesaj için mevcut arkadaşlık ve görünürlük kurallarını incelemek, yapay oturumlarla gönderici ve alıcı ayrımını sınamak.

## 2 Ocak 2027 10.59 UTC · Kitap sohbetinde eksik profil

Oturumu açık olup Kevser profili bulunmayan okur artık tekrar girişe gönderilmiyor. Profil ayrı sekmede açılıyor. Okur sohbet veya etkinlik penceresinden ayrılmadan üyeliğini yeniden kontrol edebiliyor. Doğrulamadan önce adlar gizli ve gönderim kapalı kalıyor. Yapay üyeyle yerel Chrome testleri 390×844 ve 1366×768 ölçülerinde geçti. Yalnız önizleme. Sırada kitap değiştirirken sohbet odası ve taslak ayrımını kontrol et. Canlı yayın ve canlı veritabanı onayları hâlâ bekleniyor.

## 2 Ocak 2027 · Okur Alanı

Canlıda e9071dc ile Rubailer sayfasında misafir oyu denendi. Clerk giriş ekranı ve yerel dialog aynı anda açıktı. Tek başına ayrıntılar ve küçültme çalıştı. Kitap kapakları ilk fare tıklamasını iptal ediyordu. Sohbet canlıda kapalıydı.

Korumalı önizlemede 3d291af hazır. İlk tıklamada açılış, girişten önce dialog kapatma, yanıtla, ayrıntılardan dönüş ve bağımsız küçültme uygulandı. 514 test geçti. Yerel Chrome testi 390×844 ve 1366×768 ölçülerinde geçti. Giriş, mesaj ve oy işlemlerinde örnek veri kullanıldı.

Canlı veritabanı ve yayın için ayrı onay bekleniyor. Onay gelmeden main dalına gönderme. Sohbetin üretim yolunu veritabanı hazır olmadan etkinleştirme. Üretimde discussion_replies tablosunda status, score ve root_reply_id eksik. Oda işlevleri bunlara bağımlı. Kalıcı kurulum yok. Geri alınan denemede uyumluluk için satırın JSON gösteriminden eksik sütunlar okundu. Önizlemede oda ve etkinlikleri sınamaya devam et. Giriş yapmış ama profiles kaydı olmayan üyenin yetersiz yönlendirilmesini, kitaplar arasında oda ayrımını ve özel mesaj durumunu incele. Kullanıcı onayı gelmediyse bu işleri bekletme.
