# Kevser önizlemesini doğrulama

## 27 Aralık 2026 · Korumalı önizlemede doğrulama özeti

Bu aşamanın kapsamı `codex/secim-usulu-parsomen` dalıdır. Aşağıdaki kontroller yerel örneklerle çalıştı. Vercel üzerinde dalın derleme durumu ayrıca kontrol edildi. Gerçek hesaplarla uçtan uca kabul yapılmadı.

| Alan | Denenen davranış |
| --- | --- |
| Seçim | 90 katkıdan 40 nitelikli aday, 200 asıl veya 300 genel puan, yalnız asıl puanla ilk 20. Genel puanı 300, asıl puanı 10 olan adayın sıralama değeri 10 kalıyor. |
| Okur | Mühür çarpanı yalnız ana oyda. Yanıt dizisi, baskıya önerme, geri çekme, yetki, arşiv ve çeviriler arasında geçiş. |
| Sohbet ve Suhuf | Duyuru açmak için 400 profil puanı, yanıt için sıfır yeterli. Gizlilik, mühürlü kitaplık, takip ve arkadaşlık, paylaşım ve üç aktarım tercihi yapay örneklerle denendi. |
| Katalog | Fiyat güncelleme, kapak taslağı, eksik baskı ve sekme değişimi. Yönetim taslakları cihazda. Gerçek kitaplık yazımı açılmadan önce 20261226_classic_offer.sql gerekli. Bu dosya yalnız geçici veritabanında çalıştı. |
| Yayıncı | Değişen sözleşme, sesli onay, oturum değişimi ve yerel EPUB taslağı. Gerçek başvuru ve karar kayıtları açılmadı. |
| Studio | Suda Kalan Gök için çevrimdışı baskı paketleri, tekrarlı teslim, sürüm uyuşmazlığı, geri çekme ve izin değişimi. Gerçek aktarım yok. |

Son toplu denetimde 501 birim testi, geçici PostgreSQL üzerinde 16 senaryo ve Chrome'da yedi deneme geçti. İlk altı tarayıcı denemesi için `scripts/checkOffline.mjs --browser`, yayıncı başvurusu için `tests/publisherFormBrowser.mjs` kullanıldı. Bağımlılık yolları test ortamına göre verilir.

Sonraki aşamada yalnız ayrı deneme üyeleriyle oturum ve kalıcı kayıt geçişleri doğrulanmalı. Ödeme, mağaza, gerçek bildirim, sosyal ağ, çeviri hizmeti ve canlı yayın kapsam dışında. Aşağıdaki adımlar elle kabul için kılavuzdur.

## Ayrı test veritabanı

`node scripts/previewFresh.mjs` yalnızca SQL metni üretir. Supabase rollerinin ve storage şemasının hazır olduğu, public şeması boş, ayrı bir test projesi içindir. Mevcut tablo veya görünüm bulursa işlem durur. Ortak projede çalıştırmayın. Önceden kurulmuş bir test ortamını güncellemek için önce `scripts/previewUpgrade.mjs` içindeki başlangıç koşullarını kontrol edin.

`node tests/previewDatabase.mjs` bellek içi PostgreSQL üzerinde yeni kurulumun tamamını ve ikinci kurulumun reddini sınar. Aynı komutu `--upgrade` ile de çalıştırın. Test için @electric-sql/pglite gerekir. İlk argüman olarak yerel modül dosyasının yolu da verilebilir.

Gerçek oturum kontrolü ayrı ortam gerektirir. İki deneme hesabından ilkinde dil tercihlerini kaydedin, kitap ekleyip yeniden giriş yapın. Dil tercihleri ve baskı korunmalı. İlk hesabın bildirimini ikinci hesaptan okundu işaretleme girişimi kaydı değiştirmemeli. Yerel SQL testi Clerk oturumu ve PostgREST üzerinden bu kontrolün yerini tutmaz.

## Okur akışı

