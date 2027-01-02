import assert from "node:assert/strict";
import test from "node:test";
import {publicationLink,publicationHash,publicName,publicationMatches,archiveView} from "../app/lib/publication.mjs";
import {houseBooks} from "../app/lib/house.mjs";

test("Yayınevi baskı bildirimi doğru kitabın kişisel katkı filtresini açar",()=>{
 const id="aaaaaaaa-1111-4000-8000-111111111111";
 const [book]=houseBooks({id,books:[{id:"b".repeat(32),language:"tr"}]},"tr");
 const href=publicationLink("publication:"+book.id+":4",{},"tr");
 assert.equal(href,book.versions[0].href+"#katkilarim-4");
 const hash=href.slice(href.indexOf("#"));
 assert.deepEqual(archiveView(hash,true),{issue:"4",onlyMine:true,inviteSignIn:false});
 assert.equal(archiveView(hash,false).inviteSignIn,true);
 const entries=[
  {edition:4,user_id:"a",author:"Deniz"},
  {edition:4,user_id:"b",author:"Deniz"},
  {edition:3,user_id:"a",author:"Deniz"}
 ];
 for(const member of ["a","b",null,"a"]){
  const filter=archiveView(hash,Boolean(member));
  const visible=entries.filter(row=>publicationMatches(row,filter.issue,"",filter.onlyMine,member));
  assert.deepEqual(visible.map(row=>row.user_id),member?[member]:["a","b"]);
 }
 assert.equal(publicationLink("publication:"+book.id.slice(0,-1)+":4",{},"tr"),null);
});

test("Baskı bildirimi bilinen esere ve ilgili baskıya gider",()=>{
 const paths={1497:["platon","devlet"]};
 assert.equal(publicationLink("publication:platon-devlet:3",paths,"tr"),"/tr/books/eser/1497?yayin=3&filtre=benim");
 assert.equal(publicationHash("3"),"#yayinda-3");
 for(const t of ["publication:other:2","publisher","publication:platon-devlet:1","publication:platon-devlet:2/extra"])
   assert.equal(publicationLink(t,paths,"tr"),null);
 assert.equal(publicationHash(["3"]),"");
});

test("Katkı sahibi alanında otomatik e-posta adları kullanılmaz",()=>{
 const email="okur@example.invalid";
 for(const username of ["Okur",email,"kevser_user"," "])assert.equal(publicName({username,email}),null);
 assert.equal(publicName({username:"İpek",email}),"İpek");
});

test("Aynı adla yazan üyelerin baskı filtreleri hesap kimliğine bağlıdır",()=>{
 const row={edition:3,user_id:"a",author:"İpek",content:"İlk rubai"};
 assert.equal(publicationMatches(row,"3","ipek",true,"a"),true);
 assert.equal(publicationMatches(row,"3","ilk",true,"b"),false);
 assert.equal(publicationMatches(row,"3","",true,null),false);
 assert.equal(publicationMatches(row,"2","",true,"a"),false);
 assert.equal(publicationMatches(row,"","ilk",false,"b"),true);
});

import {archiveFilter} from "../app/lib/publication.mjs";
import {archiveContext,readerDestination} from "../app/lib/readerLinks.mjs";
test("Bildirim kişisel filtreyi taşır, ortak arşiv bağlantısı tüm katkıları gösterir",()=>{
 const params={yayin:"3",filtre:"benim"};
 const target=readerDestination("/tr/books/platon/devlet/grc","1497-grc",params);
 assert.equal(target,"/tr/books/platon/devlet/grc?baski=1497-grc#katkilarim-3");
 assert.deepEqual(archiveContext("#katkilarim-3",""),params);
 assert.deepEqual(archiveFilter("#yayinda-3"),{yayin:"3"});
 for(const hash of ["","#katkilarim-1","#katkilarim-03","#katkilarim-2-extra","#other-3"])
   assert.equal(archiveFilter(hash),null);
});

test("Misafir yayımlanmış katkıları görür, kişisel bildirim filtresi yalnız oturumla çalışır",()=>{
 for(const signedIn of [false,true]){
   assert.deepEqual(archiveView("#yayinda-2",signedIn),{issue:"2",onlyMine:false,inviteSignIn:false});
   assert.deepEqual(archiveView("#katkilarim-2",signedIn),{issue:"2",onlyMine:signedIn,inviteSignIn:!signedIn});
 }
 assert.equal(archiveView("#katkilarim-0",true),null);
});
