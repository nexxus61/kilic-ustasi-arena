/* ============================================================================
 * kanon.js — Hikâyenin baştan sona özeti (kaynak: "Tam Hikâye Temeli — Kırık Yemin"). Admin'in Hikâye sekmesi okur; oyuncu görmez, oyunun sözlerini değiştirmez.
 * KANON: bölümler, okuma sırasıyla: { id, ad, alt, parca: [{ ad, metin }] } • metin: paragraf; [söyleyen, söz] ise alıntı; { ad: açıklama } ise madde listesi
 * ==========================================================================*/
export const KANON = Object.freeze([
  { id: 'cember', ad: 'Büyük Çember', alt: 'Dünya ve yasaları', parca: [
    { ad: 'Bir ödül değil, bir mühür', metin: [
      'Kılıcını kusursuzluğa erdirmek isteyen her savaşçının hedefi Büyük Çember\'dir. Rivayete göre bininci odadaki Obsidyen Taht\'a ulaşan, yenilmezliğin sırrını ve mutlak özgürlüğü kazanır. İçeri girenlerden hiçbiri geri dönmemiştir.',
      'Gerçekte Çember, yüzyıllar önce dünyayı yutan Unutuş adlı çürümeyi durdurmak için kurulmuş bir pota ve mühürdür. Zamanla amacını unutmuş, içine düşenleri sonsuz bir sınava hapseden bir makineye dönüşmüştür.'
    ] },
    { ad: 'Üç kırılmaz yasa', metin: [{
      'Döngü ve Hafıza': 'Çember\'de ölen gerçekten ölmez. Külleri en dibe, Pas Çukuru\'na (Bölüm 1) çekilir; hafızası silinmiş olarak yeniden uyanır.',
      '500. Kapı\'nın Kan Kilidi': 'İlk 500 bölüm hazırlıktır. Yasak Bölge\'ye (501–1000) ve Taht\'a giden kapı, ancak birbirine bağlı iki ruhtan biri ötekini feda eder ve onun 500 oda boyunca biriktirdiği kılıç özünü alırsa açılır.',
      'Seçilmiş Tanık Laneti': 'Çember\'e birlikte düşen iki âşıktan biri her döngüde her şeyi unutur. Öteki ise yaşanan bütün döngüleri eksiksiz hatırlamakla lanetlidir.'
    }, 'Oyuncunun seçtiği kahraman için macera birinci gündür. Onu sığınakta karşılayan sevgilisi içinse kırk yedinci döngüdür.'] }
  ] },
  { id: 'kahramanlar', ad: 'Alaz ve Sera', alt: 'İki âşık, iki zıt kılıç', parca: [
    { ad: 'Seçilen ve seçilmeyen', metin: [
      'Oyuncu ikisinden birini seçer. Seçmediği kişi hikâyeden silinmez: kahramanın sevgilisi, kanla mühürlenmiş yeminli ortağı, 499. bölüme kadar sığınaktaki tek dostu, 500\'deki ihanetin ve 1000\'deki son düellonun sahibidir. Aşağıda ona yalnızca "sevgilisi" denir; hikâye iki seçimde de aynıdır.',
      'Kahramana bir kez özel ad verilebilir ve bu ad kilitlenir. Sevgilinin adı hep kendi adıdır.'
    ] },
    { ad: 'Stiller ve simgeler', metin: [{
      'Alaz, Kor Kesimi': 'Ağır, geniş ve kırıcı; iki vuruşlu tok bir ritim. Isınan kılıcı (Kızgın Uç) zırh ve kalkan kırar. Simgesi keskin köşeli, altın ve kızıl Kor Kırığı\'dır.',
      'Sera, Gümüş Akış': 'Seri, uzun ve akışkan; üç vuruşlu bir seri. Hasar almadan biriken Akış, derin bir kanama bırakır. Simgesi kavisli, ay gümüşü Gümüş Girdap\'tır.',
      'Tam Tutulma Mührü': 'İki simge üst üste gelince tek çizgi eksilmeden birleşir. Girdap kırk yedi kez başa saran döngüyü, yıldız ise onu parçalayacak kırığı temsil eder.'
    }, 'Sevgili 750 ve 1000\'de hep kahramanın karşıtı olan stille savaşır.'] }
  ] },
  { id: 'uyanis', ad: 'Pas Çukuru\'nda uyanış', alt: 'Bölüm 1 • Yalanın başladığı yer', parca: [
    { ad: 'Sargılı kol', metin: [
      'Kahraman, arenanın en dibinde, hafızası paramparça ve göğsünde sönük bir yara iziyle uyanır. Başında sevgilisi vardır; sağ kolu beyaz bir sargıyla sarılıdır.',
      ['Sevgilisi', 'İkimiz de Büyük Çember\'e birlikte düştük. Düşüşte kılıç kolum kırıldı, artık savaşamıyorum. Ama seni bu çukurda yalnız bırakmam. 500. Kapı\'yı açtığın gün buradan el ele çıkacağız.'],
      'Sığınakta ocağı yakar, çeliği döver, kahraman her düştüğünde onu yemin mührüyle geri çeker. Söylediği tek yalan koludur: kırık değildir. Sargı, eski döngülerin yara izlerini ve kendi simgesini saklar.'
    ] },
    { ad: 'Sığınaktaki dört evre', metin: [{
      '1–150, sıcak yakınlık': 'Takılmalar, flört ve güven. Her kurtarışta bir öpücük borcu birikir.',
      '151–350, dil sürçmeleri': 'Sevgili, bu döngüde hiç yaşanmamış şeyleri ağzından kaçırır: "Sol omzunu yine açık bırakıyorsun. On ikinci—". Yağmurda yürümeyi sevdiğini bilir; kahraman bunu ona hiç söylememiştir.',
      '351–499, gizli veda': 'Şefkat ağırlaşır. "Söz ver, benden nefret etsen bile nefes almaya devam edeceksin." Kahraman bunu büyük savaşın endişesi sanır.',
      '501–1000, boş sığınak': 'Laf atan kimse kalmaz; yalnızca eski sözlerin taş duvardaki yankısı duyulur.'
    }] }
  ] },
  { id: 'gizem', ad: 'Sığınağın sakladığı', alt: 'Bölüm 1–499 • Her sistemin gerçeği', parca: [
    { ad: 'Görünen ve gerçek', metin: ['İlk yarıda sıcak görünen her şey, ihanetten sonra başka bir anlam kazanır:', {
      'Yenilgi ve perde başı': 'Sevgili onu yalnızca merhametinden değil, 500\'e kırılmadan pişsin diye geri çeker.',
      'Demirci': 'Kılıca basılan her seviye bir Aktarım Damgası\'dır. 500 odanın gücü kabzada birikir ve kan kilidini açacak tek silah olur. Kabzada giderek sevgilinin simgesi parlar.',
      'Ayna Düellosu': 'Sırça eğitmez; kahramanın kaçış yönünü, ritmini ve tereddüdünü, yani Savaş DNA\'sını sevgilinin yüzüğüne aktarır. Üst kademede gölge bazen onun duruşuyla durur.',
      'Tılsımlar': 'Özgürlük parçası diye verilir; Yasak Taht\'ı açacak kurban mühürleridir.',
      'Rünler': 'Taht\'ın eski mühür yazılarıdır. Çözüldükçe "Özgürlük" değil, "Kanla Mührü Kır" yazdığı anlaşılır.',
      'Kostümler': 'Düşmüş ustaların emanetleri sanılır. Çoğu, önceki 46 döngüde ölüp unutulan kahramanın kendisidir. Birinin astarında bir not vardır: "Sargının altında kırık yoktu. Neden yalan söyledin?"',
      'Ustalık': 'Yeni öğrenilen bir şey değil, 46 döngünün uyanan kas hafızasıdır.',
      'Ulti (İkili Yemin)': 'Her patlayışta bağı tek taraflı kilitlemeye yaklaşır. 400\'den sonra mühürde kızıl bir çatlak yanar.',
      'Günlük görevler': 'Sevgilinin notları kahramanı bilerek Ayna\'ya ve bosslara iter: DNA kaydı tamamlansın, kılıç hızla doysun diye.',
      'Vitrin': 'Bir koleksiyon değil, döngülerin sessiz arşividir. 501\'den sonra eski açıklamaların üstü çizilir.',
      'Bosslar': 'Kahramanı önceki döngülerden tanırlar. "Yine mi geldi? Sığınaktaki o ses seni kaçıncı kez geri çekti?"',
      'Tuzaklar': '501\'den sonra sevgilinin önden geçerken bıraktığı mühür izlerini taşır.'
    }] }
  ] },
  { id: 'kitap1', ad: 'Birinci Kitap: Yemin ve Küller', alt: 'Bölüm 1–500', parca: [
    { ad: 'Kapıya giden beş çağ', metin: [{
      'I. Pas ve Kül Çukuru (1–100)': 'Uyanış ve ilk güven. İkisinin tek hayali çukurdan çıkmaktır. Bosslar: Zincirli Cellat (50), Pas Lordu Demirkıran (100).',
      'II. Sırça Galerisi (101–200)': 'Hız ve gölgeler katı. Sevgili ilk kez geçmiş döngülerden ayrıntılar kaçırır. Bosslar: Aynasız Suikastçı (150), Kırık Sırça Hanımı (200).',
      'III. Kızıl Ocaklar (201–300)': 'Silahların dövüldüğü yeraltı fırınları. Bosslar kahramanı daha önce gördüklerini fısıldar. Bosslar: Körük Bekçisi (250), Kor Padişahı (300).',
      'IV. Sessiz Zirve (301–400)': 'Göğe açılan surlar. Kahraman özgürlüğe yaklaştığını sanır; sevgilisi her gece daha az konuşur ve mühürleri sayar. Bosslar: Fırtına Okçusu (350), Buzul Hakemi (400).',
      'V. Büyük Kapı Eşiği (401–500)': 'Kapı\'nın muhafızları. Sevgili son on odada gözlerinin içine bakamaz: "Bu son eşik. Ne olursa olsun beni affetme." Bosslar: Kızıl General (450), Mühür Bekçisi (500).'
    }] }
  ] },
  { id: 'ihanet', ad: 'Bölüm 500: İhanet', alt: 'Hikâyenin kırıldığı an', parca: [
    { ad: 'Zafer sessizliği', metin: ['Mühür Bekçisi düşer ama zafer sesi gelmez, altın dökülmez. Savaşın müziği susar, dev kapı altın ışıkla aralanır ve yere Çember Anahtarı düşer. Kahraman kılıcını indirir. Arkasından tanıdık adımlar duyulur; gülümseyerek sevgilisine döner. Başardıklarını sanır.'] },
    { ad: 'Sargı ve hançer', metin: ['Sevgilisinin sargısı çözülüp düşer. Kolunda kırık yoktur; eski döngülerin soluk izleri ve parlayan simgesi vardır. Onu kendine çeker ve gizli obsidyen hançeri göğsüne saplar. Kahraman diz çöker. Sevgilisi, 500 bölüm boyunca birlikte dövdükleri Yemin Kılıcı\'nı elinden alır; Aktarım Damgası alev alır, bütün birikim ona akar ve Tam Tutulma Mührü ikiye yarılır. Ardından Çember Anahtarı\'nı da alır.',
      ['Sevgilisi', 'Kırk altı kez burada kollarımda öldün. Her seferinde Çember bizi başa sardı, senin hafızanı sildi, bana ise her çığlığını izlettirdi. Bu laneti bitirmenin tek yolu 1000\'deki Taht. Ve 500. Kapı yalnızca en sevdiğinin kanıyla açılıyor.']] },
    { ad: 'Neden öldürdü?', metin: ['Nefretten değil, onu korumak için. Kendi kılıcıyla son darbeyi indirirken "Çukura geri dön. Beni bir kez daha unut, bu cehenneme tek başıma ineceğim" der. Kahramanın Pas Çukuru\'nda, hiçbir şey hatırlamadan güvende uyanacağını sanır.'] },
    { ad: 'İlk kez bozulan döngü', metin: ['Kahraman dipsizliğe düşerken Mühür Bekçisi\'nin son kıvılcımı, göğsündeki kırık yemin yüzüğünün yarısını soğuk mavi bir alevle tutuşturur. Arena onu birinci bölüme çekemez. Kapı\'nın altındaki Kırık Eşik\'e (Bölüm 501) düşer. Kılıcı yoktur; yanında yalnızca yere saplı, çatlak ama keskin bir Obsidyen Kılıç Kırığı durur.', 'Hafızası ilk kez silinmemiştir. Onu öldü sanan sevgilisi ise çoktan 501–1000 karanlığına tırmanmaya başlamıştır.'] }
  ] },
  { id: 'kitap2', ad: 'İkinci Kitap: Kırık Yemin', alt: 'Bölüm 501–1000 • Uyanan hafıza', parca: [
    { ad: 'Soğuyan ocak', metin: ['Ateş söner, sevgilinin durduğu yerde yalnızca sargısı kalır. Sıcak notların yerini onun tırmanırken bıraktığı Takip İzleri alır. Kahraman artık çeliğini kendi döver: Yasak Ocak\'ta obsidyen kırığını Çatlak Özü ve altınla işler. Güç eskisi kadar hızlı artmaz; ama sabırla kurulan doğru yapı da 1000\'e ulaşır. Ultisi de yarımdır: Tutulma Yarığı "Yalnız Kor"a, Gümüş Kafes "Çatlak Hilal"e dönüşür.'] },
    { ad: 'VI. Kırık Eşik (501–600)', metin: ['Saf öfke. 550\'de, eski bir zırh parçasındaki uyarı notunun kendi el yazısı olduğunu fark eder: o "eski savaşçılar" hep kendisidir. Bosslar: Küllerin Muhafızı (550), Eşik Yargıcı (600).'] },
    { ad: 'VII. Unutulmuş Döngüler (601–700)', metin: ['Döngü 1: kol kola gülerek savaşmışlar, kahraman 500. Kapı\'da onun kollarında can vermiştir. Döngü 14: sevgilisi onun yerine kendini feda etmiş, Çember ise onun hafızasını bilerek açık bırakıp işkence etmiştir. Bosslar: Kum Saati Bekçisi (650), İkiz Anılar (700).'] },
    { ad: 'VIII. Kanlı Ay Çemberi (701–800)', metin: ['750\'de kahraman sevgilisine yetişir. Onun yaşadığını ve her şeyi hatırladığını gören sevgilinin buz gibi maskesi ilk kez parçalanır. Zıt stilini ona karşı açar, eski bir hareketini görünce bir an duraksar; sonra Taht\'ın karanlığı gözlerini örter ve kaçar.', ['Sevgilisi', 'Ölmeliydin... en azından çukurda güvende olacaktın!'], 'Bosslar: Sevgilin, yarım kalan düello (750), Tutulma Şövalyesi (800).'] },
    { ad: 'IX. Dilsiz Boşluk (801–900)', metin: ['İhanetin tam nedeni açılır. Döngü 32: savaşmayı bırakıp çukurda huzurla yaşlanmayı denemişler, Unutuş ikisini de çürütüp başa sarmıştır. Döngü 41: sevgili Kan Kilidi\'ni çözmüştür. Kırk yedinci kez kendisine âşık olan birinin güvenini kırmak onu tüketmiş, tırmanırken duyduğu Taht\'ın fısıltısı da sevgisini saplantılı bir kontrol arzusuna çevirmiştir. Bosslar: Suskun Gözcü (850), Boşluğun Mimarı (900).'] },
    { ad: 'X. Bininci Kılıç (901–1000)', metin: ['Hafıza tamamdır: ilk öpücük de, 46 ölüm de, hançer de. Karşıdaki artık sıradan bir hain değil, sevdiğini kurtarmaya çalışırken canavara dönüşmüş en yakın insandır. Bosslar: çalınan Yemin Kılıcı\'nın ruhu Kusursuz Yankı (950), Taçlı Sevgilin (1000).'] }
  ] },
  { id: 'taht', ad: 'Bölüm 1000: Taht Odası', alt: 'Son düello', parca: [
    { ad: 'İki faz', metin: ['Sevgili, Obsidyen Taht\'ın basamaklarında çalınan Yemin Kılıcı\'yla bekler. Önce Ayna\'nın kaydettiği Savaş DNA\'sını kullanır: alışkanlıkları okur, sığınakta takıldığı sol omzu hedefler. Sonra kendi zıt stilini ve Taht\'ın gücünü açar. Eski kılıç ile kahramanın Yasak Ocak\'ta dövdüğü yeni kılıç çarpışır.'] },
    { ad: '500\'ün aynası', metin: ['Son darbeyle taç parçalanır, gözlerindeki kızıl sis çekilir. Bu kez diz çöken sevgilidir, kılıç ise kahramanın elindedir.', ['Sevgilisi', 'Seni kurtarmak için nefretini göze aldım... sonra Taht beni de yuttu. Bütün anıların geri döndü, değil mi? Öyleyse kararı sen ver, sevgilim.'], 'Müzik susar. Dört yol açılır ve seçim kalıcıdır.'] }
  ] },
  { id: 'finaller', ad: 'Dört final', alt: 'Kırk yedinci döngünün sonu', parca: [
    { ad: 'Affet: Kırk Sekizinci Şafak', metin: ['Kahraman kılıcını indirip elini uzatır. Çember Anahtarı\'nı birlikte kırarlar, duvarlar ilk kez gün ışığına yarılır ve iki yaralı savaşçı birlikte çıkar. Unvan: Merhametli Çelik.'] },
    { ad: 'İnfaz Et: Kısas', metin: ['500\'deki darbeyi bu kez o indirir. Eski kılıcını geri alır ve Taht\'a oturur. Kazanmıştır ve sonsuza dek yalnızdır. Unvan: Yalnız Hükümdar.'] },
    { ad: 'Mühürle: Tersine Döngü', metin: ['Kırık Anahtar\'ı sevgilisinin göğsüne mühürler. Kılıç kolu bu kez gerçekten kırılır; arena onu hafızası silinmeden, tek başına Pas Çukuru\'na fırlatır. Unvan: Soğuk Adalet.'] },
    { ad: 'İkisini de Reddet: Mühür Kıran', metin: ['Kılıcını Obsidyen Taht\'ın kalbine saplar. Bütün mühürler ve 47 döngünün laneti çöker. Tek kelime etmeden sırtını döner ve çöken kapıdan güneşe yürür. Unvan: Mühür Kıran.'] }
  ] },
  { id: 'farklar', ad: 'Oyundaki farklar', alt: 'Özet kanon belgesini anlatır; oyun şu noktalarda ayrılır', parca: [
    { ad: 'Ayrılan yerler', metin: [{
      'İhanet': 'Oyunda hançer yoktur; sevgili tek bir kılıç kesiği indirir. Oyuncu altınını ve gücünü kaybetmez.',
      'Anılar': '14. döngüde sevgili kapıya tek başına koşar ama kapı ona açılmaz. 32\'de her şeyi anlatır, kahraman ona inanmaz. 41\'de kılıcı ilk kez kaldırır, indiremez ve sargıyı o gece takar. Başka döngülerden kısa anı kırıkları da vardır.',
      'İnfaz': 'Kahraman Taht\'a oturmaz; boş Taht\'ın yanından geceye yürür.',
      'Mühürle': 'Sevgili Pas Çukuru\'na atılmaz; Taht\'a zincirlenir.',
      'Ödül zırhları': 'Belgede Şafak Yemini, Kısas Tacı, Çember Gardiyanı ve Özgür Kılıç; oyunda Altın Çatlak, Kızıl İnfaz, Obsidyen Gardiyan ve Kül ve Hiçlik.'
    }] }
  ] }
]);