Profilde mühür denemesine Devlet’in Eski Yunanca ve İngilizce nüshalarını ekleyin. Her nüshanın Katkılar ve Çeviriler bağlantılarını ayrı sekmelerde açın. Yollar sırasıyla `/tr/books/platon/devlet/grc` ve `/tr/books/platon/devlet/en` olmalı. Seçilen sekme açık gelmeli, adres mühür kodu içermemeli. Deneme bağlantıları gerçek katkı yetkisi vermez. Gerçek kitaplıkta The Republic araması aynı eserin seçilen dildeki mühürlü nüshasını da bulmalıdır.

`/tr/oy-denemesi` sayfasında ilk katkıya 70 olumlu puanı elle girip onaylayın. İkinci katkıda “En yüksek · 30” seçimi kaydırıcıyı ve hesabı güncellemeli. 31 yazıldığında onay kapanmalı. 20 verip ilk katkıya dönün. Aynı yönde en yüksek değer 80, ters yönde 100 olmalı. “En yüksek” tek başına oy göndermez.

Beled taslağını ayrı bir yerel dosyada üretmek için `node scripts/beledPreview.mjs <kaynak-klasör> <yeni-html>` çalıştırın. Kaynak klasörde Ocak 2022 cildi, kitap-bulac.json ve Köhne Kandil arşivi bulunmalıdır. Oluşan özel dosyayı depoya eklemeyin. Chrome'da internet kapalıyken videoyu oynatın. Türkçe seçiliyken Beled Sûresi başlığına basarak 20 ayeti açıp kapatın. Bağlantı geri geldiğinde özgün YouTube ve X adreslerini kontrol edin. Tasarım onaylanana kadar asıl kitap değişmez.

### Suhuflar için tek dosyalık çevrimdışı kopya

Yerel sûre videoları için komutun sonuna `--sureler` ekleyin. Bu sürümde çıktı kaynak klasöründe olmalıdır. “Köhne Kandil - sûre kayıtları.json” ve numaralı 114 MP4 dosyası oluşturma aşamasında kontrol edilir. İzleme için HTML dosyası ile “Köhne Kandil” klasörünü yan yana tutun. Videolar kopyalanmaz. YouTube adresleri özgün zaman parametreleriyle kalır. Kimlik eşleşmesi yoksa tek bir açık sûre başlığı ve tek kaynak aranır. Çelişki veya belirsizlik varsa yerel video bağlanmaz.

`node scripts/offlineSuhuf.mjs <kaynak-klasörü> <yeni-dosya.html>` komutunu iki güvenilir yerel ciltle çalıştırın. Kaynak klasöründe “Ocak 2022 - Kitap.html”, “1-10 Eylül 2026 - Kitap.html”, media ve alintilar bulunmalıdır. Yeni dosyada iki cilt ve kullanılan yerel medya birlikte saklanır. İçeriği özel olan dosyayı yayın deposu dışında tutun. Çıktı yolu mevcutsa üzerine yazılmaz. Eksik dosya varsa paket oluşturulmaz.

Çıktıyı bağlantı kapalıyken açın, iki cilt arasında geçin, arama ve ayet mühürlerini deneyin. Ciltler arasında geçişte dosya seçimi istenmemeli. Dış bağlantılar ve YouTube için internet gerekir.

Suhuflar’da önce yerel Kitap.html dosyasını, ardından “Görsel ve video ekle” ile media ve alintilar klasörlerindeki ilgili dosyaları seçin. İki seçim birbirine eklenir. Eksik dosya listesi yalnız açık cilde aittir. Aynı isimle birden çok yol varsa okuyucu tahmin yapmaz. Kapalı yanıtta video da gizli kalmalı. Sayfa değişince eski medya adresleri bırakılmalı. “Medyayı kapat” metni korur. Cildi yeniden açınca dosyaların tekrar seçilmesi gerekir.

