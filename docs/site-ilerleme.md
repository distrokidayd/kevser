# Kevser site ilerlemesi

## 2 Ocak 2027 10.59 UTC · Kitap sohbetinde eksik profil

Oturumu açık olup Kevser profili bulunmayan okur artık tekrar girişe gönderilmiyor. Profil ayrı sekmede açılıyor. Okur sohbet veya etkinlik penceresinden ayrılmadan üyeliğini yeniden kontrol edebiliyor. Doğrulamadan önce adlar gizli ve gönderim kapalı kalıyor. Yapay üyeyle yerel Chrome testleri 390×844 ve 1366×768 ölçülerinde geçti. Yalnız önizleme. Sırada kitap değiştirirken sohbet odası ve taslak ayrımını kontrol et. Canlı yayın ve canlı veritabanı onayları hâlâ bekleniyor.

## 2 Ocak 2027 · Okur Alanı

Canlıda e9071dc ile Rubailer sayfasında misafir oyu denendi. Clerk giriş ekranı ve yerel dialog aynı anda açıktı. Tek başına ayrıntılar ve küçültme çalıştı. Kitap kapakları ilk fare tıklamasını iptal ediyordu. Sohbet canlıda kapalıydı.

Korumalı önizlemede 3d291af hazır. İlk tıklamada açılış, girişten önce dialog kapatma, yanıtla, ayrıntılardan dönüş ve bağımsız küçültme uygulandı. 514 test geçti. Yerel Chrome testi 390×844 ve 1366×768 ölçülerinde geçti. Giriş, mesaj ve oy işlemlerinde örnek veri kullanıldı.

Canlı veritabanı ve yayın için ayrı onay bekleniyor. Onay gelmeden main dalına gönderme. Sohbetin üretim yolunu veritabanı hazır olmadan etkinleştirme. Üretimde discussion_replies tablosunda status, score ve root_reply_id eksik. Oda işlevleri bunlara bağımlı. Kalıcı kurulum yok. Geri alınan denemede uyumluluk için satırın JSON gösteriminden eksik sütunlar okundu. Önizlemede oda ve etkinlikleri sınamaya devam et. Giriş yapmış ama profiles kaydı olmayan üyenin yetersiz yönlendirilmesini, kitaplar arasında oda ayrımını ve özel mesaj durumunu incele. Kullanıcı onayı gelmediyse bu işleri bekletme.
