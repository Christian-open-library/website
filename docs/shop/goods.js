// Everything the shop sells. Prices include US shipping.
const A='https://archive.org/details/';
const PRICE={tee:36,boxy:48,crew:58,poster:{s:29,m:39,l:49},framed:{s:79,m:139,l:219},canvas:{l:119,b:149,x:289},set:209};
const SIZE={s:[12,16],m:[18,24],t:[12,18],u:[20,30],l:[24,36],b:[30,40],x:[40,60]};
const FRAME={black:'Black',oak:'Oak',white:'White'};

// name: [cloth color, color family]
const CLOTH={
tee:{Black:['#1b1b1c','black'],Graphite:['#3e3737','black'],Ivory:['#fff4d9','white'],Butter:['#ffe09e','yellow'],'Blue Spruce':['#4c6151','green'],Hemp:['#4F5232','green'],Brick:['#8d4b54','red'],Crimson:['#bb5151','red'],Espresso:['#87634a','brown'],'Blue Jean':['#707e8d','blue']},
crew:{Pepper:['#514f4c','black'],Grey:['#92928f','black'],White:['#ffffff','white'],Butter:['#ffdc8f','yellow'],'Blue Spruce':['#4c6151','green'],Crimson:['#bb5151','red'],'True Navy':['#202845','blue'],'Blue Jean':['#717b8d','blue']},
boxy:{'Faded Black':['#424242','black'],'Faded Bone':['#f3ede4','white'],'Faded Indigo':['#546274','blue'],'Faded Khaki':['#dbc4a2','brown'],'Faded Eucalyptus':['#d1cbad','green']}};
const FAMILY={black:['Black and gray','#2b2b2b'],white:['White and cream','#fff4d9'],red:['Red','#bb4a40'],yellow:['Gold and yellow','#e9b44c'],green:['Green','#4c6151'],blue:['Blue','#33507a'],brown:['Brown and tan','#87634a'],pink:['Pink and purple','#d9778c']};
// where the print sits on each garment picture, in percent: left, top, width, height, tilt
const CHEST={tee:[32.953,24.377,35.536,47.117,-0.71],boxy:[34.168,27.155,31.685,42.26,-0.306],crew:[34.839,30.027,31.17,41.475,-0.262]};
const CLOTHES={
tee:['Comfort Colors 1717','Heavy cotton that is dyed after it is sewn, so it feels washed in from the first day. Relaxed fit.','S M L XL 2XL 3XL 4XL',[[18.25,26.6],[20.25,28],[22,29.4],[24,30.75],[26,31.6],[27.75,32.5],[29.75,33.5]]],
boxy:['AS Colour 5082','Thicker cotton with a faded wash. Cut wide and boxy with dropped shoulders.','XS S M L XL 2XL 3XL',[[18.5,26.75],[20,27.75],[21.5,29],[23.25,30.5],[24.75,31.75],[26.25,33.25],[28,34]]],
crew:['Comfort Colors 1566','Thick fleece that is dyed after it is sewn. Relaxed fit. It runs small, so go up a size.','S M L XL 2XL 3XL',[[21,27.5],[23,28.5],[25,29.5],[26.5,30.5],[28,31.5],[29.5,32.5]]]};

// make your own: lettering (name, font, weight, style, always capitals), paper colors, ink colors
const LETTER={tall:['Tall','League Gothic',400,'normal'],heavy:['Heavy','Anton',400,'normal'],slab:['Slab','Alfa Slab One',400,'normal'],plain:['Plain','Libre Franklin',900,'normal'],book:['Book','Gloock',400,'normal'],italic:['Italic','Instrument Serif',400,'italic'],script:['Script','Shrikhand',400,'normal'],gothic:['Gothic','Grenze Gotisch',900,'normal']};
const PAPER={Black:'#1b1b1c',Cream:'#f7f0df',Red:'#a3231a',Navy:'#202845',Green:'#4c6151',Gold:'#e0a63a',Orange:'#e4662c',Pink:'#f0a48c','Light blue':'#9fc6d8',Plum:'#4c2340'};
const INK={Cream:'#f6ead2',Black:'#1b1b1c',Red:'#b52a1c',Gold:'#f0b04a',Navy:'#26337f',Green:'#33402b',Pink:'#ffb3a0'};

