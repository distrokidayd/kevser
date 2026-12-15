alter table public.classic_editions add column book_id uuid references public.books(id);
create index classic_edition_book on public.classic_editions(book_id);

create temporary table kevser_classic_map(work_id text primary key,title text,author text,slug text unique) on commit drop;
insert into kevser_classic_map values
('246','Rubailer','Ömer Hayyam','omerhayyam-rubailer'),
('45159','Mevlânâ’dan Seçmeler','Mevlânâ Celâleddîn-i Rûmî','mevlana-celaleddin-i-rumi-mevlanadan-secmeler'),
('45158','Câmî’den Seçmeler','Abdurrahman Câmî','abdurrahman-cami-camiden-secmeler'),
('13060','Fars Edebiyatından Seçmeler · I','Çeşitli yazarlar','cesitli-yazarlar-fars-edebiyatindan-secmeler-i'),
('128','Binbir Gece Masalları','Anonim','anonim-binbir-gece-masallari'),
('16949','Bir İran Bahçesinden Çiçekler','W. A. Clouston','w-a-clouston-bir-iran-bahcesinden-cicekler'),
('1497','Devlet','Platon','platon-devlet'),
('1656','Sokrates’in Savunması','Platon','platon-sokratesin-savunmasi'),
('1657','Kriton','Platon','platon-kriton'),
('1658','Phaidon','Platon','platon-phaidon'),
('1600','Şölen','Platon','platon-solen'),
('1642','Euthyphron','Platon','platon-euthyphron'),
('1974','Poetika','Aristoteles','aristoteles-poetika'),
('8438','Nikomakhos’a Etik','Aristoteles','aristoteles-nikomakhosa-etik'),
('2412','Kategoriler','Aristoteles','aristoteles-kategoriler'),
('2680','Kendime Düşünceler','Marcus Aurelius','marcus-aurelius-kendime-dusunceler'),
('45109','El Kitabı','Epiktetos','epiktetos-el-kitabi'),
('1000','İlahi Komedya','Dante Alighieri','dante-alighieri-ilahi-komedya'),
('1232','Hükümdar','Niccolò Machiavelli','niccolo-machiavelli-hukumdar'),
('871','Altın Sözler','Epiktetos','epiktetos-altin-sozler');

insert into public.books(title,author,slug)
select title,author,slug from kevser_classic_map
on conflict(slug) do nothing;

update public.classic_editions e set book_id=b.id
from kevser_classic_map m join public.books b on b.slug=m.slug
where e.work_id=m.work_id and e.book_id is null;
