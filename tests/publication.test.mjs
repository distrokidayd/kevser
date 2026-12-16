import assert from "node:assert/strict";
import test from "node:test";
import {publicationLink,publicationHash,publicName,publicationMatches} from "../app/lib/publication.mjs";

test("Baskı bildirimi bilinen esere ve ilgili baskıya gider",()=>{
 const paths={1497:["platon","devlet"]};
 assert.equal(publicationLink("publication:platon-devlet:3",paths,"tr"),"/tr/books/eser/1497?yayin=3");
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