const TRAD={early:'Early church',catholic:'Catholic',reform:'Reformers',puritan:'Puritans',england:'Church of England',baptist:'Baptists',scots:'Scotland',kjv:'King James Bible'};
const SUBJ={sin:'Sin and repentance',grace:'Grace and freedom',hope:'Hope and comfort',christ:'Christ',reason:'Faith and reason',courage:'Courage',death:'Life and death',funny:'Funny',books:'Reading',mission:'Church and mission',bible:'Bible stories',pilgrim:'Pilgrim’s Progress',christmas:'Christmas',saints:'Saints',beasts:'Dragons and demons',hymns:'Hymns'};

// quotes: id, words, writer, year, tradition, subjects, where it is from, link to the old book, poster [paper, family, ink 1, ink 2], inks on dark cloth, inks on light cloth, shirt color, sweatshirt color
const Q=[
['read','Take up and read.','Augustine',397,'early','books','Confessions, 1838 translation, page 142',A+'cu31924029217309/page/leaf147/mode/1up',['#17655f','green','#fdeccd'],['#fdeccd'],['#17655f'],'Blue Spruce','White'],
['stand','Here I stand, I can do no other, God help me.','Martin Luther',1521,'reform','courage','At the Diet of Worms, as printed in his collected works in 1545. See the note in his Life and Letters, 1911',A+'lifelettersofmar00smitrich/page/leaf511/mode/1up',['#1b1b1c','black','#f4ead6','#d8452a'],['#f4ead6','#ef6a48'],['#1b1b1c','#b52a1c'],'Black','Pepper'],
['snail','By perseverance the snail reached the ark.','Charles Spurgeon',1889,'baptist','funny bible hope','The Salt-Cellars, 1889',A+'saltcellarsbein01spurgoog/page/leaf105/mode/1up',['#f7e7c6','white','#3f6b4d'],['#f7e7c6'],['#3f6b4d'],'Butter','White'],
['bald','Go up, thou bald head','2 Kings 2:23',1611,'kjv','funny bible','The King James Bible, 1917 printing. There were bears',A+'scofieldreferenc0000revc/page/leaf433/mode/1up',['#f6a93b','yellow','#5a1c14'],['#ffc163'],['#5a1c14'],'Espresso','Butter'],
['lion','Away with the Christians to the lion!','Tertullian',197,'early','courage funny','What the crowds shouted, as Tertullian tells it in his Apology. 1885 translation, page 47',A+'antenicenefather03robeuoft/page/leaf61/mode/1up',['#edbf5a','yellow','#7a1f16','#1f1712'],['#f3cd74','#ffe9bd'],['#7a1f16','#1f1712'],'Brick','Butter'],
];

