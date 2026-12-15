# Kevser önizlemesini doğrulama

## Okur akışı

1. /tr/books/tur/klasikler adresindeki Orijinal görünümünde “Sokratesin Savunmasi” yazın. Başlık önerilerde yer alır. Türkçe başlıkla arama yapılması Türkçe bir baskı bulunduğu anlamına gelmez.
2. “Tüm dillerde göster” ile İngilizce baskıyı açın. Beklenen adres /tr/books/platon/sokratesin-savunmasi/en. Devlet için özgün baskı /tr/books/platon/devlet/grc adresindedir.
3. Test hesabıyla ücretsiz baskıyı kitaplığa ekleyin. Kitaplığımdaki bağlantı aynı esere ve baskı diline dönmelidir. Ücretsiz ekleme tek başına mühür yetkisi vermez.
4. Ayrı test ortamında Devlet için başka eserin mührünü deneyin. Kod korunmalıdır. Kodu doğru esere bağladıktan sonra o eserdeki 70 puanlık oyun etkisi 280, olumlu bakiyenin kalanı 30 olmalıdır.
5. Katkı, yanıt ve çeviri gönderin. Çeviri ayrı sekmede kalmalıdır. 40 benzersiz katkı bulunan örnek eserde ikinci baskıya 20 katkı seçilir.

## Veritabanı denemesi

tests/previewDatabase.mjs dosyasındaki order dizisi SQL dosyalarının bağımlılık sırasını verir. Aynı tarih öneki birden çok dosyada kullanıldığı için doğrudan alfabetik sıralama ve tarih temelli otomatik geçiş uygun değildir. Önce hedefteki geçiş geçmişi ve mevcut nesneler karşılaştırılmalıdır. Özellikle çevrim içi katalogda önceden kurulmuş tablolar olabilir.

Test düzeneği mevcut temel tabloların yalnızca gereken alanlarını bellekte oluşturur. Her SQL dosyasını ayrı işlemde yürütür. Klasik baskı eşlemesindeki geçici tablo bu işlem boyunca korunur. Ardından sunucu rolü ile okur akışını sınar. Gerçek Supabase bağlantısı, Clerk oturumu veya ödeme gerekmez.

PowerShell ile proje dizininde çalıştırın. PGlite modülü ayrı kurulduysa ikinci komutta modülün index.js yolunu son argüman olarak verin.

~~~powershell
node --test tests/*.test.mjs
node tests/previewDatabase.mjs
~~~

## Medya katkıları

Önizlemede seçilen dosya ve deneme oyu tarayıcıda kalır. Her dosyanın ve örnek okurun ayrı deneme bakiyesi vardır. Gerçek işlemlerde üyenin günlük hakları bütün katkılarda ortaktır.

Veritabanı denemesinde aynı açıklamalı üç ayrı dosya oy alır ve ikinci baskıya girer. Aynı üyenin aynı esere sunduğu aynı dosya tek katkı sayılır. Bir dosyanın farklı kodlanmış kopyaları farklı dosya özeti üretir. İçeriğin özgünlüğü ayrıca değerlendirilmelidir.

Gerçek yükleme öncesinde sunucu özel depolamadaki nesnenin sahibini, dosya türünü ve özetini doğrulamalıdır. Kayıt işlevine tarayıcıdan nesne kimliği veya dosya özeti aktarılmaz. Dosya sunumu ve yetkili oynatma henüz bağlı değildir.

## Paylaşıma açmadan önce

- Ayrı bir test veritabanında gerçek şema, roller, kısıtlar ve oturumlarla aynı akış doğrulanmalıdır. Bellek testi barındırılan hizmetlerin çalıştığını kanıtlamaz.
- Yayıncı başvurusu, sözleşme değişiklikleri ve karar işlemleri için gerçek yazma seçenekleri kapalı kalmalıdır. /tr/basvuru-denemesi sayfasındaki kayıt cihazda kalır.
- /tr/oy-denemesi ve /tr/oy-denemesi#baskilar örnek verilerle çalışır. Popüler Kitaplar örnek rafı sekmeye özeldir. Suhuflar takvimi özel arşivi içermez.
- Ödeme, mağaza dağıtımı, kalıcı dosya yükleme ve canlıya geçiş bu denemenin dışında tutulur. Canlıya geçiş için ayrıca onay alınır.