Suhuflar’da yerel kitap dosyasını seçin. Gönderinin altındaki “X’te aç” kendi gönderisine, “Kaynak · X” alıntılanan gönderiye, “YouTube’da aç” özgün videoya gider. Varsa başlangıç süresi korunur. Kapalı yanıttaki kaynak yanıtın içinde kalır. Bağlantılar yeni sekmede açılır. Dosya içindeki uzak oynatıcılar, görseller ve komutlar kendiliğinden yüklenmez. Bu kontrol kaynak sayfanın hâlâ erişilebilir olduğunu doğrulamaz.

Suhuflar’da yerel ciltte `passage hadith` sınıfıyla işaretlenen paragraf veya metin bölümü Gece Bulutsusu kartında görünür. Varsa `data-source` kaynak bilgisi başlıkta gösterilir. Aynı paragrafta ayet, yorum ve hadis varsa her biri kendi zemininde kalır. Geç yazılan hadis yanıtı baştan açık olmalı, ardından gelen sıradan yanıtın gizliliği korunmalıdır. Metinde “hadis” kelimesinin geçmesi otomatik işaretleme yapmaz.

İbrahim Milleti Suhufları takviminde ilk üyeyle Ocak ve Eylül ciltlerinde farklı sayfalar seçin. Aynı sekmede başka bir üyeye geçin ve misafir görünümünü de deneyin. Önceki okurun sayfa adresi yeni okurun yer imini değiştirmemeli. İlk üyeye dönünce iki cildin konumları ayrı ayrı geri gelmeli. Kopyalanan sayfa bağlantısı yeni sekmede açıldığında bağlantıdaki tarih ve sayfa önceliklidir. Üye konumları bu tarayıcıya özgüdür. Daha önce ortak kaydedilen konum web hesaplarına aktarılmaz.

Ayrı test veritabanında aynı üyenin iki çalışmasının yer aldığı bir baskı kaydedin. Üyenin sistem mesajlarında bu eser ve baskı için tek bildirim, mesajda ise iki katkı görünmeli. “Bu baskıdaki katkılarımı gör” bağlantısı yayımlanan katkıları baskıya ve oturumdaki üyeye göre süzer. Aynı profil adını kullanan üyelerin çalışmaları karışmamalı. Filtreleri temizleyerek tüm görünür katkılara dönün. Bildirim bir ödeme kaydı oluşturmaz.

Ayrı test ortamında yöneticinin “Baskı seçimi ve silme baremi” panelinde seçilen bir video, ses kaydı ve görseli açın. Etkilenen katkılar ile seçimden çıkarılacak kayıtlar da aynı incelemeye izin verir. Özel dosya yolu seçim listesine eklenmez. İncelemeden sonra medya kaydı veya yazılı döküm değişirse eski listeyle baskı kaydedilememeli. Test ortamında önceki SQL sürümü varsa `20261215_record_round.sql` dosyasındaki `review_book_round` işlevini güncellemek gerekir.

Ayrı test ortamında giriş yapmadan Katkılar bölümünü büyütün. Üçüncü katkının oy düğmesine basıp giriş yapın. Aynı baskıda seçtiğiniz katkı görünmeli ve henüz puan harcanmamalı. Bu sırada oylama kapandıysa açıklama görünmeli. Mühürlü hesapla 70 olumlu puan verin. İlk oyda +280 ve kalan 30 olumlu, 100 olumsuz puan görünmeli. Başka bir sekmede hesap değişirse eski penceredeki onay yeni hesaptan harcama yapmamalı.

Ayrı test ortamında yayıncı incelemesi açıkken medya katkısı hakkındaki şikâyeti Profil üzerinden açın. Karar vermemiş bir yayıncı görseli, sesi veya videoyu inceleyebilmeli. Şikâyeti veya üst paneli kapatınca oynatma durmalı. Oy veren yayıncı ve sıradan üye inceleme için yeni bağlantı alamamalı. İki onayla askıya alınan dosya, sahibi itiraz ettiğinde yalnız yöneticinin bekleyen kararında açılmalı. Karar kesinleşince yeni inceleme bağlantısı üretilmemeli. Önceden verilen bağlantı 120 saniyeye kadar çalışabilir.