// covers and pages: id, title, writer, year, tradition, subjects, width / height, sizes sharp enough edge to edge, sizes sharp enough with a white border, publisher, scan, color family, who scanned it, cover or page, what we did to the picture
const LOC='the Library of Congress';
const B=[
['pilgrim-1908','The Pilgrim’s Progress','John Bunyan',1908,'puritan','pilgrim',.654,'sml','sml','Penn Publishing Company, Philadelphia','pilgrimsprogress11buny','yellow',LOC],
['hark-1885','Hark! the Herald Angels Sing','Charles Wesley',1885,'england','christmas hymns',.7453,'sm','sm','E. P. Dutton, New York','harkheraldangels01wesl','green',LOC,'cover','sticker'],
['heroes-1900','Bible Heroes','Harriet T. Comstock',1900,'','bible courage',.7089,'sm','sml','A. L. Burt, New York','biblestories00coms','red',LOC],
['star-1903','Bible Stories for Young People','S. E. Dawes',1903,'','bible christmas',.6449,'sm','sml','T. Y. Crowell, New York','biblestoriesforc00dawe','green',LOC],
['hymns-1902','The Seven Great Hymns of the Church','Charles C. Nott',1902,'','hymns',.6483,'sm','sm','E. S. Gorham, New York','sevengreathymns00nott','yellow',LOC],
['grace-1894','The Means of Grace','Hermann Rolfus',1894,'catholic','grace',.6286,'sml','sml','Benziger Brothers, New York','meansofgracecomp00rolf','red',LOC],
['david-1898','Bible Heroes, David and Goliath','Mary A. Lathbury',1898,'','bible courage',.7438,'sml','sml','DeWolfe, Fiske, Boston','bibleheroesstori00lath','yellow',LOC,'cover','sticker'],
['shepherd-1895','The Shepherd Psalm','F. B. Meyer',1895,'baptist','hope bible',.6844,'sm','sm','Fleming H. Revell, New York and Chicago','shepherdpsalm00meye','green',LOC],
['night-1911','Bible Stories from the Old Testament','Della Thompson Lutes',1911,'','bible',.7296,'sm','sm','Arthur H. Crist, Cooperstown, New York','biblestoriesfrom00lute','blue',LOC],
['key-1874','The Key of Heaven','John Milner',1874,'catholic','hope',.7017,'sm','sm','T. Kelly, New York','keyofheavenorman00miln','brown',LOC],
['ruth-1899','Ruth, a Bible Heroine','Josephine Pollard',1899,'','bible',.7471,'sml','sml','Werner, New York and Akron, Ohio','ruthbibleheroine00poll','red',LOC],
['pilgrim-1898','The Pilgrim’s Progress','John Bunyan',1898,'puritan','pilgrim',.7069,'sml','sml','The Century Co., New York','pilgrimsprogress00buny_9','brown',LOC],
['saints-1887','Pictorial Lives of the Saints','John Gilmary Shea',1887,'catholic','saints',.6654,'sm','sml','','pictoriallivesof00shea_0','brown',LOC],
['sacredheart-1877','The Manual of the Sacred Heart','',1877,'catholic','christ',.6871,'sm','sm','','manualofsacredhe00unse','brown',LOC],
['lampstand-1916','Bible Stories to Read and Tell','Frances Jenkins Olcott',1916,'','bible books',.6857,'sm','sm','Houghton Mifflin, Boston','biblestoriestore01olco','blue',LOC],
['dore-lions','Daniel in the Lions’ Den','Gustave Doré',1890,'','bible courage',.75,'sm','sml','From The Doré Bible Gallery, Henry Altemus, Philadelphia','dorbiblegallery00dorg/page/n226/mode/1up','black',LOC,'page'],
['rhead-apollyon','Christian and Apollyon','John Bunyan',1898,'puritan','beasts pilgrim courage',.75,'sml','sml','Drawn by the Rhead brothers. The Century Co., New York','pilgrimsprogress00buny_9/page/n88/mode/1up','white',LOC,'page'],
['dore-storm','Christ Stilling the Tempest','Gustave Doré',1890,'','christ hope bible',.75,'sm','sml','From The Doré Bible Gallery, Henry Altemus, Philadelphia','dorbiblegallery00dorg/page/n274/mode/1up','black',LOC,'page'],
['commandment','The Great Commandment','Matthew 22:37-40',1883,'kjv','bible',.7643,'sml','sml','From The Doré Family Bible','dorfamilybible00np/page/n7/mode/1up','red',LOC,'page'],
['carol-hark','Hark! the Herald Angels Sing, 1846','Charles Wesley',1846,'england','christmas hymns',.7155,'sm','sm','From A Booke of Christmas Carols, London','bookeofchristmas00cund/page/n26/mode/1up','red',LOC,'page'],
['dore-star','The Star in the East','Gustave Doré',1890,'','christmas bible',.75,'sm','sml','From The Doré Bible Gallery, Henry Altemus, Philadelphia','dorbiblegallery00dorg/page/n250/mode/1up','black',LOC,'page'],
['dore-emmaus','The Journey to Emmaus','Gustave Doré',1890,'','christ hope bible',.75,'sm','sml','From The Doré Bible Gallery, Henry Altemus, Philadelphia','dorbiblegallery00dorg/page/n386/mode/1up','black',LOC,'page'],
['rhead-gate','The King Commands to Open the Gate','John Bunyan',1898,'puritan','pilgrim hope',.75,'sml','sml','Drawn by the Rhead brothers. The Century Co., New York','pilgrimsprogress00buny_9/page/n206/mode/1up','white',LOC,'page'],
['dore-horse','Death on the Pale Horse','Gustave Doré',1890,'','death bible',.75,'sm','sml','From The Doré Bible Gallery, Henry Altemus, Philadelphia','dorbiblegallery00dorg/page/n418/mode/1up','black',LOC,'page'],
];

// framed sets of three: id, title, pieces, subjects, tradition
const SETS=[
];

