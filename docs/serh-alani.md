# Şerh Alanı • Tasarım ve geliştirme notları

## Sekmeler

1. Kevser Platformu Şerh Alanı en başta, yayınevlerinden ayrı ve sabit durur. Tüm yayınevlerinin eserlerini bir araya getirir.
2. Kevser Yayın Evi Şerh Alanı varsayılan olarak açılır. Şu anda tek yayınevi olduğu için iki alanın içeriği aynıdır. Yeni yayınevleri eklenince yayınevi sekmelerinde yalnızca o yayınevinin kitapları gösterilir.
3. Fareyle çift tıklama, dokunmatik ekranda tek dokunuş veya klavyede Enter, seçilen dildeki kitap tartışma sayfasını açar. Dil seçilmediyse özgün baskı önceliklidir.
4. Klasikler ve popüler kitaplar birlikte gösterilir. İbrahim Milleti Suhufları bu listenin dışındadır. Kapakta eser adı, yazar, varsa çevirmen ve baskı numarası bulunur. Kapak ilgili eserin diline ait tartışma sayfasına bağlanır.

## Sıralama

- Varsayılan seçenek En çok baskı. Yayımlanmış en yüksek baskı numarası önce gelir. Yeni baskılar okur yorumlarıyla zenginleştiği için bu sıra, baskılara giren yorumları öne çıkarır.
- İlk baskıdaki kitaplar kendi aralarında toplam yorum sayısına göre çoktan aza sıralanır. Örneğin 2. baskıdaki bir eser önce, ardından 28 yorumlu ve 9 yorumlu iki ilk baskı gelir.
- Taslakta aynı baskı numarasındaki diğer eserlerde önce baskılara giren yorum sayısı, eşitlik sürerse eser adı kullanıldı. İlk baskılarda eşit yorum sayısında eser adı esas alındı. Bunlar öneridir.
- Diğer seçenekler eser adına göre A–Z ve Z–A, en yeniler ve en eskiler. Tarih için taslakta eserin ilk yayımlanma tarihi esas alındı. Hangi tarihin kullanılacağı uygulama öncesi netleştirilebilir.

## Dinamik arama

Yazılan her harfte kutunun altında kitap ve yazar önerileri yenilenir. Türkçe büyük ve küçük harfler eşleşir. Başlığı veya yazar adı girilen harflerle başlayanlar önce gelir. Ardından diğer kelimelerin başındaki eşleşmeler gösterilebilir. Böylece De ile Devlet, Rüzgârın Defteri ve Selim Derin görünür. Dev yazılınca yalnız Devlet kalır. Harf silindiğinde uygun öneriler geri gelir.

Kitap seçiminde eser, yazar seçiminde o yazarın kitapları gösterilir. Dil ve baskı filtreleri ile seçili sıralama korunur. Ok tuşlarıyla öneri seçilebilir, Enter uygular, Esc listeyi kapatır.

Klasiklerde gerçek baskı ve yorum kayıtları, örnek popüler kitaplarda açık sekmede yazılan yorumlar kullanılır. Tarih yoksa katalog ekleme sırası kullanılır. Sadece doğrulanmış çevirmenler gösterilir. Diğer yayınevi siteleri ve alan adı ayarları sonraki aşamadadır.