Ayrı önizlemede Devlet için 3 MiB veya daha küçük bir medya dosyası seçin. Açıklama girip onayı iptal edin. Dosya aktarılmamalı. Mühürsüz hesapla onaylayın ve mühür uyarısını izleyin. Mühür ekleyip ilk sekmeye dönün, onayla paylaşın. Katkılar listesinde dosya ve açıklamayı açın. Aynı dosyayı yeniden gönderince yeni satır ve hak tüketimi olmamalı. Günlük üç katkı dolduğunda başka dosya reddedilmeli. Altyazı dosyası yalnız yerel taslakta tutulur. Bağlantı kesilip kayıt sonucu belirsiz kalırsa dosya otomatik silinmez.

Medya okuması yalnız ayrı test projesine bağlı önizlemede açılır. Yeni kurulumda özel depolama alanının adı `kevser-contributions`, dosya yolu kaydın `object_id` değeridir. Medya tablosu önceden kurulmuş ayrı test ortamında bu alanın özel olarak oluşturulduğunu kontrol edin. Kayıtlı görsel, video ve sesi hem bekleyen hem yayımlanan katkılarda sınayın. Katkı ekrana geldiğinde 120 saniyelik bağlantı oluşturulur. Süresi dolan bağlantıda yeniden yükleme yeni yetki kontrolü yapar. Askıya alma yeni bağlantı verilmesini durdurur. Taslak indirme sunucuya yükleme yapmaz.

Ayrı test ortamında mühürsüz üyeyle Devlet için katkı ve çeviri paylaşmayı ayrı ayrı deneyin. Mühür uyarısından yeni sekme açın. Mühür eklemeden dönünce taslak korunmalı ve eksik mühür uyarısı görünmeli. Devlet mührü eklendiğinde ilk sekmeye dönün. Kontrol başarıyla tamamlandıktan sonra gönderim onayını okur vermeli. Bağlantı kesilirse “Mührü yeniden kontrol et” düğmesini deneyin. Ortak önizlemedeki örnek mühürler gerçek yetki sağlamaz.

Oturum kapalıyken Klasikler'de Devlet'in İngilizce baskısını seçip “Kitaplığıma ekle”ye basın. Girişin veya yeni üyeliğin ardından /tr/books/platon/devlet/en?islem=kitaplik#baski-secimi açılmalıdır. Okur yeniden onaylayana kadar kitaplığa kayıt yapılmaz. Önceden eklenmiş bir baskıda “Kitaplığımı aç” bağlantısı görünür. Aynı kontrolü Eski Yunanca için /grc ile tekrarlayın. Ücretli bir baskı seçildiğinde fiyat görünür ve onay yalnızca bekleyenlere ekler.

Ortak veritabanına bağlı Vercel önizlemesinde Klasikler seçimi yalnızca açık sekmede ve oturuma göre saklanır. Devlet için Eski Yunanca ve İngilizce baskıları seçin. Kitaplıkta dil filtresiyle bir denemeyi çıkarın. Diğer baskı ve gerçek kayıtlar korunmalıdır. Önceden edinilmiş bir baskı tekrar deneme olarak eklenmez. Gerçek kayıt adımları ayrı test veritabanı içindir.