// how each scan holds up: sizes that print a little soft up close, and the sizes worth selling at all
const SOFT={"star-1903":"l","hymns-1902":"l","grace-1894":"l","holycross-1893":"m","shepherd-1895":"l","key-1874":"l","lent-1902":"l","pilgrim-1898":"l","forhissake-1900":"l","saints-1887":"l","christmas-1902":"l","knight-1914":"l","ark-1896":"l","faber-1874":"m","pilgrim-1903":"l","changed-1897":"l","ship-1915":"l","lilies-1893":"l","sacredheart-1877":"l","pilgrim-1878":"m","joan-1920":"l","keys-1914":"l","pearls-1881":"l","lampstand-1916":"l","fire-1908":"l","kempis-1892":"l","youngfolks-1891":"l","piety-1875":"l","goodshepherd-1913":"l","joan-1919":"m","spirit-1874":"l","festal-1883":"l","hereafter-1907":"l","childs-1891":"l","greatsaints-1880":"l","waiting-1869":"l","cathedrals-1917":"m","history-1904":"l","kingcross-1901":"l","milford-1890":"m","pilgrim-1914":"l","psalmody-1856":"l","story-1911":"l","angels-1881":"l","stories-1894":"l","sign-1873":"l","yearsaints-1891":"l","prayerbook-1860":"l","heaven-1897":"l","changedcross-1872":"m","carol-magi":"m","rhead-apollyon":"l","commandment":"l","rhead-life":"l","carol-merry":"m","rhead-gate":"l","creation":"m","dore-tomb":"m","carol-title":"m","dore-nativity":"m","rhead-armour":"l","carol-shepherds":"m","dore-furnace":"m","carol-watch":"m","rhead-cross":"l","dore-prodigal":"m","quarles":"m","dore-samaritan":"m","carol-mary":"m","dore-garden":"m","rhead-dream":"l","dore-elijah":"m","carol-star":"m","dore-supper":"m","rhead-despair":"l","dore-angel":"m","carol-song":"m","dore-peter":"m","rhead-fair":"l","dore-dusk":"m","carol-boar":"m","dore-daniel":"m","rhead-title":"l","dore-egypt":"m","carol-hail":"m","dore-ezekiel":"m","rhead-hill":"l","dore-cross":"m","quarles-owl":"m","dore-paul":"m","carol-ode":"m","dore-isaiah":"m","rhead-burden":"l","dore-mount":"m","dore-babel":"m","dore-ascension":"m","dore-wreck":"m","dore-eden":"m","dore-jonah":"m","pilgrim-1908":"l"},FITS={"pilgrim-1908":"sml","hark-1885":"sml","heroes-1900":"sml","star-1903":"sml","hymns-1902":"sml","grace-1894":"sml","holycross-1893":"sm","david-1898":"sml","shepherd-1895":"sml","night-1911":"sml","key-1874":"sml","ruth-1899":"sml","lent-1902":"sml","pilgrim-1898":"sml","rhyme-1923":"sml","forhissake-1900":"sml","saints-1887":"sml","christmas-1902":"sml","knight-1914":"sml","ark-1896":"sml","faber-1874":"sm","pilgrim-1903":"sml","changed-1897":"sml","ship-1915":"sml","lilies-1893":"sml","sacredheart-1877":"sml","pilgrim-1878":"sm","joan-1920":"sml","keys-1914":"sml","pearls-1881":"sml","lampstand-1916":"sml","fire-1908":"sml","kempis-1892":"sml","youngfolks-1891":"sml","piety-1875":"sml","goodshepherd-1913":"sml","joan-1919":"sm","spirit-1874":"sml","festal-1883":"sml","hereafter-1907":"sml","childs-1891":"sml","greatsaints-1880":"sml","waiting-1869":"sml","cathedrals-1917":"sm","history-1904":"sml","kingcross-1901":"sml","milford-1890":"sm","pilgrim-1914":"sml","psalmody-1856":"sml","story-1911":"sml","angels-1881":"sml","stories-1894":"sml","sign-1873":"sml","yearsaints-1891":"sml","prayerbook-1860":"sml","heaven-1897":"sml","changedcross-1872":"sm","dore-lions":"sml","carol-magi":"sm","rhead-apollyon":"sml","dore-storm":"sml","commandment":"sml","carol-hark":"sml","dore-star":"sml","rhead-life":"sml","carol-merry":"sm","dore-emmaus":"sml","rhead-gate":"sml","creation":"sm","dore-tomb":"sm","carol-title":"sm","dore-nativity":"sm","rhead-armour":"sml","carol-shepherds":"sm","dore-horse":"sml","dore-furnace":"sm","carol-watch":"sm","rhead-cross":"sml","dore-prodigal":"sm","quarles":"sm","dore-samaritan":"sm","carol-mary":"sm","dore-garden":"sm","rhead-dream":"sml","dore-elijah":"sm","carol-star":"sm","dore-supper":"sm","rhead-despair":"sml","dore-angel":"sm","carol-song":"sm","dore-peter":"sm","rhead-fair":"sml","dore-dusk":"sm","carol-boar":"sm","dore-daniel":"sm","rhead-title":"sml","dore-egypt":"sm","carol-hail":"sm","dore-ezekiel":"sm","rhead-hill":"sml","dore-cross":"sm","quarles-owl":"sm","dore-paul":"sm","carol-ode":"sm","dore-isaiah":"sm","rhead-burden":"sml","dore-mount":"sm","dore-babel":"sm","dore-ascension":"sm","dore-wreck":"sm","dore-eden":"sm","dore-jonah":"sm"};
// the famous drawings: id, title, artist, how it was made, when, year for sorting, tradition, subjects, sizes that hold up, sizes a little soft up close, where the scan is, color, what it was made for, what was scanned
const P=[
['art-horsemen','The Four Horsemen','Albrecht Dürer','Woodcut','about 1498',1498,'','death bible','sml','','clevelandart-1932.313-the-four-horsemen-fr','black','','a real old print'],
['art-empyrean','The White Rose of Heaven','Gustave Doré','Engraving','printed in 1893',1893,'','hope','sm','m','visionofpurgator00dantuoft/page/n460/mode/1up','black',' for Dante’s Paradise','a real old book'],
['art-knight','Knight, Death, and the Devil','Albrecht Dürer','Engraving','1513',1513,'','courage death beasts','sml','','clevelandart-1965.231-knight-death-and-the','black','','a real old print'],
['art-jerome','St. Jerome in His Study','Albrecht Dürer','Engraving','1514',1514,'early catholic','saints books','sml','','clevelandart-1972.29-st-jerome-in-his-stu','black','','a real old print'],
['art-hurled','Satan Hurled from Heaven','Gustave Doré','Engraving','printed in the 1860s',1866,'','beasts','sm','m','miltonsparadisel00miltuoft/page/n55/mode/1up','black',' for Milton’s Paradise Lost','a real old book'],
['art-luther','Martin Luther as a Monk','Lucas Cranach','Engraving','1520',1520,'reform','courage','sm','','mma_martin_luther_as_an_augustinian_monk_358260','brown','','a real old print'],
['art-michael','St. Michael Fighting the Dragon','Albrecht Dürer','Woodcut','1511',1511,'','bible beasts','sml','','clevelandart-1922.94.13-revelation-of-st-joh','black','','a real old print'],
['art-stars','When the Morning Stars Sang Together','William Blake','Engraving','1825',1825,'','bible hope','sml','','clevelandart-1963.303.15-the-book-of-job-pl-1','black','','a real old print'],
['art-rprodigal','The Return of the Prodigal Son','Rembrandt','Etching','1636',1636,'','grace bible','sml','','clevelandart-1922.278-return-of-the-prodig','black','','a real old print'],
['art-melencolia','Melencolia I','Albrecht Dürer','Engraving','1514',1514,'','reason','sml','','clevelandart-1926.211-melencolia-i','black','','a real old print'],
['art-anthony','St. Anthony Tormented by Demons','Martin Schongauer','Engraving','about 1470',1470,'early catholic','saints beasts','sm','','mma_saint_anthony_tormented_by_demons_336142','brown','','a real old print'],
['art-sibyl','Study for the Sistine Ceiling','Michelangelo','Red chalk drawing','about 1510',1510,'','bible','sm','','mma_studies_for_the_libyan_sibyl_recto_studies_for_the_libyan_sibyl_and_a_sma_337497','red','','the real drawing'],
['art-torch','The Descent from the Cross','Rembrandt','Etching','1654',1654,'','christ bible death','sml','','clevelandart-1986.77-the-descent-from-the','black','','a real old print']
];
