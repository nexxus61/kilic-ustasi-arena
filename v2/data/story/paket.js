/* paket.js — Hikâye paketi. Elle yazılmaz: metin yanındaki JSON dosyalarındadır, bu dosyayı tests/v2.paket.mjs üretir. */
export const BOSS_LINES = {
 "meta": {
  "version": "2.0.0",
  "title": "20 Büyük Boss Giriş ve Yenilgi Replikleri",
  "displayRules": {
   "bannerBosses": {
    "stages": [
     50,
     100,
     150,
     200,
     250,
     300,
     350,
     400,
     450,
     550,
     600,
     650,
     700,
     800,
     850,
     900,
     950
    ],
    "pauseCombat": false,
    "position": "top_or_bottom_minimal_banner",
    "durationMs": 2800
   },
   "sceneBosses": {
    "stages": [
     500,
     750,
     1000
    ],
    "controlledBy": "SahneYonetmeni",
    "replayBehavior": "Saf düello; sahne ve final seçimi tekrar tetiklenmez (750 %30 can zaferi korunur)"
   }
  }
 },
 "bosses": [
  {
   "stage": 50,
   "book": 1,
   "era": "I. Pas ve Kül Çukuru",
   "name": "Zincirli Cellat",
   "mode": "banner",
   "entry": "Taze et, tanıdık koku... Çukur seni yine mi kustu?",
   "defeat": "Zincirlerimi kırdın... ama boynundaki görünmez tasmayı hâlâ görmüyorsun."
  },
  {
   "stage": 100,
   "book": 1,
   "era": "I. Pas ve Kül Çukuru",
   "name": "Pas Lordu Demirkıran",
   "mode": "banner",
   "entry": "Bu çeliği tanıyorum. Ocağın ateşi yine aynı ellerle harlanmış.",
   "defeat": "Çukurdan çıktığını sanıyorsun. Oysa sadece daha büyük bir kafese tırmandın."
  },
  {
   "stage": 150,
   "book": 1,
   "era": "II. Sırça Galerisi",
   "name": "Aynasız Suikastçı",
   "mode": "banner",
   "entry": "Gölgen senden önce buraya geldi. Her adımını ezberledim.",
   "defeat": "Yine mi geldi? Sığınaktaki o ses seni kaçıncı kez ölümden geri çekti?"
  },
  {
   "stage": 200,
   "book": 1,
   "era": "II. Sırça Galerisi",
   "name": "Kırık Sırça Hanımı",
   "mode": "banner",
   "entry": "Aynaya bakarken yalnız olduğunu mu sandın? Camın ardında seni izleyen bir çift göz var.",
   "defeat": "Kılıcın keskinleşti... ama her vuruşun başkasının elini besliyor."
  },
  {
   "stage": 250,
   "book": 1,
   "era": "III. Kızıl Ocaklar",
   "name": "Körük Bekçisi",
   "mode": "banner",
   "entry": "Kabzandaki o damga koruma değil, mülkiyet mührüdür. Kimin silahısın sen?",
   "defeat": "Tek kolu kırık biri bu kadar kusursuz çelik dövemez... Hâlâ uyanmadın mı?"
  },
  {
   "stage": 300,
   "book": 1,
   "era": "III. Kızıl Ocaklar",
   "name": "Kor Padişahı",
   "mode": "banner",
   "entry": "Kırk kez küle döndün, kırk kez yeniden doğdun. Bu kez ateşin daha gür yanıyor.",
   "defeat": "Seni kurtarmıyor, bileyliyor. 500. Kapı açıldığında kimin kanıyla yıkanacağını göreceksin."
  },
  {
   "stage": 350,
   "book": 1,
   "era": "IV. Sessiz Zirve",
   "name": "Fırtına Okçusu",
   "mode": "banner",
   "entry": "Yukarıda özgürlük yok. Rüzgâr bile bu surların dışına çıkamıyor.",
   "defeat": "Sargının altında ne sakladığını hiç sordun mu? Sorma... cevabı seni öldürür."
  },
  {
   "stage": 400,
   "book": 1,
   "era": "IV. Sessiz Zirve",
   "name": "Buzul Hakemi",
   "mode": "banner",
   "entry": "Rünlerin üzerindeki yazıyı okumadın. Özgürlük değil, kurban bedeli taşıyorsun.",
   "defeat": "Mühür neredeyse doldu. Sığınaktaki ateş bu gece son kez yanacak."
  },
  {
   "stage": 450,
   "book": 1,
   "era": "V. Büyük Kapı Eşiği",
   "name": "Kızıl General",
   "mode": "banner",
   "entry": "Beni daha önce de yendin. Gözlerindeki o kör güven hiç değişmemiş.",
   "defeat": "Kapıya vardığında arkana bakma. En ölümcül darbe düşmandan gelmez."
  },
  {
   "stage": 500,
   "book": 1,
   "era": "V. Büyük Kapı Eşiği",
   "name": "Mühür Bekçisi",
   "mode": "scene",
   "entry": "Kırk yedinci kez aynı kapı, aynı yalan. Bu kilidi açmana izin vermeyeceğim!",
   "defeat": "Kapıyı açtın... ama çıkışı değil, onun zincirini kırdın. Arkana bak..."
  },
  {
   "stage": 550,
   "book": 2,
   "era": "VI. Kırık Eşik",
   "name": "Küllerin Muhafızı",
   "mode": "banner",
   "entry": "Hafızası silinmeden buraya düşen ilk ölümlü... Çember'in kuralını bozdun.",
   "defeat": "Elindeki kırık çelik artık yalnızca sana ait. Yasak Ocak uyandı."
  },
  {
   "stage": 600,
   "book": 2,
   "era": "VI. Kırık Eşik",
   "name": "Eşik Yargıcı",
   "mode": "banner",
   "entry": "İntikam seni buraya kadar getirdi. Bakalım gerçekle yüzleşince ayakta kalabilecek misin?",
   "defeat": "Önceki döngülerdeki o zırhlar başkalarının değil... senin eski mezarlarındı."
  },
  {
   "stage": 650,
   "book": 2,
   "era": "VII. Unutulmuş Döngüler",
   "name": "Kum Saati Bekçisi",
   "mode": "banner",
   "entry": "Zaman kırk altı kez tersine aktı. Her seferinde kollarında ölen sendin.",
   "defeat": "On dördüncü döngüde senin yerine kendini ateşe attı. Çember seni sildi, onu ise izlemeye mahkûm etti."
  },
  {
   "stage": 700,
   "book": 2,
   "era": "VII. Unutulmuş Döngüler",
   "name": "İkiz Anılar",
   "mode": "banner",
   "entry": "İlk döngüdeki gülüşünüzü hâlâ saklıyorum. Nefretin bu anıyı da yakacak mı?",
   "defeat": "Senden çaldığı kılıçta hâlâ senin adın kazılı. Yukarıda seni bekliyor."
  },
  {
   "stage": 750,
   "book": 2,
   "era": "VIII. Kanlı Ay Çemberi",
   "name": "{ORTAK}",
   "mode": "scene",
   "entry": "Nasıl...? Çukura dönmeliydin! Hafızan... hayır, bunu hatırlamaman gerekiyordu!",
   "defeat": "Ölmeliydin! En azından çukurda güvende olacaktın... Şimdi ikimiz de yanacağız!"
  },
  {
   "stage": 800,
   "book": 2,
   "era": "VIII. Kanlı Ay Çemberi",
   "name": "Tutulma Şövalyesi",
   "mode": "banner",
   "entry": "Hükümdarın gölgesi benden önce geçti. Onun yüreği artık buzdan, gözleri Taht'ın ateşinden.",
   "defeat": "Onu durdurabilecek tek çelik senin elinde. Geç kalırsan geriye sevdiğin kimseden iz kalmayacak."
  },
  {
   "stage": 850,
   "book": 2,
   "era": "IX. Dilsiz Boşluk",
   "name": "Suskun Gözcü",
   "mode": "banner",
   "entry": "Otuz ikinci döngüde kılıçları bırakıp birlikte yaşlanmayı denediniz. Unutuş ikinizi de çürüttü.",
   "defeat": "Başka çıkış yoktu. Ya seni feda edip Taht'a yürüyecekti, ya sonsuza dek ölümünü izleyecekti."
  },
  {
   "stage": 900,
   "book": 2,
   "era": "IX. Dilsiz Boşluk",
   "name": "Boşluğun Mimarı",
   "mode": "banner",
   "entry": "Seni kurtarmak için canavara dönüştü; şimdi ise Taht onun sevgisini saplantıya çevirdi.",
   "defeat": "Kırk yedi döngünün bütün acısı o merdivenlerin ucunda. Artık yargıç sensin."
  },
  {
   "stage": 950,
   "book": 2,
   "era": "X. Bininci Kılıç",
   "name": "Kusursuz Yankı",
   "mode": "banner",
   "entry": "Beni 500 oda boyunca birlikte dövdünüz. Şimdi kendi eski çeliğini aşabilecek misin?",
   "defeat": "Beni geçtin. Artık geçmişin gölgesi değil, kendi yolunun ustasısın."
  },
  {
   "stage": 1000,
   "book": 2,
   "era": "X. Bininci Kılıç",
   "name": "Taçlı {ORTAK}",
   "mode": "scene",
   "entry": "Kırk yedi döngü sonunda nihayet eşitiz. Gel... bana öğrettiğin her şeyi kır ve Taht'ı al!",
   "defeat": "Seni kurtarmak için nefretini göze aldım... sonra Taht beni de yuttu. Bütün anıların geri döndü, değil mi? Öyleyse kararı sen ver, sevgilim."
  }
 ]
};
export const BANTER = {
 "meta": {
  "version": "2.0.0",
  "title": "Kırık Yemin: Kırk Yedinci Döngü — Lobi Diyalog Havuzu",
  "rules": {
   "triggerEvents": [
    "demirci",
    "kostum",
    "yenilgi",
    "ayna"
   ],
   "idleStageCooldown": [
    3,
    5
   ],
   "noRepeatUntilPoolExhausted": true,
   "variables": {
    "{OYUNCU}": "Oyuncunun seçtiği ad veya varsayılan karakter adı (Alaz/Sera)",
    "{ORTAK}": "Seçilmeyen karakterin adı (Sera/Alaz)"
   }
  }
 },
 "phases": {
  "evre_1_sicak": {
   "stageRange": [
    1,
    150
   ],
   "book": 1,
   "tone": "Sıcak flört, güven, samimi atışma",
   "triggers": {
    "demirci": [
     {
      "id": "e1_dem_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Çelik hazır. Ama bu keskinlikle yine dikkatsizce dalarsan, yaralarını sararken hiç nazik olmam."
       },
       {
        "speaker": "oyuncu",
        "text": "Bana bakman için küçük bir çizik almaya değer."
       }
      ]
     },
     {
      "id": "e1_dem_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Elim közden yandı ama değdi. Kabzası eline tam oturdu."
       },
       {
        "speaker": "oyuncu",
        "text": "Senin dövdüğün çeliğe yüzümü kara çıkarmam."
       }
      ]
     },
     {
      "id": "e1_dem_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Tek elle ancak bu kadar hızlı dövebiliyorum... Çıktığımızda bana iyi bir yemek borçlusun."
       },
       {
        "speaker": "oyuncu",
        "text": "Anlaştık. Hesabı 500. Kapı'dan sonra kesersin."
       }
      ]
     }
    ],
    "kostum": [
     {
      "id": "e1_kos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Zırh yakışmış... ama itiraf edeyim, sığınakta zırhsız hâlini daha çok seviyorum."
       },
       {
        "speaker": "oyuncu",
        "text": "Kılıcı bırakıp burada kalayım o zaman."
       },
       {
        "speaker": "ortak",
        "text": "Sakın ha. Önce şu kapıyı aç, sonrasını konuşuruz."
       }
      ]
     },
     {
      "id": "e1_kos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Bu rengi taşıyan çok kişi gördüm ama hiçbirine senin kadar oturmamıştı."
       },
       {
        "speaker": "oyuncu",
        "text": "Beni şımartmaya mı çalışıyorsun?"
       },
       {
        "speaker": "ortak",
        "text": "Sadece gerçeği söylüyorum. Şımarmak istersen o senin bileceğin iş."
       }
      ]
     }
    ],
    "yenilgi": [
     {
      "id": "e1_yen_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Seni ölümden çekip almak alışkanlık oldu. Her kurtarışımda bir öpücük borçlanıyorsun, haberin olsun."
       },
       {
        "speaker": "oyuncu",
        "text": "Şimdiden iflas ettim desene."
       }
      ]
     },
     {
      "id": "e1_yen_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Nefes al. Buradasın, yanımdasın. Bir dahaki sefere acele etme."
       },
       {
        "speaker": "oyuncu",
        "text": "Mührün olmasa çoktan kül olmuştum."
       }
      ]
     },
     {
      "id": "e1_yen_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Sana 'dikkatli ol' dedim, 'kafanı duvara vur' demedim."
       },
       {
        "speaker": "oyuncu",
        "text": "Bir dahakine duvarı kırarım, söz."
       }
      ]
     }
    ],
    "bosta": [
     {
      "id": "e1_bos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Bazen sadece ateşe bakarken uyuyakalıyorsun. O hâlin, kılıç salladığın hâlinden daha tehlikeli."
       }
      ]
     },
     {
      "id": "e1_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Dışarı çıktığımızda ilk ne yapmak istiyorsun?"
       },
       {
        "speaker": "oyuncu",
        "text": "Gökyüzünü görmek. Bir de senin şu sargıdan kurtulduğunu."
       }
      ]
     },
     {
      "id": "e1_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Gözlerini benden ayırıp biraz da haritaya mı baksan?"
       },
       {
        "speaker": "oyuncu",
        "text": "Manzara burada daha güzel."
       }
      ]
     }
    ]
   }
  },
  "evre_2_surcme": {
   "stageRange": [
    151,
    350
   ],
   "book": 1,
   "tone": "Flört sürer, ancak önceki 46 döngüden ince dil sürçmeleri sızar",
   "triggers": {
    "bosta": [
     {
      "id": "e2_bos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Sol omzunu yine açık bırakıyorsun. On ikinci— (duraksar, gülümseyerek toparlar) —yani, aynada izledim. Dikkat et, sevgilim."
       }
      ]
     },
     {
      "id": "e2_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "O son hamleyi eskiden hep sağa atılarak yapardın. Bu sefer sola kırdın... şaşırttın beni."
       },
       {
        "speaker": "oyuncu",
        "text": "Eskiden mi? Hafızam yok sanıyordum."
       },
       {
        "speaker": "ortak",
        "text": "İlk yüz odadaki hâlini diyorum. Çok çabuk büyüdün."
       }
      ]
     },
     {
      "id": "e2_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Çıktığımızda önce denize gidelim. Yağmurda yürümeyi sevdiğini—"
       },
       {
        "speaker": "oyuncu",
        "text": "Bunu sana ne zaman söyledim?"
       },
       {
        "speaker": "ortak",
        "text": "Gözlerinden okuyorum. Senden gizlim yok."
       }
      ]
     },
     {
      "id": "e2_bos_04",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Bazen bana ilk kez bakıyormuşsun gibi gülümsüyorsun... En çok da o canımı yakıyor."
       },
       {
        "speaker": "oyuncu",
        "text": "Ne?"
       },
       {
        "speaker": "ortak",
        "text": "Hiç. Ocak çok sıcak oldu, başım döndü."
       }
      ]
     }
    ],
    "ayna": [
     {
      "id": "e2_ayn_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Aynadaki gölgen seni zorladı mı?"
       },
       {
        "speaker": "oyuncu",
        "text": "Garip bir şey vardı. Bir an... senin gibi durdu."
       },
       {
        "speaker": "ortak",
        "text": "Sırça zihnindeki en güçlü şeyi taklit eder. Demek aklında hep ben varım."
       }
      ]
     },
     {
      "id": "e2_ayn_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Kılıcı tutuşun her seferinde biraz daha kusursuzlaşıyor. Bu sefer... evet, bu sefer gerçekten yetecek."
       }
      ]
     }
    ],
    "demirci": [
     {
      "id": "e2_dem_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Kabzadaki desen biraz değişti, fark ettin mi?"
       },
       {
        "speaker": "oyuncu",
        "text": "Senin simgene benziyor."
       },
       {
        "speaker": "ortak",
        "text": "Yemin mührü o. Nerede olursan ol, kılıcın benim elimdeymiş gibi."
       }
      ]
     }
    ]
   }
  },
  "evre_3_veda": {
   "stageRange": [
    351,
    499
   ],
   "book": 1,
   "tone": "Ağırlaşan şefkat, ince hüzün ve gizli vedalar",
   "triggers": {
    "bosta": [
     {
      "id": "e3_bos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Gitmeden biraz daha dur şurada. Sesini unutmak istemiyorum."
       },
       {
        "speaker": "oyuncu",
        "text": "Altı üstü on oda. Birazdan buradayım."
       }
      ]
     },
     {
      "id": "e3_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Söz ver... benden nefret etsen bile nefes almaya devam edeceksin."
       },
       {
        "speaker": "oyuncu",
        "text": "Senden niye nefret edeyim ki?"
       },
       {
        "speaker": "anlatici",
        "text": "{ORTAK} cevap vermez; yalnızca gözlerini ocağın közüne çevirir."
       }
      ]
     },
     {
      "id": "e3_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Bana o kadar güvenme."
       },
       {
        "speaker": "oyuncu",
        "text": "Sana güvenmezsem kime güveneceğim?"
       },
       {
        "speaker": "ortak",
        "text": "Kendine. Sadece kendi bileğine."
       }
      ]
     }
    ],
    "son_esik_450_499": [
     {
      "id": "e3_son_01",
      "minStage": 450,
      "maxStage": 489,
      "lines": [
       {
        "speaker": "ortak",
        "text": "Az kaldı. Bütün mühürler neredeyse doldu. Sakın düşme."
       }
      ]
     },
     {
      "id": "e3_son_02",
      "minStage": 450,
      "maxStage": 489,
      "lines": [
       {
        "speaker": "ortak",
        "text": "Eğer bir gün her şeyi hatırlarsan... seni kurtarmaya çalıştığımı da hatırla. Olur mu?"
       }
      ]
     },
     {
      "id": "e3_son_03",
      "minStage": 490,
      "maxStage": 499,
      "lines": [
       {
        "speaker": "ortak",
        "text": "Bu son eşik. Kapı açıldığında arkana bakma. Ne olursa olsun beni affetme."
       }
      ]
     }
    ]
   }
  },
  "evre_4_bos_siginak": {
   "stageRange": [
    501,
    1000
   ],
   "book": 2,
   "tone": "Ortak yoktur; oyuncunun soğuk iç sesi ve taş duvarlarda yankılanan eski anılar",
   "subPhases": {
    "ofke_501_600": {
     "stageRange": [
      501,
      600
     ],
     "entries": [
      {
       "id": "e4_501_01",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "Sargının altında kırık yoktu. Hiç olmamıştı."
        }
       ]
      },
      {
       "id": "e4_501_02",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "Bu sefer çeliği kendim döveceğim. Aktarım damgası olmadan."
        }
       ]
      },
      {
       "id": "e4_501_03",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...Her kurtarışımda bir öpücük borçlanıyorsun..."
        },
        {
         "speaker": "oyuncu",
         "text": "Borcumu 1000. odada ödeyeceğim."
        }
       ]
      }
     ]
    },
    "hafiza_601_800": {
     "stageRange": [
      601,
      800
     ],
     "entries": [
      {
       "id": "e4_601_01",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "On ikinci döngüde sol omzumu... gerçekten açık bırakmıştım."
        }
       ]
      },
      {
       "id": "e4_601_02",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...Çıktığımızda önce denize gidelim..."
        },
        {
         "speaker": "oyuncu",
         "text": "O yağmuru hatırlıyorum. Çıkış hiç olmadı."
        }
       ]
      },
      {
       "id": "e4_750_01",
       "minStage": 751,
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "Gözlerindeki o korku... beni görünce gerçekten sarsıldı."
        }
       ]
      }
     ]
    },
    "karar_801_1000": {
     "stageRange": [
      801,
      1000
     ],
     "entries": [
      {
       "id": "e4_801_01",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "Kırk altı kez beni kollarında kaybettin. Ama bu, hançeri göğsümden çıkarmıyor."
        }
       ]
      },
      {
       "id": "e4_801_02",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "Taht seni de yuttu. Yukarı çıkıp ikimizi de bu döngüden koparacağım."
        }
       ]
      },
      {
       "id": "e4_801_03",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...Söz ver, benden nefret etsen bile nefes almaya devam edeceksin..."
        },
        {
         "speaker": "oyuncu",
         "text": "Sözümü tuttum. Şimdi sıra sende."
        }
       ]
      }
     ]
    }
   }
  }
 },
 "characterSpecific_1_499": {
  "player_alaz_partner_sera": [
   {
    "id": "cs_as_01",
    "lines": [
     {
      "speaker": "ortak",
      "text": "O kılıcı biraz daha sert savurursan sığınağın tavanını başımıza yıkacaksın."
     },
     {
      "speaker": "oyuncu",
      "text": "Tavan yıkılırsa ikimiz de çıkarız, fena mı?"
     }
    ]
   },
   {
    "id": "cs_as_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Ağır vuruşların harika ama bazen biraz da zarafet kat, sevgilim."
     }
    ]
   }
  ],
  "player_sera_partner_alaz": [
   {
    "id": "cs_sa_01",
    "lines": [
     {
      "speaker": "ortak",
      "text": "O kadar hızlı hareket ediyorsun ki bazen aynada bile seni yakalayamıyorum."
     },
     {
      "speaker": "oyuncu",
      "text": "Beni yakalamak istiyorsan daha hızlı olman gerekecek."
     }
    ]
   },
   {
    "id": "cs_sa_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "İnce çelik güzel ama kendine dikkat et; o zırh seni benden daha iyi koruyamaz."
     }
    ]
   }
  ]
 },
 "postEndingLobbyLines": {
  "final_affet": [
   {
    "id": "pe_affet_01",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Çatlak hâlâ duruyor ama ocak yine sıcak. Bu sefer kaçacak bir kapı yok, saklayacak bir sargı da."
     },
     {
      "speaker": "oyuncu",
      "text": "Kırk sekizinci döngü hiç başlamayacak. Yeter."
     }
    ]
   },
   {
    "id": "pe_affet_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Eski odalara yeniden girsen bile arkandayım. Bu kez gölgem yalan değil."
     }
    ]
   }
  ],
  "final_infaz": [
   {
    "id": "pe_infaz_01",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Ocak soğuk, gökyüzü karanlık. Ama ilk kez kendi nefesim yalnızca bana ait."
     }
    ]
   },
   {
    "id": "pe_infaz_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Yerdeki yarım mühre artık bakmıyorum. Borç kapandı."
     }
    ]
   }
  ],
  "final_muhurle": [
   {
    "id": "pe_muh_01",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Eski kılıcım yeniden örsün üstünde. Yukarıdaki zincirlerin sesini hâlâ duyabiliyorum."
     }
    ]
   },
   {
    "id": "pe_muh_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Taht bir taç değil, kafesmiş. Şimdi sırayla izleme vakti."
     }
    ]
   }
  ],
  "final_reddet": [
   {
    "id": "pe_red_01",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Ne mühür kaldı ne yemin. Rüzgâr ilk kez duvarlara çarpmadan geçiyor."
     }
    ]
   },
   {
    "id": "pe_red_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "Kendi yolunda yürüyordur. Ben de kendi yolumdayım."
     }
    ]
   }
  ]
 }
};
export const SHARD_TEXTS = {
 "meta": {
  "version": "2.0.0",
  "title": "Kayıp 46 Döngü — Anı Kırıkları",
  "note": "Varsayılan açılma bölümleri aşağıdadır; v2/STORY.md veya core/story.js içinde önceden tanımlı eşikler varsa mevcut şemayla uyumlu biçimde eşleştirilir."
 },
 "shards": [
  {
   "id": "ani_01_ilk_dongu",
   "loopNumber": 1,
   "defaultUnlockStage": 550,
   "title": "Döngü 1 — Yağmur ve İsimsiz Kılıç",
   "excerpt": "Çember'e ilk düştüğümüz gece sığınakta ne örs vardı ne de sargı. Sırt sırta verip çukurdan çıkmaya yemin ettik. 500. Kapı'nın önünde ikimiz de gülüyorduk; kapının yalnızca tek bir can istediğini henüz bilmiyorduk."
  },
  {
   "id": "ani_02_ilk_silinis",
   "loopNumber": 5,
   "defaultUnlockStage": 600,
   "title": "Döngü 5 — Unutuşun Kokusu",
   "excerpt": "Beşinci kez gözlerimi açtığımda bana yine yabancı gibi baktın. 'Adın ne?' diye sordun. {ORTAK} o gece ocağın başında ilk kez sabaha kadar ağladı; çünkü Çember beni her seferinde silerken, ona her saniyeyi hatırlama cezası vermişti."
  },
  {
   "id": "ani_03_sol_omuz",
   "loopNumber": 12,
   "defaultUnlockStage": 650,
   "title": "Döngü 12 — Açık Kalan Sol Omuz",
   "excerpt": "Kızıl Ocaklar'da sol omzumu bir anlık dalgınlıkla açık bıraktım. Darbeyi ben yedim; {ORTAK} beni sığınağa taşıdığında nabzım çoktan durmuştu. Bir sonraki uyanışımda ilk uyarısı 'Sol omzunu kapat' oldu — nereden bildiğini hiç sormadım."
  },
  {
   "id": "ani_04_atesin_bedeli",
   "loopNumber": 14,
   "defaultUnlockStage": 700,
   "title": "Döngü 14 — Kendi Yerime Atılan Gövde",
   "excerpt": "Kor Padişahı'nın alevini durdurmak için önüme atıldı. Yanarak düşen oydu, ama Çember'in kuralı bozulmadı: ertesi sabah ben hiçbir şey hatırlamadan yeniden uyandım; onun sağ kolunda ise bir daha silinmeyen kül izi kaldı."
  },
  {
   "id": "ani_05_sargili_yalan",
   "loopNumber": 21,
   "defaultUnlockStage": 750,
   "title": "Döngü 21 — Sargının Başlangıcı",
   "excerpt": "Birlikte savaşmayı bıraktığı ilk döngü. 'Kolum kırık, arkanda kalacağım' dedi. Aslında kılıcı bırakmasının tek nedeni, her seferinde gözlerinin önünde ölmemi izlerken kendi elinin titremeye başlamasıydı."
  },
  {
   "id": "ani_06_ayna_deneyi",
   "loopNumber": 27,
   "defaultUnlockStage": 800,
   "title": "Döngü 27 — Sırça'daki Gölge",
   "excerpt": "Çember'i içeriden bozmak için kendi dövüş izini Sırça Galerisi'ne kazıdı. Aynadaki gölgenin bana bazen onun gibi bakmasının sebebi buydu — beni 500. Kapı'nın ötesine taşıyacak tek kusursuz bileği yetiştirmeye çalışıyordu."
  },
  {
   "id": "ani_07_birlikte_yaslanmak",
   "loopNumber": 32,
   "defaultUnlockStage": 850,
   "title": "Döngü 32 — Bırakılan Kılıçlar",
   "excerpt": "Otuz ikinci döngüde ne kapıyı zorladık ne de boss aradık. Sığınakta kaldık; sadece ateşin başında konuştuk, gülümsedik. Üçüncü mevsimde Çember'in sisi ocağa kadar indi. Beni yine yuttu; ona yine yalnızca soğuk taş kaldı."
  },
  {
   "id": "ani_08_aktarim_damgasi",
   "loopNumber": 38,
   "defaultUnlockStage": 880,
   "title": "Döngü 38 — Yasak Mühür",
   "excerpt": "Çıkış olmadığını anladığı gece kabzamın altına gizli aktarım damgasını kazıdı. 'İkimiz birlikte çıkamıyorsak,' diye fısıldadı boş ocağa, 'Taht'a tek başıma yürüyüp bu Çember'i yukarıdan yıkacağım. Benden nefret etse bile...'"
  },
  {
   "id": "ani_09_son_prova",
   "loopNumber": 41,
   "defaultUnlockStage": 920,
   "title": "Döngü 41 — Yarım Kalan İhanet",
   "excerpt": "Kırk birinci döngüde 500. Kapı'da kılıcını bana ilk kez kaldırdı... ama indiremedi. Gözlerime bakıp hançeri yere düşürdü. O tereddüt ikimizi de yeniden çukura gömdü. Bir daha asla tereddüt etmemeye o gece yemin etti."
  },
  {
   "id": "ani_10_kirk_yedinci",
   "loopNumber": 46,
   "defaultUnlockStage": 960,
   "title": "Döngü 46 — Son Mektup",
   "excerpt": "Kırk yedinci uyanışımdan bir saat önce taşın kenarına kazınmış, sonra yarı silinmiş satırlar: 'Bu son olacak. Seni aşağıda bırakıp yukarı çıkacağım. Eğer Taht beni de değiştirirse... ne olur hatırlama. Hatırlarsan beni durdur.'"
  }
 ]
};
export const SCENARIOS = {
 "meta": {
  "version": "2.0.0",
  "title": "Sahne Yönetmeni Zaman Çizelgesi ve Final Senaryoları",
  "engineRules": {
   "layeredOverCombat": true,
   "hybridAdvance": "Otomatik zamanlayıcı ile akar; ekrana dokununca bir sonraki adıma geçer",
   "skipButton": {
    "firstPlay": false,
    "replayFromArchive": true,
    "adminPreview": true
   },
   "audio": {
    "musicDir": "v2/assets/audio/",
    "stage500Track": "stage500_betrayal",
    "stage1000Track": "stage1000_throne",
    "supportedExtensions": [
     ".ogg",
     ".mp3",
     ".webm"
    ],
    "nonBlockingFallback": true,
    "sfxEngine": "WebAudio procedural synth (no external SFX files)"
   }
  }
 },
 "scenes": {
  "scene_500_betrayal": {
   "id": "scene_500_betrayal",
   "title": "500. Kapı — Kırık Yemin",
   "trigger": "stage_500_first_clear",
   "musicHook": "stage500_betrayal",
   "unlocksReplayId": "scene_500_betrayal",
   "beats": [
    {
     "t": 0,
     "duration": 3.5,
     "visual": "boss_kneel_ash_door_eclipse_glow",
     "sfx": "stone_grind_low",
     "speaker": "Mühür Bekçisi",
     "text": "Kapıyı açtın... ama çıkışı değil, onun zincirini kırdın. Arkana bak..."
    },
    {
     "t": 3.5,
     "duration": 3.5,
     "visual": "camera_pullback_partner_enters_bandaged",
     "sfx": "music_500_drone_start",
     "speaker": "oyuncu",
     "text": "Burada ne işin var? Kapı açıldı... başardık!"
    },
    {
     "t": 7,
     "duration": 3.5,
     "visual": "partner_unwraps_bandage_transfer_mark_glows",
     "sfx": "cloth_rustle_metal_chime",
     "speaker": "ortak",
     "text": "Hayır, sevgilim. Ben başardım."
    },
    {
     "t": 10.5,
     "duration": 3.5,
     "visual": "hilt_emblem_drains_energy_link_sword_trembles",
     "sfx": "heartbeat_tension",
     "speaker": "oyuncu",
     "text": "O sargı... kırık değil miydi? Neler oluyor?"
    },
    {
     "t": 14,
     "duration": 4.5,
     "visual": "three_flash_frames_past_deaths_02s",
     "sfx": "reverse_echo_flash",
     "speaker": "ortak",
     "text": "Kırk altı kez seni kollarımda kaybettim. Kırk altı kez Çember seni sildi, bana ise izletti. İkimizin birlikte çıkacağı bir kapı yok."
    },
    {
     "t": 18.5,
     "duration": 1,
     "visual": "partner_signature_slash_blackout_015s_single_cut_line",
     "sfx": "sharp_steel_slash_then_08s_dead_silence",
     "speaker": null,
     "text": ""
    },
    {
     "t": 19.5,
     "duration": 5,
     "visual": "player_kneels_chest_crack_partner_takes_sword",
     "sfx": "music_500_tragic_climax",
     "speaker": "ortak",
     "text": "Yukarıda sadece tek bir Taht var. Çember'i kırmak için oraya ben çıkacağım. Sen aşağıda... unutarak güvende kal."
    },
    {
     "t": 24.5,
     "duration": 2.5,
     "visual": "center_eclipse_seal_splits_in_two_shards_fly",
     "sfx": "glass_steel_shatter",
     "speaker": "oyuncu",
     "text": "Bana söz vermiştin..."
    },
    {
     "t": 27,
     "duration": 3.5,
     "visual": "partner_pauses_at_threshold_floor_cracks_player_falls",
     "sfx": "deep_wind_music_fade",
     "speaker": "ortak",
     "text": "Benden nefret etsen bile nefes almaya devam et. Tek dileğim bu."
    },
    {
     "t": 30.5,
     "duration": 3,
     "visual": "pitch_black_title_card",
     "sfx": "silence",
     "speaker": "baslik",
     "title": "İKİNCİ KİTAP: KIRIK YEMİN",
     "text": "Kırk yedinci döngüde ilk kez... hafızan silinmedi."
    }
   ]
  },
  "scene_501_sanctuary_shift": {
   "id": "scene_501_sanctuary_shift",
   "title": "501. Gün — Sönen Ocak",
   "trigger": "lobby_first_entry_after_500",
   "musicHook": null,
   "unlocksReplayId": "scene_501_sanctuary_shift",
   "beats": [
    {
     "t": 0,
     "duration": 1.5,
     "visual": "lobby_warm_empty_stone_hearth_flickers",
     "sfx": "hearth_crackle_chokes_wind_rises",
     "speaker": null,
     "text": ""
    },
    {
     "t": 1.5,
     "duration": 2,
     "visual": "light_cools_to_obsidian_grey_bandage_drifts",
     "sfx": "cold_wind_stone_echo",
     "speaker": null,
     "text": ""
    },
    {
     "t": 3.5,
     "duration": 2.5,
     "visual": "anvil_darkens_broken_obsidian_blade_yasak_ocak_label",
     "sfx": "heavy_anvil_clang",
     "speaker": "oyuncu",
     "text": "Unutmadım. Çeliği bu sefer kendim döveceğim."
    }
   ]
  },
  "scene_750_intro": {
   "id": "scene_750_intro",
   "title": "750. Oda — Kanlı Ay Yüzleşmesi (Giriş)",
   "trigger": "stage_750_first_entry",
   "musicHook": null,
   "unlocksReplayId": "scene_750_confrontation",
   "beats": [
    {
     "t": 0,
     "duration": 1.5,
     "visual": "partner_back_turned_holding_stolen_sword_blood_moon",
     "sfx": "cold_wind_low_hum",
     "speaker": null,
     "text": ""
    },
    {
     "t": 1.5,
     "duration": 3,
     "visual": "partner_turns_stance_falters_draws_blade",
     "sfx": "blade_draw_sharp",
     "speaker": "ortak",
     "text": "Nasıl...? Çukura dönmeliydin! Hafızan... hayır, bunu hatırlamaman gerekiyordu!"
    }
   ]
  },
  "scene_750_escape": {
   "id": "scene_750_escape",
   "title": "750. Oda — Yarım Kalan Düello",
   "trigger": "stage_750_first_30pct_threshold",
   "musicHook": null,
   "unlocksReplayId": "scene_750_confrontation",
   "beats": [
    {
     "t": 0,
     "duration": 3.5,
     "visual": "blades_lock_sparks_broken_seal_resonates_with_stolen_sword",
     "sfx": "metal_clash_ring",
     "speaker": "oyuncu",
     "text": "Eski kılıcım hâlâ elimi tanıyor. Ne kadar uzağa kaçarsan kaç, bu borç kapanmadı."
    },
    {
     "t": 3.5,
     "duration": 3.5,
     "visual": "partner_mask_cracks_panic_leaps_back",
     "sfx": "muffled_heartbeat",
     "speaker": "ortak",
     "text": "Ölmeliydin! En azından çukurda güvende olacaktın... Şimdi ikimiz de yanacağız!"
    },
    {
     "t": 7,
     "duration": 2.5,
     "visual": "flash_loop1_warm_smile_05s_player_hesitates",
     "sfx": "thin_crystal_chime",
     "speaker": "oyuncu",
     "text": "Bu... o günü hatırlıyorum."
    },
    {
     "t": 9.5,
     "duration": 3,
     "visual": "partner_retreats_up_stairs_drops_memory_shard",
     "sfx": "heavy_stone_door_shut",
     "speaker": "ortak",
     "text": "Yukarı gelme! Taht'a dokunduktan sonra benden geriye seni tanıyacak kimse kalmayacak..."
    }
   ]
  },
  "scene_1000_intro": {
   "id": "scene_1000_intro",
   "title": "1000. Oda — Taht Odası",
   "trigger": "stage_1000_first_entry",
   "musicHook": "stage1000_throne",
   "unlocksReplayId": "scene_1000_throne",
   "beats": [
    {
     "t": 0,
     "duration": 5,
     "visual": "crowned_partner_rises_from_obsidian_throne_plants_stolen_sword_draws_true_blade",
     "sfx": "throne_resonance_blade_draw",
     "speaker": "Taçlı {ORTAK}",
     "text": "Kırk yedi döngü sonunda nihayet eşitiz. Gel... bana öğrettiğin her şeyi kır ve Taht'ı al!"
    }
   ]
  },
  "scene_1000_phase2": {
   "id": "scene_1000_phase2",
   "title": "1000. Oda — Taht'ın Gölgesi",
   "trigger": "stage_1000_phase2_50pct",
   "musicHook": "stage1000_throne_phase2",
   "beats": [
    {
     "t": 0,
     "duration": 3,
     "visual": "shockwave_pushback_cracked_dark_eclipse_bg",
     "sfx": "eclipse_pulse_boom",
     "speaker": "Taçlı {ORTAK}",
     "text": "Yalnızca sevgimle seni kurtaramadım. Öyleyse Taht'ın gölgesiyle durdururum!"
    }
   ]
  },
  "scene_1000_choice": {
   "id": "scene_1000_choice",
   "title": "1000. Oda — Son Karar",
   "trigger": "stage_1000_first_defeat",
   "musicHook": "stage1000_throne_quiet",
   "unlocksReplayId": "scene_1000_throne",
   "warningText": "Bu karar Kırk Yedinci Döngü'yü sonsuza dek mühürler. Geri alınamaz.",
   "beats": [
    {
     "t": 0,
     "duration": 4.5,
     "visual": "crown_shatters_partner_kneels_cold_fire_fades",
     "sfx": "crown_crack_soft_piano_motif",
     "speaker": "ortak",
     "text": "Seni kurtarmak için nefretini göze aldım... sonra Taht beni de yuttu."
    },
    {
     "t": 4.5,
     "duration": 4.5,
     "visual": "player_blade_at_neck_two_emblems_orbit_apart",
     "sfx": "slow_pulse_tone",
     "speaker": "ortak",
     "text": "Bütün anıların geri döndü, değil mi? Kırk altı kez seni kaybettiğim o odaları hatırladın... Öyleyse kararı sen ver, sevgilim."
    }
   ],
   "endings": {
    "affet": {
     "id": "affet",
     "label": "AFFET",
     "subtitle": "Kırık Yemin Onarılır",
     "cardPrompt": "Kılıcı indir. Taht'ı değil, onu seç.",
     "lobbyState": "final_affet",
     "oathState": "onarilmis_yemin",
     "shelfReward": {
      "name": "Altın Çatlak Zırhı",
      "lore": "Affetmek unutmak değildir; kırığı altınla mühürlemektir."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_drops_blade_extends_hand_kintsugi_seal_rejoins_daylight",
       "sfx": "golden_kintsugi_chime",
       "speaker": "ortak",
       "text": "Bunu hak etmiyordum..."
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "throne_crumbles_to_dust_sunlight_through_gate",
       "sfx": "warm_wind_resolve",
       "speaker": "oyuncu",
       "text": "Hak etmedin. Ama kırk sekizinci bir döngü daha olmayacak. Kalk, gidiyoruz."
      }
     ]
    },
    "infaz": {
     "id": "infaz",
     "label": "İNFAZ ET",
     "subtitle": "Hesap Kapanır",
     "cardPrompt": "İhanetin bedeli tektir. Kırk yedinci döngüyü kanla kapat.",
     "lobbyState": "final_infaz",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Kızıl İnfaz Pelerini",
      "lore": "Yemin bozulduğunda geriye yalnızca keskin çelik kalır."
     },
     "beats": [
      {
       "t": 0,
       "duration": 3.5,
       "visual": "blackout_015s_single_crimson_slash_partner_smiles_to_ash",
       "sfx": "sharp_steel_slash_then_08s_dead_silence",
       "speaker": "ortak",
       "text": "En azından... benim elimde değil, senin elinde bitti."
      },
      {
       "t": 3.5,
       "duration": 4.5,
       "visual": "split_seal_on_floor_player_walks_past_empty_throne_into_night",
       "sfx": "cold_night_wind",
       "speaker": "oyuncu",
       "text": "Borç ödendi. Artık ikimiz de özgürüz."
      }
     ]
    },
    "muhurle": {
     "id": "muhurle",
     "label": "SÜRÜNDÜR / MÜHÜRLE",
     "subtitle": "Taht'ın Yeni Mahkûmu",
     "cardPrompt": "Ölmek kolaydır. Seni yarattığın bu tahta sonsuza dek zincirliyorum.",
     "lobbyState": "final_muhurle",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Obsidyen Gardiyan Zırhı",
      "lore": "Merhametsiz adalet, tahtı zindana çevirir."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_drives_broken_seal_into_throne_shadow_chains_bind_partner",
       "sfx": "heavy_chain_lock_resonance",
       "speaker": "ortak",
       "text": "Beni burada tek başıma mı bırakıyorsun...?"
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "player_reclaims_original_sword_descends_stairs",
       "sfx": "echoing_footsteps",
       "speaker": "oyuncu",
       "text": "Bana öğrettiğin gibi: aşağıda güvende kalmak yerine, yukarıda yalnız başına izle."
      }
     ]
    },
    "reddet": {
     "id": "reddet",
     "label": "REDDET / MÜHÜR KIRAN",
     "subtitle": "İkisini de Yak",
     "cardPrompt": "Ne Taht, ne yemin, ne sen. Bu Çember'i kökünden parçala.",
     "lobbyState": "final_reddet",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Kül ve Hiçlik Örtüsü",
      "lore": "Mührü kıran, ne hükümdar olur ne de tutsak."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_stabs_heart_of_throne_both_emblems_turn_to_ash",
       "sfx": "throne_shatter_deep_collapse",
       "speaker": "oyuncu",
       "text": "Kırk yedi döngü boyunca bizi esir alan bu oyun bugün bitti. Senin yolun senin, benim yolum benim."
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "two_unchained_silhouettes_walk_opposite_ways_through_ruined_gate",
       "sfx": "open_sky_wind",
       "speaker": "ortak",
       "text": "İlk kez... gerçekten özgürsün."
      }
     ]
    }
   }
  }
 }
};
export const UI = {
 "meta": {
  "version": "2.0.0",
  "title": "Açılış, Karakter Seçimi, 12 Sistem İpuçları, Lobi Durumları, Yemin Adları ve Pencere Metinleri"
 },
 "openingAndCharacterSelect": {
  "prologueLines": [
   "Zifiri karanlıkta tek bir çelik parlar.",
   "Kırk altı kez düştün. Kırk altı kez unuttun.",
   "Bu gece, Kırk Yedinci Döngü başlıyor."
  ],
  "promptTitle": "Kılıcı Kim Kuşanacak?",
  "promptSubtitle": "Seçmediğin kişi sığınakta yanında kalacak. Bu seçim döngü boyunca kilitlidir.",
  "characters": {
   "alaz": {
    "defaultName": "Alaz",
    "title": "Kor Kesimi",
    "emblemName": "Kor Kırığı",
    "palette": {
     "primary": "#E5A93C",
     "accent": "#B22234"
    },
    "styleSummary": "2 vuruşlu ağır kombo • Geniş yay • Geri iten DÖN • Pasif: Kızgın Uç (uç menzil ve hazırlık vuruşu zırh kırar)",
    "flavorQuote": "Ağır inerim. Çelik bir kez konuştuysa ikincisine gerek kalmaz."
   },
   "sera": {
    "defaultName": "Sera",
    "title": "Gümüş Akış",
    "emblemName": "Gümüş Girdap",
    "palette": {
     "primary": "#D9E4EC",
     "accent": "#5CC8E5"
    },
    "styleSummary": "3 vuruşlu akıcı kombo • Uzun uç erişimi • Çift kesik DÖN • Pasif: Akış (3 yükte Gümüş Kanama)",
    "flavorQuote": "Bana yetişemeyen kılıç, beni kesemez."
   }
  },
  "nameInput": {
   "label": "Özel Ad (İsteğe Bağlı — Tek Seferlik Kilitlenir)",
   "placeholder": "Boş bırakırsan varsayılan ad kullanılır",
   "lockWarning": "Onayladığında karakterin ve adın bu döngü boyunca değiştirilemez.",
   "collisionError": "Seçtiğin ad, sığınaktaki ortağının adıyla ({ORTAK}) aynı olamaz.",
   "confirmButton": "Yemini Mühürle ve Başla"
  }
 },
 "defeatWakeup_501Plus": [
  "Göğsündeki Kırık Yemin Mührü alevlenip seni soğuk taşa geri çekti. Bu hesap kapanmadan ölmene izin yok.",
  "Kül öksürerek boş sığınakta uyandın. Seni tutan bir el yok; yalnızca yarım kalmış yeminin laneti.",
  "Çember seni yine geri tükürdü. Sığınak sessiz, ocak soğuk. Ayağa kalk.",
  "Kırık mühür göğsünde sızlıyor. Yukarıdaki borç ödenmeden bu taşlardan kurtuluş yok."
 ],
 "lobbyStates": {
  "sicak": {
   "label": "Sığınak — Sıcak Ocak",
   "partnerSilhouette": true,
   "partnerBandagedArm": true,
   "emblem": "tam-tutulma",
   "atmosphere": "Turuncu ocak ışığı, sakin kor kıvılcımları; ocağın yanında ortağının stilize silueti/portresi."
  },
  "bos": {
   "label": "Boş Sığınak — Yasak Ocak",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "Soğuk obsidyen grisi, sönük köz, taş zeminde terk edilmiş beyaz sargı şeridi; örste kırık obsidyen kılıç."
  },
  "final_affet": {
   "label": "Onarılan Sığınak — Altın Çatlak",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "onarilmis-yemin",
   "atmosphere": "Ocak yeniden sıcak, çatlaklardan gerçek gün ışığı sızar; altın çatlaklı mühür parlar, ortağının sesi kapının ardından gelir."
  },
  "final_infaz": {
   "label": "Sessiz Sığınak — Kapanan Hesap",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "Soğuk ve sönük ocak, açık ama karanlık gece gökyüzü; yerde ikiye bölünmüş eski mühür, oyuncu tek başına."
  },
  "final_muhurle": {
   "label": "Gardiyan Sığınağı — Zincirli Taht",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "Ağır gölgeli taş salon; 500'de çalınan eski kılıç örsün başına dönmüş, arka planda zincirli Taht yansıması."
  },
  "final_reddet": {
   "label": "Mühürsüz Eşik — Açık Rüzgâr",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": null,
   "atmosphere": "Çember ve mühür izlerinden tamamen arınmış, rüzgârlı sade karanlık; ne Taht ne eski simge kalmış."
  }
 },
 "oathUltiOverlays": {
  "note": "Claude koddaki mevcut 3 seçmeli ultinin gerçek ID'lerini okuyarak aşağıdaki 3 şablonu (slot 1/2/3) mekanik temalarına göre birebir bağlar. Mekanik/yatırım değişmez; gölge yalnızca görseldir.",
  "slots": [
   {
    "slotIndex": 0,
    "ikiliYemin": {
     "name": "İkili Yemin: Tutulma Kesimi",
     "flavor": "Mühür parlar; ortağının gölgesi darbeni tamamlar."
    },
    "kirikYemin": {
     "name": "Kırık Yemin: Yalnız Kesim",
     "flavor": "Yanında kimse belirmez. Yalnızca kendi çeliğinin öfkesi iner."
    },
    "onarilmisYemin": {
     "name": "Onarılmış Yemin: Altın Kesim",
     "flavor": "Altın çatlaklı mühür parlar; gölgesi bu kez yalansız döner."
    }
   },
   {
    "slotIndex": 1,
    "ikiliYemin": {
     "name": "İkili Yemin: Çifte Girdap",
     "flavor": "İki simge aynı eksende döner; kor ve gümüş odayı süpürür."
    },
    "kirikYemin": {
     "name": "Kırık Yemin: Kül Girdabı",
     "flavor": "Yarım kalan mühür çatlayarak döner; ardında yalnızca kül bırakır."
    },
    "onarilmisYemin": {
     "name": "Onarılmış Yemin: Altın Girdap",
     "flavor": "Kırık izlerinden altın ışık taşar; iki stil yeniden buluşur."
    }
   },
   {
    "slotIndex": 2,
    "ikiliYemin": {
     "name": "İkili Yemin: Tam Tutulma",
     "flavor": "Zaman bir salise durur; iki yemin tek darbede birleşir."
    },
    "kirikYemin": {
     "name": "Kırık Yemin: Bozuk Tutulma",
     "flavor": "Çatlak mühür karanlığı yarar; hiçbir gölge sana eşlik etmez."
    },
    "onarilmisYemin": {
     "name": "Onarılmış Yemin: Yeni Tutulma",
     "flavor": "Eski yaranın üstünde yeni bir yemin parlar."
    }
   }
  ]
 },
 "twelveSystemsDualWhispers": {
  "note": "12 sistemin 300 öncesi (yüzeysel), 300–500 (çatlak/kuşku) ve 501+ (çıplak gerçek) tek satırlık fısıltıları.",
  "systems": {
   "demirci": {
    "before300": "Tek elle dövülen çelik bile seni yarı yolda bırakmaz.",
    "stage300_500": "Kabzadaki damga her vuruşta biraz daha ısınıyor... sanki başka bir ele bağlı.",
    "after501": "Yasak Ocak: Aktarım damgası söküldü. Bu ateş artık yalnızca sana itaat ediyor."
   },
   "kostum": {
    "before300": "Sığınakta senin için saklanmış eski zırhlar. Üstüne şaşırtıcı biçimde tam oturuyor.",
    "stage300_500": "Zırhın iç astarındaki ter ve kesik izleri... neden tam senin ölçünde?",
    "after501": "Kostüm Uyanışı: Önceki 46 döngünün mezarlarından kalan zırhlar artık gerçek gücünü açıyor."
   },
   "run": {
    "before300": "Çukurun taşlarına kazınmış kadim işaretler çeliğine hız ve güç katar.",
    "stage300_500": "Rünlerin alt satırı özgürlükten değil, bir 'kurban bedelinden' söz ediyor.",
    "after501": "Rün Aşımı: Çember'in kurban yazısı tersine çevrildi; mühür artık sahibini besliyor."
   },
   "tilsim": {
    "before300": "Sığınaktan çıkarken avucuna sıkıştırılan küçük uğur taşları.",
    "stage300_500": "Taşın arka yüzünde silik çentikler var... saydığında kırk altıyı buluyor.",
    "after501": "Uğur değil, kilit taşıymış. Artık hangi kapıyı açtığını biliyorsun."
   },
   "ulti": {
    "before300": "İkinizin mührü birleştiğinde gölgesi en zor anda yanında belirir.",
    "stage300_500": "Mühür her dolduğunda gölgesi biraz daha gerçek, biraz daha mesafeli duruyor.",
    "after501": "Kırık Yemin: Gölge silindi. Güç eksilmedi — ama artık tamamen yalnızsın."
   },
   "ayna": {
    "before300": "Sırça, kendi dövüşünü tanıyıp aşman için kusursuz bir sınavdır.",
    "stage300_500": "Aynadaki gölge senin alışkanlıklarını senden önce ezberlemiş gibi duruyor.",
    "after501": "Savaş DNA'n yukarıdaki Taht'a kadar taşındı. Sırça artık seni değil, onun bildiği seni taklit ediyor."
   },
   "gunluk_gorev": {
    "before300": "Her gün tamamlanan görevler kapıya giden yolu biraz daha kısaltır.",
    "stage300_500": "Aynı odalar, aynı görevler... sanki biri seni belirli bir ritme alıştırıyor.",
    "after501": "Çember'in alışkanlığını kırdın; artık görevleri onun için değil, kendi bileğin için yapıyorsun."
   },
   "ustalik": {
    "before300": "Her kombo bitirici ve kusursuz kaçınma bileğine yeni bir alışkanlık kazandırır.",
    "stage300_500": "Bileğin ilk kez yaptığın bir hamleyi sanki yıllardır biliyormuş gibi hatırlıyor.",
    "after501": "Kırk altı döngünün kas hafızası uyandı; unutuş bile bunu silemedi."
   },
   "altin_ekonomi": {
    "before300": "Düşenlerin bıraktığı altınlar ocağın ateşini canlı tutar.",
    "stage300_500": "Sikkelerin üstündeki taç figürü, 500. Kapı'nın ötesindeki bir silueti andırıyor.",
    "after501": "Yasak Ocak daha fazlasını istiyor; yukarıdaki her basamak ağır bedel ödetir."
   },
   "kirik_kaynak": {
    "before300": "Mühür taşlarından kopan Kırıklar çeliğe gizli bir parıltı verir.",
    "stage300_500": "Her Kırık aslında kırılmış bir eski yemin parçasından kopmuş gibi soğuk.",
    "after501": "Çatlak Özü uyandı. Kırık artık yalnızca süs değil, 2. Kitap'ın yakıtı."
   },
   "perde_yol": {
    "before300": "500. Kapı'nın ardında gökyüzü ve özgürlük seni bekliyor.",
    "stage300_500": "Yukarı çıktıkça rüzgâr kesiliyor; bu duvarlar dışarıya değil, daha derine açılıyor.",
    "after501": "Usta Yolu: 500 bir çıkış değil, eşikti. Gerçek hesap 1000. odada."
   },
   "siginak_yenilgi": {
    "before300": "Düşsen bile seni her seferinde ocağın sıcaklığına geri çeken bir el var.",
    "stage300_500": "Bazen gözünü açtığında sığınak bir anlığına çok eski ve soğuk görünüyor.",
    "after501": "Seni geri çeken artık sevgi değil; tamamlanmamış yeminin laneti."
   }
  }
 },
 "lostLoopsWindow": {
  "title": "Kayıp Döngüler",
  "subtitle": "Kırk yedi döngüden geriye kalan kırıklar ve yankılar",
  "tabs": {
   "memories": {
    "label": "Anı Kırıkları",
    "emptyText": "Henüz uyanmış bir anı kırığı yok. 500. Kapı'nın ötesinde geçmiş konuşmaya başlar.",
    "lockedLabel": "Kilitli Anı — Bölüm {STAGE} Eşiği"
   },
   "replays": {
    "label": "Sahne Tekrarı",
    "emptyText": "Henüz açılmış bir sahne yok.",
    "watchButton": "Yeniden İzle",
    "skipHint": "Tekrar izlemede 'Atla' tuşu etkindir."
   }
  }
 },
 "sonMuhurShelf": {
  "title": "Kırk Yedinci Döngü — Son Mühür",
  "hiddenBeforeEnding": true,
  "unlockedBadge": "Mühürlendi",
  "lockedBadge": "Seçilmeyen Yol",
  "lockedDescription": "Kırk yedinci döngünün kararı verildi. Bu yol artık sonsuza dek kapalı."
 },
 "resetCycleModal": {
  "settingsButton": "Yeni Döngü Başlat (Kaydı Sıfırla)",
  "step1Title": "Yeni Döngü Başlatılsın mı?",
  "step1Body": "Tüm bölüm ilerlemen, karakter seçimin, adın, yükseltmelerin ve final mührün kalıcı olarak silinecek.",
  "step1Confirm": "Devam Et",
  "step2Title": "Son Onay — Geri Alınamaz",
  "step2Body": "Bu işlem mevcut kaydı tamamen temizler ve oyunu 1. bölümden, karakter seçiminden yeniden başlatır. Emin misin?",
  "step2Confirm": "Evet, Kaydı Sil ve Yeni Döngü Başlat",
  "cancel": "Vazgeç"
 }
};