1. /tr/books/tur/klasikler adresindeki Orijinal görünümünde “Sokratesin Savunmasi” yazın. Başlık önerilerde yer alır. Türkçe başlıkla arama yapılması Türkçe bir baskı bulunduğu anlamına gelmez.
2. “Tüm dillerde göster” ile İngilizce baskıyı açın. Beklenen adres /tr/books/platon/sokratesin-savunmasi/en. Devlet için özgün baskı /tr/books/platon/devlet/grc adresindedir.
3. Test hesabıyla ücretsiz baskıyı kitaplığa ekleyin. Kitaplığımdaki bağlantı aynı esere ve baskı diline dönmelidir. Ücretsiz ekleme tek başına mühür yetkisi vermez.
4. Ayrı test ortamında Devlet için başka eserin mührünü deneyin. Kod korunmalıdır. Kodu doğru esere bağladıktan sonra o eserdeki 70 puanlık oyun etkisi 280, olumlu bakiyenin kalanı 30 olmalıdır.
5. Katkı, yanıt ve çeviri gönderin. Çeviri ayrı sekmede kalmalıdır. 40 benzersiz katkı bulunan örnek eserde ikinci baskıya 20 katkı seçilir.

## Veritabanı denemesi

Ortak Vercel önizlemesinde /tr/admin sayfasından örnek başvuru ve itiraz akışları denenir. Gerçek ses dosyası, sözleşme, karar ve şikâyet kaydı gönderilmez. Yeni yazma uçları varsayılan olarak kapalıdır. Salt okuma için POST kullanan uçlar app/lib/sealPreview.mjs içinde tek tek belirtilir. Ayrı test projesindeki denemelerde gerçek üye bilgilerini kullanmayın.

tests/previewDatabase.mjs dosyasındaki order dizisi SQL dosyalarının bağımlılık sırasını verir. Aynı tarih öneki birden çok dosyada kullanıldığı için doğrudan alfabetik sıralama ve tarih temelli otomatik geçiş uygun değildir. Önce hedefteki geçiş geçmişi ve mevcut nesneler karşılaştırılmalıdır. Özellikle çevrim içi katalogda önceden kurulmuş tablolar olabilir.

Test düzeneği mevcut temel tabloların yalnızca gereken alanlarını bellekte oluşturur. Her SQL dosyasını ayrı işlemde yürütür. Klasik baskı eşlemesindeki geçici tablo bu işlem boyunca korunur. Ardından sunucu rolü ile okur akışını sınar. Gerçek Supabase bağlantısı, Clerk oturumu veya ödeme gerekmez.

PowerShell ile proje dizininde çalıştırın. PGlite modülü ayrı kurulduysa ikinci komutta modülün index.js yolunu son argüman olarak verin.

~~~powershell
node --test tests/*.test.mjs
node tests/previewDatabase.mjs
~~~

## Mevcut kurulumdan geçiş denemesi

Klasik kitaplığı, seçim turları ve oy bakiyeleri bulunan eski önizleme için scripts/previewUpgrade.mjs yalnızca incelenecek SQL metnini üretir. Veritabanı bağlantısı kurmaz. Mevcut tabloları yeniden oluşturmadan eksik nesneleri ve güncellenen işlevleri tek işlemde hazırlar. Aynı paketin ikinci uygulanması durdurulur.

~~~powershell
node scripts/previewUpgrade.mjs
node tests/previewDatabase.mjs --upgrade
~~~

PGlite modülü ayrıysa test komutunda --upgrade öncesine modülün index.js yolunu ekleyin. Deneme, önceki kurulumun sadeleştirilmiş bir modelini ve örnek kayıtları kullanır. İkinci mühür farklı baskıya eklenirken ilk nüsha korunur. İki mühür oy katsayısını dördün üstüne çıkarmaz. Önceki seçim eşiği ve silme ayarı değişmez.

Geçiş metnini kullanmadan önce kurulu işlevlerin imzaları, izinler, şema farkları ve test yedeğinden geri dönüş ayrı bir ortamda doğrulanmalıdır. Bu deneme gerçek veritabanının kopyasıyla yapılmadı.

## Medya katkıları

Önizlemede seçilen dosya ve deneme oyu tarayıcıda kalır. Her dosyanın ve örnek okurun ayrı deneme bakiyesi vardır. Gerçek işlemlerde üyenin günlük hakları bütün katkılarda ortaktır.

Veritabanı denemesinde aynı açıklamalı üç ayrı dosya oy alır ve ikinci baskıya girer. Aynı üyenin aynı esere sunduğu aynı dosya tek katkı sayılır. Bir dosyanın farklı kodlanmış kopyaları farklı dosya özeti üretir. İçeriğin özgünlüğü ayrıca değerlendirilmelidir.

Gerçek yükleme öncesinde sunucu özel depolamadaki nesnenin sahibini, dosya türünü ve özetini doğrulamalıdır. Kayıt işlevine tarayıcıdan nesne kimliği veya dosya özeti aktarılmaz. Dosya sunumu ve yetkili oynatma henüz bağlı değildir.

## Paylaşıma açmadan önce

- Ayrı bir test veritabanında gerçek şema, roller, kısıtlar ve oturumlarla aynı akış doğrulanmalıdır. Bellek testi barındırılan hizmetlerin çalıştığını kanıtlamaz.
- Yayıncı başvurusu, sözleşme değişiklikleri ve karar işlemleri için gerçek yazma seçenekleri kapalı kalmalıdır. /tr/basvuru-denemesi sayfasındaki kayıt cihazda kalır.
- /tr/oy-denemesi ve /tr/oy-denemesi#baskilar örnek verilerle çalışır. Popüler Kitaplar örnek rafı sekmeye özeldir. Suhuflar takvimi özel arşivi içermez.
- Ödeme, mağaza dağıtımı, kalıcı dosya yükleme ve canlıya geçiş bu denemenin dışında tutulur. Canlıya geçiş için ayrıca onay alınır.

### Mühür denemesi
Vercel önizlemesinde /tr/profile?sekme=kitaplik&eser=platon-devlet#muhur-ekle bağlantısını oturum açmadan deneyin. Önce Rubailer seçildiğinde nüsha eklenmez. Devlet için iki farklı baskı seçildiğinde iki ayrı bağlantı ve tek ×4 görünür. Aynı baskı tekrar sayılmaz. Bu örnekler bellekte tutulur ve gerçek yetki vermez.
Önizlemede mühür oluşturma ve kullanma uçları varsayılan olarak kapalıdır. Yalnız ayrı test projesinde sunucuya KEVSER_TEST_SUPABASE_REF tanımlanır ve proje adresi birebir eşleşirse açılır. Önizlemedeki genel yazma koruması da aynı eşleşmeyi kullanır. Bazı özellikler ayrıca kendi ayarının açılmasını gerektirir. /tr/onizleme rehberinden yapılandırma durumunu inceleyin.

Kitaplıktan “Bu seçimle oy gücünü dene” bağlantısını açın. İki Devlet nüshası ve sıfır Rubailer nüshasıyla Devlet için +70, Rubailer için −70 verin. Sonuç +280 ve −70 olmalı. Her iki bakiye de 30 olur. Bağlantı yalnızca örnek baskı kimliklerini taşır. Ayrı test veritabanı yapılandırılana kadar önizlemede gerçek oy kaydı kapalıdır.

### Çeviri karşılaştırması
/tr/books/platon/devlet/grc?sekme=ceviriler#kitap-bolumleri sayfasında aynı bölüm ve kaynak için iki farklı çeviri kaydedin. “Kayıtlı taslaklarımı karşılaştırmaya kat” seçeneğini açın. İki özel taslak aynı kaynak altında görünür. Dil değiştirerek filtreyi deneyin. Seçenek kapatıldığında özel kayıtlar kaybolur. Ayrı test projesi bağlanana kadar önizlemede çeviri paylaşımı kapalıdır.

### Katkı taslağını başka cihazda açma
/tr/books/platon/devlet/en#katki-yaz bağlantısında şerh yazıp “Taslağı indir” ile kaydedin. Aynı baskıda “Dosyadan aç” ile dosyayı inceleyin. Vazgeçmek açık yazıyı korur. “Düzenleyicide aç” ile metin, tür ve varsa bölüm ve alıntı birlikte gelmeli. Eski Yunanca baskıda aynı dosya reddedilir. Deneme için üyelik gerekmez. Önizleme paylaşılan veritabanını kullanırken katkı ve tartışma yanıtı gönderimi kapalıdır.

### Silme baremi denemesi
Yönetici panelinde eşiğe ulaşmış bir kitap seçin. Ortalaması 800 ve bekleyen bir katkısı −800 olan 40 katkılık örnekte −800 ile −801 değerlerini karşılaştırın. İlkinde 19 katkı kalır ve 41 yeni katkı gerekir. İkincisinde 20 kalır ve 40 gerekir. Her iki durumda sonraki eşik 60 olur. Önizleme ortak veritabanındayken barem ve baskı kaydı kapalıdır. Seçim sorgusu güncellenmeden kayıtlı baremin engellediği adaylar alınamaz.

### Popüler Kitaplar örnek okuma

Aynı sekmede misafir olarak bir eser ekleyin ve ikinci sayfaya geçin. Üye girişi yapınca örnek raf boş başlamalı. Aynı eseri üçüncü sayfada bırakıp başka bir üyeye geçin. Yeni üye ilk iki rafın seçimlerini veya okuma konumlarını görmemeli. İlk üyeye döndüğünüzde üçüncü, çıkış yaptığınızda misafir için ikinci sayfa hatırlanmalı. Bu ayrım sekme içindedir. Önceki sürümün sahibi belirsiz kayıtları otomatik aktarılmaz.
/tr/books/ekin-tuna/kiyida-bir-ev/tr#ornek-metin üzerinden ikinci sayfaya geçin. Kapatıp ücretsiz örneği rafa ekleyin. Aynı sekmede profildeki “Örneğe devam et” bağlantısı ikinci sayfaya döner. Ücretli örneği eklemeden de okuyabilirsiniz. Dört eser için yazılan üçer sayfa temsili metindir. Konum bu sekmede eser başına ayrı tutulur.


### Ayrı test ortamına geçiş
- Önce boş bir test projesi seçin. Üretim verilerini kopyalamayın. Test hesabı ve örnek kayıtlar kullanın.
- Yalnız korumalı önizleme dalında veritabanı adresi, test projesi kimliği ve sunucu anahtarının aynı test projesine ait olduğunu kontrol edin. Anahtarı belgelere yazmayın.
- Şema ve depolama izinlerini doğrulayın. Üye işlemlerini tek tek deneyin. Dış bildirim, sosyal paylaşım ve ödeme başlatmayın.
- Sadece rehberde görünen ayar bilgisiyle kabul vermeyin. İki ayrı test hesabıyla yetki ve gizlilik denetimi yapın.

### Çevrimdışı denetim

Proje kökünde `node scripts/checkOffline.mjs ../kevser-pg-test/package/dist/index.js` çalıştırılır. PGlite başka yerde kuruluysa kendi yerel modül yolunu verin. Projeye kuruluysa yol gerekmiyor.

Birim testlerinin ardından her senaryo için ayrı, geçici bir PostgreSQL veritabanı açılır. Boş kurulum ve önceki şemadan yükseltme ayrı sınanır. Başarısız bir adım varsa sonuç başarısız kabul edilir. Bu deneme tarayıcıdaki oturumu, dağıtım ayarlarını veya gerçek ödeme akışını doğrulamaz.

### Geçici tarayıcı profilleriyle kabul denetimi

Node 24.4 veya üstü ve yerel Chrome ile `node scripts/checkOffline.mjs --browser` çalıştırılır. JSZip proje dışında kuruluysa örnek komut `node scripts/checkOffline.mjs --browser ../kevser-zip-test/package/dist/jszip.min.js`. Chrome standart dizinde değilse CHROME_PATH ile yerel çalıştırılabilir dosyanın yolunu verin. Tarayıcı denetimi veritabanı denetiminden ayrı çalışır. Her çalıştırma yalnız o tur için yeni geçici dizin açar ve sonunda kaldırır.

| Alan | Yerel denetimin kapsamı |
| --- | --- |
| Okur kartları | 360, 768 ve 1366 pencere genişliği, iki puan etiketi, medya ve büyütme düğmesi |
| Katalog | Kapak, ücret, taslakların ayrımı ve eşzamanlı kaydetme |
| Katkılar | Örnek form, medya dosyası ve tarayıcı depolaması |
| Çeviri taslakları | İki tarayıcı belgesinde misafir, üye ve baskı ayrımı, kayıt silme, karşılaştırma ve dinleyicinin kaldırılması |
| Sunum | Yerel örnek sunumun slayt metni |
| Stüdyo | Örnek EPUB ve yerel taslakların geri yüklenmesi |

Gerçek kullanıcı bilgisi gerektirmeyen bu testler korumalı sitedeki gezinmeyi kapsamaz. Ayrı kabul adımında aynı kitapta Katkılar ve Çeviriler arasında gidip dönün. Yazı ve çeviri taslağı kendi bölümünde kalmalı. Kayıt sürerken diğer bölüm ayrı sekmede açılmalı. Başka üyeye geçince önceki üyenin taslakları görünmemeli. Korumalı önizlemenin derleme durumunu bu kontrollerin sonucu olarak kaydetmeyin.

### Baskı inceleme örneği

Korumalı önizlemede /tr/studyo-onizleme sayfasından “Baskı inceleme”yi açın. Suda Kalan Gök ikinci baskısında üç örnek metin sırasıyla bütün kitaba, 12. rubaiye ve 11–13. rubailere ait olmalı. Üçüncü baskıda önceki üç metin aynı sırada kapalı, yeni metin açık gelmeli. Sayfada çalışılan baskıyla yardımcı araca iletilecek yeni metinler böylece ayırt edilebilir. Örnek dosya göndermez ve seçim kaydı oluşturmaz.

“İki ayrı gök” şerhinin altında Okur A ve Okur B sırasıyla görülmeli. İkinci ileti girintili olmalı. İzin verilmeyen üçüncü yanıt tarayıcıya gönderilmemeli. Yanıtlar ikinci baskının üç, üçüncü baskının dört katkı sayısını değiştirmemeli.

`/tr/studyo-onizleme?yanit=devam` doğrudan örnek baskı incelemesini açar. Şerhin altında yalnız Okur B ve “Devam iletisi” görünmeli. Tam dizi örneği `/tr/studyo-onizleme?yanit=dizi` adresinde ayrı sekmede açılır. Bu iki seçenek yalnızca yapay örnekleri karşılaştırır. Gerçek içerik için yetki vermez.

## Yayınevi sayfam · 31 Aralık 2026

Yerel Chrome örneğinde 390, 500 ve 1350 pikselde kitap ekleme, taslağı ayrı tutma, iki rafta yayımlama, tek kitap gizleme ve sayfayı kaldırma denendi. Bellek içi veritabanında iki yayınevi ayrı kaldı. Korumalı ortamda henüz doğrulanmadı.

- Onaylı deneme profiliyle /tr/studyo/sayfam içinde iki kitap oluşturun. Birinin rafta göster işaretini kaldırın. Taslak kaydının okura görünmediğini kontrol edin.
- Yayımlayın. İşaretli kitabın yayınevi ve ortak Okur Alanı üzerinden aynı tartışmayı açtığını doğrulayın.
- İkinci sekmede eski sürüm açıkken ilk sekmeden değişiklik kaydedin. Eski sekmeden güncelleme ilk kaydı ezmemeli.
- Yeni bir kitap satırını boş bırakın. Yayından kaldırmayı iptal edince sayfa görünür kalmalı. Onaylayınca sayfa ve kitaplar iki raftan kalkmalı. Paneli yeniden açınca son kayıtlı taslak korunmalı.
- Onayı kaldırılan veya oturumu değişen örnek profil eski formdan yayın yapamamalı.
