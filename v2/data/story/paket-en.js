/* paket-en.js — Hikâye paketi. Elle yazılmaz: metin en/ altındaki JSON dosyalarındadır, bu dosyayı tests/v2.paket.mjs üretir. */
export const BOSS_LINES = {
 "meta": {
  "version": "2.0.0",
  "title": "Entry and Defeat Lines of the 20 Great Bosses",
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
    "replayBehavior": "Pure duel; the scene and the ending choice are not triggered again (the 30% health victory at 750 is preserved)"
   }
  }
 },
 "bosses": [
  {
   "stage": 50,
   "book": 1,
   "era": "I. The Pit of Rust and Ash",
   "name": "The Chained Headsman",
   "mode": "banner",
   "entry": "Fresh meat, familiar scent... Has the Pit spat you out again?",
   "defeat": "You broke my chains... yet you still cannot see the leash around your own neck."
  },
  {
   "stage": 100,
   "book": 1,
   "era": "I. The Pit of Rust and Ash",
   "name": "Rustlord Ironbreaker",
   "mode": "banner",
   "entry": "I know this steel. The same hands have stoked the forge's fire once more.",
   "defeat": "You think you have climbed out of the Pit. You have only climbed into a larger cage."
  },
  {
   "stage": 150,
   "book": 1,
   "era": "II. The Glass Gallery",
   "name": "The Mirrorless Assassin",
   "mode": "banner",
   "entry": "Your shadow came here before you did. I know every step you take by heart.",
   "defeat": "Back again? How many times has that voice in the Sanctuary pulled you out of death?"
  },
  {
   "stage": 200,
   "book": 1,
   "era": "II. The Glass Gallery",
   "name": "Lady of Broken Glass",
   "mode": "banner",
   "entry": "Did you think you were alone when you looked into the mirror? Behind the glass, a pair of eyes is watching you.",
   "defeat": "Your blade has grown keen... but every blow you strike feeds another's hand."
  },
  {
   "stage": 250,
   "book": 1,
   "era": "III. The Crimson Hearths",
   "name": "The Bellows Warden",
   "mode": "banner",
   "entry": "That stamp upon your hilt is no ward. It is a mark of ownership. Whose weapon are you?",
   "defeat": "No one with a broken arm could forge steel this flawless... Are you still asleep?"
  },
  {
   "stage": 300,
   "book": 1,
   "era": "III. The Crimson Hearths",
   "name": "The Ember Sultan",
   "mode": "banner",
   "entry": "Forty times you turned to ash, forty times you were born anew. This time your fire burns higher.",
   "defeat": "You are not being saved. You are being sharpened. When the 500th Gate opens, you will see whose blood it bathes in."
  },
  {
   "stage": 350,
   "book": 1,
   "era": "IV. The Silent Summit",
   "name": "The Storm Archer",
   "mode": "banner",
   "entry": "There is no freedom above. Not even the wind can cross these walls.",
   "defeat": "Did you never ask what lies beneath that bandage? Do not ask... the answer will kill you."
  },
  {
   "stage": 400,
   "book": 1,
   "era": "IV. The Silent Summit",
   "name": "The Glacial Arbiter",
   "mode": "banner",
   "entry": "You never read what the runes say. It is not freedom you carry, but the price of a sacrifice.",
   "defeat": "The seal is almost full. Tonight the fire in the Sanctuary burns for the last time."
  },
  {
   "stage": 450,
   "book": 1,
   "era": "V. Threshold of the Great Gate",
   "name": "The Crimson General",
   "mode": "banner",
   "entry": "You have beaten me before. That blind trust in your eyes has not changed at all.",
   "defeat": "When you reach the Gate, do not look behind you. The deadliest blow never comes from an enemy."
  },
  {
   "stage": 500,
   "book": 1,
   "era": "V. Threshold of the Great Gate",
   "name": "The Sealkeeper",
   "mode": "scene",
   "entry": "For the forty-seventh time, the same gate, the same lie. I will not let you open this lock!",
   "defeat": "You opened the Gate... but it was not the way out. You broke the chain that held them. Look behind you..."
  },
  {
   "stage": 550,
   "book": 2,
   "era": "VI. The Broken Threshold",
   "name": "The Guardian of Ashes",
   "mode": "banner",
   "entry": "The first mortal to fall this far with memory intact... You have broken the law of the Circle.",
   "defeat": "The broken steel in your hand belongs to no one but you now. The Forbidden Forge has awakened."
  },
  {
   "stage": 600,
   "book": 2,
   "era": "VI. The Broken Threshold",
   "name": "Judge of the Threshold",
   "mode": "banner",
   "entry": "Vengeance has carried you this far. Let us see if you can still stand once you face the truth.",
   "defeat": "The armor you found from other cycles was never someone else's... those were your own old graves."
  },
  {
   "stage": 650,
   "book": 2,
   "era": "VII. The Forgotten Cycles",
   "name": "The Hourglass Keeper",
   "mode": "banner",
   "entry": "Forty-six times the sand ran backward. Each time, the one dying in those arms was you.",
   "defeat": "In the fourteenth cycle they threw themselves into the fire in your place. The Circle erased you, and condemned them to watch."
  },
  {
   "stage": 700,
   "book": 2,
   "era": "VII. The Forgotten Cycles",
   "name": "The Twin Memories",
   "mode": "banner",
   "entry": "I still keep the way you both laughed in the first cycle. Will your hatred burn that memory too?",
   "defeat": "Your name is still carved into the sword they stole from you. They are waiting for you above."
  },
  {
   "stage": 750,
   "book": 2,
   "era": "VIII. Ring of the Blood Moon",
   "name": "{ORTAK}",
   "mode": "scene",
   "entry": "How...? You should have gone back to the Pit! Your memory... no, you were never meant to remember this!",
   "defeat": "You should have died! At least in the Pit you would have been safe... Now we will both burn!"
  },
  {
   "stage": 800,
   "book": 2,
   "era": "VIII. Ring of the Blood Moon",
   "name": "The Eclipse Knight",
   "mode": "banner",
   "entry": "The sovereign's shadow passed here before me. That heart is ice now, and those eyes hold the fire of the Throne.",
   "defeat": "The only steel that can stop them is in your hand. Come too late, and nothing will remain of the one you loved."
  },
  {
   "stage": 850,
   "book": 2,
   "era": "IX. The Speechless Void",
   "name": "The Silent Watcher",
   "mode": "banner",
   "entry": "In the thirty-second cycle you laid down your swords and tried to grow old together. Oblivion rotted you both away.",
   "defeat": "There was no other way out. Either sacrifice you and walk to the Throne, or watch you die forever."
  },
  {
   "stage": 900,
   "book": 2,
   "era": "IX. The Speechless Void",
   "name": "Architect of the Void",
   "mode": "banner",
   "entry": "They became a monster to save you; now the Throne has turned that love into an obsession.",
   "defeat": "All the pain of forty-seven cycles waits at the top of those stairs. You are the judge now."
  },
  {
   "stage": 950,
   "book": 2,
   "era": "X. The Thousandth Blade",
   "name": "The Flawless Echo",
   "mode": "banner",
   "entry": "For five hundred rooms the two of you forged me together. Can you now surpass your own old steel?",
   "defeat": "You have surpassed me. You are no longer the shadow of your past, but the master of your own path."
  },
  {
   "stage": 1000,
   "book": 2,
   "era": "X. The Thousandth Blade",
   "name": "Crowned {ORTAK}",
   "mode": "scene",
   "entry": "After forty-seven cycles, we are equals at last. Come... break everything I ever taught you, and take the Throne!",
   "defeat": "I risked your hatred to save you... and then the Throne swallowed me too. All your memories have come back, haven't they? Then you decide, my love."
  }
 ]
};
export const BANTER = {
 "meta": {
  "version": "2.0.0",
  "title": "Broken Oath: The Forty-Seventh Cycle — Lobby Dialogue Pool",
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
    "{OYUNCU}": "The name the player chose, or the default character name (Alaz/Sera)",
    "{ORTAK}": "The name of the character who was not chosen (Sera/Alaz)"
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
   "tone": "Warm flirting, trust, intimate banter",
   "triggers": {
    "demirci": [
     {
      "id": "e1_dem_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "The steel is ready. But charge in carelessly again with an edge like this, and I will not be gentle when I bind your wounds."
       },
       {
        "speaker": "oyuncu",
        "text": "Worth a small scratch, if it means you will look after me."
       }
      ]
     },
     {
      "id": "e1_dem_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "The embers burned my hand, but it was worth it. The hilt sits in your palm just right."
       },
       {
        "speaker": "oyuncu",
        "text": "I will not bring shame to steel you forged."
       }
      ]
     },
     {
      "id": "e1_dem_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "This is as fast as I can forge with one hand... You owe me a good meal once we are out."
       },
       {
        "speaker": "oyuncu",
        "text": "Deal. You can settle the bill after the 500th Gate."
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
        "text": "The armor suits you... though I confess, here in the Sanctuary I like you better without it."
       },
       {
        "speaker": "oyuncu",
        "text": "Then let me put the sword down and stay right here."
       },
       {
        "speaker": "ortak",
        "text": "Don't you dare. Open that gate first, and we will talk about the rest."
       }
      ]
     },
     {
      "id": "e1_kos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "I have seen many wear that color, but it never sat on any of them the way it does on you."
       },
       {
        "speaker": "oyuncu",
        "text": "Are you trying to spoil me?"
       },
       {
        "speaker": "ortak",
        "text": "I am only telling the truth. If you wish to be spoiled, that is your own affair."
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
        "text": "Pulling you out of death has become a habit. Every rescue costs you a kiss, just so you know."
       },
       {
        "speaker": "oyuncu",
        "text": "Then I am already bankrupt."
       }
      ]
     },
     {
      "id": "e1_yen_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Breathe. You are here, you are with me. Don't be in such a hurry next time."
       },
       {
        "speaker": "oyuncu",
        "text": "Without your seal I would have been ash long ago."
       }
      ]
     },
     {
      "id": "e1_yen_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "I said 'be careful', not 'hit the wall with your head'."
       },
       {
        "speaker": "oyuncu",
        "text": "Next time I will break the wall, I promise."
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
        "text": "Sometimes you fall asleep just watching the fire. You are more dangerous like that than when you swing a sword."
       }
      ]
     },
     {
      "id": "e1_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "What do you want to do first, once we are outside?"
       },
       {
        "speaker": "oyuncu",
        "text": "See the sky. And see you rid of that bandage."
       }
      ]
     },
     {
      "id": "e1_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "What if you took your eyes off me and looked at the map for a while?"
       },
       {
        "speaker": "oyuncu",
        "text": "The view is better here."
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
   "tone": "The flirting goes on, but small slips of the tongue seep in from the past 46 cycles",
   "triggers": {
    "bosta": [
     {
      "id": "e2_bos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "You are leaving your left shoulder open again. In the twelfth— (pauses, recovers with a smile) —I mean, I saw it in the mirror. Be careful, my love."
       }
      ]
     },
     {
      "id": "e2_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "You always used to make that last move by dashing to the right. This time you broke left... you surprised me."
       },
       {
        "speaker": "oyuncu",
        "text": "Used to? I thought I had no memory."
       },
       {
        "speaker": "ortak",
        "text": "I mean how you were in the first hundred rooms. You have grown so fast."
       }
      ]
     },
     {
      "id": "e2_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "When we get out, let us go to the sea first. I know you love walking in the rain—"
       },
       {
        "speaker": "oyuncu",
        "text": "When did I ever tell you that?"
       },
       {
        "speaker": "ortak",
        "text": "I read it in your eyes. I keep no secrets from you."
       }
      ]
     },
     {
      "id": "e2_bos_04",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Sometimes you smile at me as if you were seeing me for the first time... That is what hurts the most."
       },
       {
        "speaker": "oyuncu",
        "text": "What?"
       },
       {
        "speaker": "ortak",
        "text": "Nothing. The hearth is too hot, it made my head spin."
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
        "text": "Did your shadow in the mirror give you trouble?"
       },
       {
        "speaker": "oyuncu",
        "text": "There was something strange. For a moment... it stood the way you do."
       },
       {
        "speaker": "ortak",
        "text": "The Glass imitates the strongest thing in your mind. So I am always in your thoughts."
       }
      ]
     },
     {
      "id": "e2_ayn_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Each time, the way you hold the sword grows a little more flawless. This time... yes, this time it will truly be enough."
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
        "text": "The pattern on the hilt has changed a little, have you noticed?"
       },
       {
        "speaker": "oyuncu",
        "text": "It looks like your emblem."
       },
       {
        "speaker": "ortak",
        "text": "That is the oath seal. Wherever you are, it is as if your sword were in my hand."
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
   "tone": "A tenderness grown heavy, a thin sorrow and hidden farewells",
   "triggers": {
    "bosta": [
     {
      "id": "e3_bos_01",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Stay there a little longer before you go. I do not want to forget your voice."
       },
       {
        "speaker": "oyuncu",
        "text": "It is only ten rooms. I will be back before long."
       }
      ]
     },
     {
      "id": "e3_bos_02",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Promise me... that you will keep breathing, even if you hate me."
       },
       {
        "speaker": "oyuncu",
        "text": "Why would I ever hate you?"
       },
       {
        "speaker": "anlatici",
        "text": "{ORTAK} does not answer; those eyes only turn to the embers of the hearth."
       }
      ]
     },
     {
      "id": "e3_bos_03",
      "lines": [
       {
        "speaker": "ortak",
        "text": "Do not trust me so much."
       },
       {
        "speaker": "oyuncu",
        "text": "If I do not trust you, whom should I trust?"
       },
       {
        "speaker": "ortak",
        "text": "Yourself. Only your own wrist."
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
        "text": "Not long now. All the seals are almost full. Do not dare to fall."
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
        "text": "If one day you remember everything... remember, too, that I was trying to save you. Will you?"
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
        "text": "This is the last threshold. When the Gate opens, do not look behind you. Whatever happens, do not forgive me."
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
   "tone": "The partner is gone; only the player's cold inner voice and old memories echoing off the stone walls",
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
         "text": "There was no break beneath the bandage. There never had been."
        }
       ]
      },
      {
       "id": "e4_501_02",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "This time I will forge the steel myself. Without the mark of transfer."
        }
       ]
      },
      {
       "id": "e4_501_03",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...Every rescue costs you a kiss..."
        },
        {
         "speaker": "oyuncu",
         "text": "I will pay my debt in room 1000."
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
         "text": "In the twelfth cycle, I really had... left my left shoulder open."
        }
       ]
      },
      {
       "id": "e4_601_02",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...When we get out, let us go to the sea first..."
        },
        {
         "speaker": "oyuncu",
         "text": "I remember that rain. There was never a way out."
        }
       ]
      },
      {
       "id": "e4_750_01",
       "minStage": 751,
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "That fear in your eyes... seeing me truly shook you."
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
         "text": "Forty-six times you lost me in your arms. But that does not draw the dagger out of my chest."
        }
       ]
      },
      {
       "id": "e4_801_02",
       "lines": [
        {
         "speaker": "oyuncu",
         "text": "The Throne swallowed you too. I will climb up there and tear us both out of this cycle."
        }
       ]
      },
      {
       "id": "e4_801_03",
       "lines": [
        {
         "speaker": "yanki",
         "text": "...Promise me that you will keep breathing, even if you hate me..."
        },
        {
         "speaker": "oyuncu",
         "text": "I kept my promise. Now it is your turn."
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
      "text": "Swing that sword any harder and you will bring the Sanctuary's roof down on our heads."
     },
     {
      "speaker": "oyuncu",
      "text": "If the roof comes down, we both get out. Would that be so bad?"
     }
    ]
   },
   {
    "id": "cs_as_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Your heavy blows are magnificent, but do add a little grace now and then, my love."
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
      "text": "You move so fast that sometimes I cannot catch you even in the mirror."
     },
     {
      "speaker": "oyuncu",
      "text": "If you want to catch me, you will have to be faster."
     }
    ]
   },
   {
    "id": "cs_sa_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Slender steel is beautiful, but look after yourself; that armor cannot guard you better than I can."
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
      "text": "The crack is still there, but the hearth is warm again. This time there is no gate to run to, and no bandage to hide behind."
     },
     {
      "speaker": "oyuncu",
      "text": "The forty-eighth cycle will never begin. Enough."
     }
    ]
   },
   {
    "id": "pe_affet_02",
    "lines": [
     {
      "speaker": "ortak",
      "text": "Even if you enter the old rooms again, I am right behind you. This time my shadow is no lie."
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
      "text": "The hearth is cold, the sky is dark. But for the first time, my breath belongs to me alone."
     }
    ]
   },
   {
    "id": "pe_infaz_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "I no longer look at the half seal on the floor. The debt is closed."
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
      "text": "My old sword is back on the anvil. I can still hear the chains above."
     }
    ]
   },
   {
    "id": "pe_muh_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "The Throne was no crown, but a cage. Now it is their turn to watch."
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
      "text": "No seal remains, no oath. For the first time the wind passes without striking a wall."
     }
    ]
   },
   {
    "id": "pe_red_02",
    "lines": [
     {
      "speaker": "oyuncu",
      "text": "They must be walking their own road. And I am on mine."
     }
    ]
   }
  ]
 }
};
export const SHARD_TEXTS = {
 "meta": {
  "version": "2.0.0",
  "title": "The 46 Lost Cycles — Memory Shards",
  "note": "Default unlock stages are listed below; where v2/STORY.md or core/story.js already define thresholds, they are matched to the existing schema."
 },
 "shards": [
  {
   "id": "ani_01_ilk_dongu",
   "loopNumber": 1,
   "defaultUnlockStage": 550,
   "title": "Cycle 1 — Rain and a Nameless Sword",
   "excerpt": "The night we first fell into the Circle, the Sanctuary held neither anvil nor bandage. Back to back, we swore to climb out of the Pit. Before the 500th Gate we were both laughing; we did not yet know that the Gate asks for exactly one life."
  },
  {
   "id": "ani_02_ilk_silinis",
   "loopNumber": 5,
   "defaultUnlockStage": 600,
   "title": "Cycle 5 — The Scent of Forgetting",
   "excerpt": "When I opened my eyes for the fifth time, you looked at a stranger once again. 'What is your name?' you asked. That night, for the first time, {ORTAK} wept by the hearth until morning; for while the Circle erased me each time, it had sentenced them to remember every second."
  },
  {
   "id": "ani_03_sol_omuz",
   "loopNumber": 12,
   "defaultUnlockStage": 650,
   "title": "Cycle 12 — The Open Left Shoulder",
   "excerpt": "In the Crimson Hearths, one careless moment left my left shoulder open. The blow was mine; by the time {ORTAK} carried me to the Sanctuary, my pulse had long since stopped. When I next awoke, the first warning I heard was 'Cover your left shoulder.' I never asked how they knew."
  },
  {
   "id": "ani_04_atesin_bedeli",
   "loopNumber": 14,
   "defaultUnlockStage": 700,
   "title": "Cycle 14 — The Body Thrown in Place of Mine",
   "excerpt": "They threw themselves before me to stop the Ember Sultan's flame. It was they who fell burning, yet the law of the Circle held: the next morning I awoke remembering nothing, and on their right arm remained a mark of ash that would never fade."
  },
  {
   "id": "ani_05_sargili_yalan",
   "loopNumber": 21,
   "defaultUnlockStage": 750,
   "title": "Cycle 21 — Where the Bandage Began",
   "excerpt": "The first cycle in which they stopped fighting at my side. 'My arm is broken, I will stay behind you,' they said. In truth there was only one reason they laid down the sword: watching me die before their eyes, time after time, their own hand had begun to shake."
  },
  {
   "id": "ani_06_ayna_deneyi",
   "loopNumber": 27,
   "defaultUnlockStage": 800,
   "title": "Cycle 27 — The Shadow in the Glass",
   "excerpt": "To corrupt the Circle from within, they carved the trace of their own fighting into the Glass Gallery. That is why the shadow in the mirror sometimes looked at me the way they did: they were raising the one flawless wrist that could carry me beyond the 500th Gate."
  },
  {
   "id": "ani_07_birlikte_yaslanmak",
   "loopNumber": 32,
   "defaultUnlockStage": 850,
   "title": "Cycle 32 — The Swords Laid Down",
   "excerpt": "In the thirty-second cycle we neither forced the Gate nor hunted bosses. We stayed in the Sanctuary; we only talked by the fire, and smiled. In the third season the Circle's mist came down as far as the hearth. It swallowed me again; and again they were left with nothing but cold stone."
  },
  {
   "id": "ani_08_aktarim_damgasi",
   "loopNumber": 38,
   "defaultUnlockStage": 880,
   "title": "Cycle 38 — The Forbidden Seal",
   "excerpt": "The night they understood there was no way out, they carved the hidden mark of transfer beneath my hilt. 'If the two of us cannot leave together,' they whispered to the empty hearth, 'I will walk to the Throne alone and bring this Circle down from above. Even if they hate me for it...'"
  },
  {
   "id": "ani_09_son_prova",
   "loopNumber": 41,
   "defaultUnlockStage": 920,
   "title": "Cycle 41 — The Unfinished Betrayal",
   "excerpt": "In the forty-first cycle, at the 500th Gate, they raised their sword against me for the first time... and could not bring it down. They looked into my eyes and let the dagger fall. That hesitation buried us both in the Pit once more. That night they swore never to hesitate again."
  },
  {
   "id": "ani_10_kirk_yedinci",
   "loopNumber": 46,
   "defaultUnlockStage": 960,
   "title": "Cycle 46 — The Last Letter",
   "excerpt": "Lines carved along the edge of the stone an hour before my forty-seventh awakening, then half scratched out: 'This will be the last. I will leave you below and climb. If the Throne changes me too... please, do not remember. And if you do remember, stop me.'"
  }
 ]
};
export const SCENARIOS = {
 "meta": {
  "version": "2.0.0",
  "title": "Scene Director Timeline and Ending Scripts",
  "engineRules": {
   "layeredOverCombat": true,
   "hybridAdvance": "Runs on an automatic timer; touching the screen moves on to the next beat",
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
   "title": "The 500th Gate — Broken Oath",
   "trigger": "stage_500_first_clear",
   "musicHook": "stage500_betrayal",
   "unlocksReplayId": "scene_500_betrayal",
   "beats": [
    {
     "t": 0,
     "duration": 3.5,
     "visual": "boss_kneel_ash_door_eclipse_glow",
     "sfx": "stone_grind_low",
     "speaker": "The Sealkeeper",
     "text": "You opened the Gate... but it was not the way out. You broke the chain that held them. Look behind you..."
    },
    {
     "t": 3.5,
     "duration": 3.5,
     "visual": "camera_pullback_partner_enters_bandaged",
     "sfx": "music_500_drone_start",
     "speaker": "oyuncu",
     "text": "What are you doing here? The Gate is open... we did it!"
    },
    {
     "t": 7,
     "duration": 3.5,
     "visual": "partner_unwraps_bandage_transfer_mark_glows",
     "sfx": "cloth_rustle_metal_chime",
     "speaker": "ortak",
     "text": "No, my love. I did it."
    },
    {
     "t": 10.5,
     "duration": 3.5,
     "visual": "hilt_emblem_drains_energy_link_sword_trembles",
     "sfx": "heartbeat_tension",
     "speaker": "oyuncu",
     "text": "That bandage... wasn't your arm broken? What is happening?"
    },
    {
     "t": 14,
     "duration": 4.5,
     "visual": "three_flash_frames_past_deaths_02s",
     "sfx": "reverse_echo_flash",
     "speaker": "ortak",
     "text": "Forty-six times I lost you in my arms. Forty-six times the Circle erased you, and made me watch. There is no gate the two of us can walk through together."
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
     "text": "There is only one Throne up there. I will climb to it and break the Circle. You stay below... forget, and be safe."
    },
    {
     "t": 24.5,
     "duration": 2.5,
     "visual": "center_eclipse_seal_splits_in_two_shards_fly",
     "sfx": "glass_steel_shatter",
     "speaker": "oyuncu",
     "text": "You gave me your word..."
    },
    {
     "t": 27,
     "duration": 3.5,
     "visual": "partner_pauses_at_threshold_floor_cracks_player_falls",
     "sfx": "deep_wind_music_fade",
     "speaker": "ortak",
     "text": "Even if you hate me, keep breathing. That is all I ask."
    },
    {
     "t": 30.5,
     "duration": 3,
     "visual": "pitch_black_title_card",
     "sfx": "silence",
     "speaker": "baslik",
     "title": "THE SECOND BOOK: BROKEN OATH",
     "text": "In the forty-seventh cycle, for the first time... your memory was not erased."
    }
   ]
  },
  "scene_501_sanctuary_shift": {
   "id": "scene_501_sanctuary_shift",
   "title": "Day 501 — The Dying Hearth",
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
     "text": "I have not forgotten. This time I will forge the steel myself."
    }
   ]
  },
  "scene_750_intro": {
   "id": "scene_750_intro",
   "title": "Room 750 — Blood Moon Confrontation (Intro)",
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
     "text": "How...? You should have gone back to the Pit! Your memory... no, you were never meant to remember this!"
    }
   ]
  },
  "scene_750_escape": {
   "id": "scene_750_escape",
   "title": "Room 750 — The Unfinished Duel",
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
     "text": "My old sword still knows my hand. Run as far as you like; this debt is not settled."
    },
    {
     "t": 3.5,
     "duration": 3.5,
     "visual": "partner_mask_cracks_panic_leaps_back",
     "sfx": "muffled_heartbeat",
     "speaker": "ortak",
     "text": "You should have died! At least in the Pit you would have been safe... Now we will both burn!"
    },
    {
     "t": 7,
     "duration": 2.5,
     "visual": "flash_loop1_warm_smile_05s_player_hesitates",
     "sfx": "thin_crystal_chime",
     "speaker": "oyuncu",
     "text": "This... I remember that day."
    },
    {
     "t": 9.5,
     "duration": 3,
     "visual": "partner_retreats_up_stairs_drops_memory_shard",
     "sfx": "heavy_stone_door_shut",
     "speaker": "ortak",
     "text": "Do not come up! Once I touch the Throne, there will be no one left of me who knows you..."
    }
   ]
  },
  "scene_1000_intro": {
   "id": "scene_1000_intro",
   "title": "Room 1000 — The Throne Room",
   "trigger": "stage_1000_first_entry",
   "musicHook": "stage1000_throne",
   "unlocksReplayId": "scene_1000_throne",
   "beats": [
    {
     "t": 0,
     "duration": 5,
     "visual": "crowned_partner_rises_from_obsidian_throne_plants_stolen_sword_draws_true_blade",
     "sfx": "throne_resonance_blade_draw",
     "speaker": "Crowned {ORTAK}",
     "text": "After forty-seven cycles, we are equals at last. Come... break everything I ever taught you, and take the Throne!"
    }
   ]
  },
  "scene_1000_phase2": {
   "id": "scene_1000_phase2",
   "title": "Room 1000 — Shadow of the Throne",
   "trigger": "stage_1000_phase2_50pct",
   "musicHook": "stage1000_throne_phase2",
   "beats": [
    {
     "t": 0,
     "duration": 3,
     "visual": "shockwave_pushback_cracked_dark_eclipse_bg",
     "sfx": "eclipse_pulse_boom",
     "speaker": "Crowned {ORTAK}",
     "text": "My love alone could not save you. Then I will stop you with the shadow of the Throne!"
    }
   ]
  },
  "scene_1000_choice": {
   "id": "scene_1000_choice",
   "title": "Room 1000 — The Final Choice",
   "trigger": "stage_1000_first_defeat",
   "musicHook": "stage1000_throne_quiet",
   "unlocksReplayId": "scene_1000_throne",
   "warningText": "This choice seals the Forty-Seventh Cycle forever. It cannot be undone.",
   "beats": [
    {
     "t": 0,
     "duration": 4.5,
     "visual": "crown_shatters_partner_kneels_cold_fire_fades",
     "sfx": "crown_crack_soft_piano_motif",
     "speaker": "ortak",
     "text": "I risked your hatred to save you... and then the Throne swallowed me too."
    },
    {
     "t": 4.5,
     "duration": 4.5,
     "visual": "player_blade_at_neck_two_emblems_orbit_apart",
     "sfx": "slow_pulse_tone",
     "speaker": "ortak",
     "text": "All your memories have come back, haven't they? You remember those rooms where I lost you forty-six times... Then you decide, my love."
    }
   ],
   "endings": {
    "affet": {
     "id": "affet",
     "label": "FORGIVE",
     "subtitle": "The Broken Oath Is Mended",
     "cardPrompt": "Lower the sword. Choose them, not the Throne.",
     "lobbyState": "final_affet",
     "oathState": "onarilmis_yemin",
     "shelfReward": {
      "name": "Armor of Golden Cracks",
      "lore": "To forgive is not to forget; it is to seal the break with gold."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_drops_blade_extends_hand_kintsugi_seal_rejoins_daylight",
       "sfx": "golden_kintsugi_chime",
       "speaker": "ortak",
       "text": "I did not deserve this..."
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "throne_crumbles_to_dust_sunlight_through_gate",
       "sfx": "warm_wind_resolve",
       "speaker": "oyuncu",
       "text": "You did not. But there will be no forty-eighth cycle. Get up, we are leaving."
      }
     ]
    },
    "infaz": {
     "id": "infaz",
     "label": "EXECUTE",
     "subtitle": "The Debt Is Closed",
     "cardPrompt": "Betrayal has but one price. End the forty-seventh cycle in blood.",
     "lobbyState": "final_infaz",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Cloak of the Crimson Execution",
      "lore": "When an oath is broken, only the keen steel remains."
     },
     "beats": [
      {
       "t": 0,
       "duration": 3.5,
       "visual": "blackout_015s_single_crimson_slash_partner_smiles_to_ash",
       "sfx": "sharp_steel_slash_then_08s_dead_silence",
       "speaker": "ortak",
       "text": "At least... it ended by your hand, and not by mine."
      },
      {
       "t": 3.5,
       "duration": 4.5,
       "visual": "split_seal_on_floor_player_walks_past_empty_throne_into_night",
       "sfx": "cold_night_wind",
       "speaker": "oyuncu",
       "text": "The debt is paid. We are both free now."
      }
     ]
    },
    "muhurle": {
     "id": "muhurle",
     "label": "SEAL",
     "subtitle": "The Throne's New Prisoner",
     "cardPrompt": "Dying is easy. I chain you forever to the throne you made.",
     "lobbyState": "final_muhurle",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Obsidian Warden Armor",
      "lore": "Justice without mercy turns a throne into a dungeon."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_drives_broken_seal_into_throne_shadow_chains_bind_partner",
       "sfx": "heavy_chain_lock_resonance",
       "speaker": "ortak",
       "text": "Are you leaving me here... all alone?"
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "player_reclaims_original_sword_descends_stairs",
       "sfx": "echoing_footsteps",
       "speaker": "oyuncu",
       "text": "Just as you taught me: instead of staying safe below, watch from above, alone."
      }
     ]
    },
    "reddet": {
     "id": "reddet",
     "label": "REJECT",
     "subtitle": "Burn Them Both",
     "cardPrompt": "No Throne, no oath, no you. Tear this Circle out by the root.",
     "lobbyState": "final_reddet",
     "oathState": "kirik_yemin",
     "shelfReward": {
      "name": "Shroud of Ash and Void",
      "lore": "The one who breaks the seal becomes neither sovereign nor captive."
     },
     "beats": [
      {
       "t": 0,
       "duration": 4,
       "visual": "player_stabs_heart_of_throne_both_emblems_turn_to_ash",
       "sfx": "throne_shatter_deep_collapse",
       "speaker": "oyuncu",
       "text": "The game that held us captive for forty-seven cycles ends today. Your road is yours, and mine is mine."
      },
      {
       "t": 4,
       "duration": 4,
       "visual": "two_unchained_silhouettes_walk_opposite_ways_through_ruined_gate",
       "sfx": "open_sky_wind",
       "speaker": "ortak",
       "text": "For the first time... you are truly free."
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
  "title": "Opening, Character Select, Whispers of the 12 Systems, Lobby States, Oath Names and Window Texts"
 },
 "openingAndCharacterSelect": {
  "prologueLines": [
   "In the pitch dark, a single blade gleams.",
   "Forty-six times you fell. Forty-six times you forgot.",
   "Tonight, the Forty-Seventh Cycle begins."
  ],
  "promptTitle": "Who Will Take Up the Sword?",
  "promptSubtitle": "The one you do not choose will stay beside you in the Sanctuary. This choice is locked for the whole cycle.",
  "characters": {
   "alaz": {
    "defaultName": "Alaz",
    "title": "Ember Cleave",
    "emblemName": "Ember Shard",
    "palette": {
     "primary": "#E5A93C",
     "accent": "#B22234"
    },
    "styleSummary": "Heavy 2-hit combo • Wide arc • SPIN that pushes foes back • Passive: Searing Tip (hits at full reach and on foes winding up break armor)",
    "flavorQuote": "I land heavy. Once the steel has spoken, there is no need for a second word."
   },
   "sera": {
    "defaultName": "Sera",
    "title": "Silver Flow",
    "emblemName": "Silver Vortex",
    "palette": {
     "primary": "#D9E4EC",
     "accent": "#5CC8E5"
    },
    "styleSummary": "Fluid 3-hit combo • Long reach • Double-cut SPIN • Passive: Flow (Silver Bleed at 3 charges)",
    "flavorQuote": "The blade that cannot catch me cannot cut me."
   }
  },
  "nameInput": {
   "label": "Custom Name (Optional — Locked After One Use)",
   "placeholder": "Leave empty to use the default name",
   "lockWarning": "Once you confirm, your character and name cannot be changed during this cycle.",
   "collisionError": "Your name cannot be the same as that of your partner in the Sanctuary ({ORTAK}).",
   "confirmButton": "Seal the Oath and Begin"
  }
 },
 "defeatWakeup_501Plus": [
  "The Broken Oath Seal in your chest flared and dragged you back to the cold stone. You are not permitted to die until this debt is settled.",
  "You awoke in the empty Sanctuary, coughing ash. No hand holds you now; only the curse of an unfinished oath.",
  "The Circle spat you out again. The Sanctuary is silent, the hearth is cold. On your feet.",
  "The broken seal aches in your chest. Until the debt above is paid, there is no leaving these stones."
 ],
 "lobbyStates": {
  "sicak": {
   "label": "Sanctuary — The Warm Hearth",
   "partnerSilhouette": true,
   "partnerBandagedArm": true,
   "emblem": "tam-tutulma",
   "atmosphere": "Orange hearthlight and calm ember sparks; by the fire, the stylized silhouette/portrait of your partner."
  },
  "bos": {
   "label": "The Empty Sanctuary — Forbidden Forge",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "Cold obsidian grey, dying embers, an abandoned strip of white bandage on the stone floor; a broken obsidian sword on the anvil."
  },
  "final_affet": {
   "label": "The Mended Sanctuary — Golden Crack",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "onarilmis-yemin",
   "atmosphere": "The hearth is warm again and true daylight seeps through the cracks; the seal gleams, veined with gold, and your partner's voice carries from beyond the gate."
  },
  "final_infaz": {
   "label": "The Silent Sanctuary — A Debt Closed",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "A cold, dead hearth beneath an open but dark night sky; the old seal lies split in two on the ground, and the player stands alone."
  },
  "final_muhurle": {
   "label": "The Warden's Sanctuary — The Chained Throne",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": "kirik-yemin",
   "atmosphere": "A stone hall heavy with shadow; the old sword stolen at 500 has returned to the anvil, and behind it looms the reflection of the chained Throne."
  },
  "final_reddet": {
   "label": "The Sealless Threshold — Open Wind",
   "partnerSilhouette": false,
   "partnerBandagedArm": false,
   "emblem": null,
   "atmosphere": "A plain, windswept dark wholly cleansed of Circle and seal; neither the Throne nor the old emblems remain."
  }
 },
 "oathUltiOverlays": {
  "note": "The code reads the real IDs of the 3 existing selectable ultimates and binds the 3 templates below (slot 1/2/3) to them by mechanical theme. Mechanics and investment do not change; the shadow is only visual.",
  "slots": [
   {
    "slotIndex": 0,
    "ikiliYemin": {
     "name": "Twin Oath: Eclipse Cleave",
     "flavor": "The seal gleams; your partner's shadow completes your blow."
    },
    "kirikYemin": {
     "name": "Broken Oath: Lone Cleave",
     "flavor": "No one appears at your side. Only the fury of your own steel descends."
    },
    "onarilmisYemin": {
     "name": "Mended Oath: Golden Cleave",
     "flavor": "The gold-veined seal gleams; this time their shadow returns without a lie."
    }
   },
   {
    "slotIndex": 1,
    "ikiliYemin": {
     "name": "Twin Oath: Double Vortex",
     "flavor": "Two emblems turn on one axis; ember and silver sweep the room."
    },
    "kirikYemin": {
     "name": "Broken Oath: Ash Vortex",
     "flavor": "The half-finished seal cracks as it turns, and leaves only ash behind."
    },
    "onarilmisYemin": {
     "name": "Mended Oath: Golden Vortex",
     "flavor": "Golden light spills from the old cracks; two styles meet once more."
    }
   },
   {
    "slotIndex": 2,
    "ikiliYemin": {
     "name": "Twin Oath: Total Eclipse",
     "flavor": "Time stops for an instant; two oaths become a single blow."
    },
    "kirikYemin": {
     "name": "Broken Oath: Shattered Eclipse",
     "flavor": "The cracked seal tears through the dark; no shadow walks with you."
    },
    "onarilmisYemin": {
     "name": "Mended Oath: New Eclipse",
     "flavor": "Over the old wound, a new oath gleams."
    }
   }
  ]
 },
 "twelveSystemsDualWhispers": {
  "note": "One-line whispers of the 12 systems before 300 (surface), from 300 to 500 (crack/doubt) and after 501 (bare truth).",
  "systems": {
   "demirci": {
    "before300": "Even steel forged with one hand will not fail you halfway.",
    "stage300_500": "The stamp on the hilt grows a little warmer with every blow... as if it were bound to another hand.",
    "after501": "Forbidden Forge: The mark of transfer has been torn out. This fire now obeys only you."
   },
   "kostum": {
    "before300": "Old armor, kept for you in the Sanctuary. It fits you strangely well.",
    "stage300_500": "The sweat and the cuts in the lining... why are they exactly your size?",
    "after501": "Costume Awakening: The armor left in the graves of the past 46 cycles now reveals its true power."
   },
   "run": {
    "before300": "Ancient signs carved into the stones of the Pit lend your steel speed and strength.",
    "stage300_500": "The lower line of the runes speaks not of freedom, but of 'the price of a sacrifice'.",
    "after501": "Rune Transcendence: The Circle's script of sacrifice has been turned around; the seal now feeds its bearer."
   },
   "tilsim": {
    "before300": "Little lucky stones, pressed into your palm as you leave the Sanctuary.",
    "stage300_500": "There are faint notches on the back of the stone... count them, and they come to forty-six.",
    "after501": "Not luck, but a keystone. Now you know which gate it opened."
   },
   "ulti": {
    "before300": "When your two seals join, their shadow appears at your side in the hardest moment.",
    "stage300_500": "Each time the seal fills, their shadow stands a little more real, and a little more distant.",
    "after501": "Broken Oath: The shadow is gone. Your power is no less — but now you are entirely alone."
   },
   "ayna": {
    "before300": "The Glass is a flawless trial: to know your own fighting, and to surpass it.",
    "stage300_500": "The shadow in the mirror seems to have learned your habits before you did.",
    "after501": "Your Battle DNA was carried all the way up to the Throne. The Glass no longer imitates you, but the you they knew."
   },
   "gunluk_gorev": {
    "before300": "Quests finished day by day make the road to the Gate a little shorter.",
    "stage300_500": "The same rooms, the same quests... as if someone were training you to a certain rhythm.",
    "after501": "You have broken the Circle's habit; now you do the quests not for them, but for your own wrist."
   },
   "ustalik": {
    "before300": "Every combo finisher and every perfect dodge teaches your wrist a new habit.",
    "stage300_500": "Your wrist recalls a move you have never made, as if it had known it for years.",
    "after501": "The muscle memory of forty-six cycles has awakened; not even oblivion could erase it."
   },
   "altin_ekonomi": {
    "before300": "The gold left by the fallen keeps the fire of the forge alive.",
    "stage300_500": "The crowned figure on the coins resembles a silhouette beyond the 500th Gate.",
    "after501": "The Forbidden Forge asks for more; every step above exacts a heavy price."
   },
   "kirik_kaynak": {
    "before300": "Shards broken from the seal stones lend the steel a hidden gleam.",
    "stage300_500": "Every Shard is as cold as if it had broken off some old, shattered oath.",
    "after501": "Rift Essence has awakened. The Shard is no longer an ornament, but the fuel of the Second Book."
   },
   "perde_yol": {
    "before300": "Beyond the 500th Gate, the sky and freedom await you.",
    "stage300_500": "The higher you climb, the more the wind dies; these walls do not open outward, but deeper in.",
    "after501": "The Master's Road: 500 was not a way out, but a threshold. The true reckoning is in room 1000."
   },
   "siginak_yenilgi": {
    "before300": "Even when you fall, there is a hand that draws you back to the warmth of the hearth every time.",
    "stage300_500": "Sometimes, when you open your eyes, the Sanctuary looks for a moment very old, and very cold.",
    "after501": "What draws you back is no longer love, but the curse of an unfinished oath."
   }
  }
 },
 "lostLoopsWindow": {
  "title": "Lost Cycles",
  "subtitle": "Shards and echoes left behind by forty-seven cycles",
  "tabs": {
   "memories": {
    "label": "Memory Shards",
    "emptyText": "No memory shard has awakened yet. Beyond the 500th Gate, the past begins to speak.",
    "lockedLabel": "Locked Memory — Threshold of Stage {STAGE}"
   },
   "replays": {
    "label": "Scene Replay",
    "emptyText": "No scene has been unlocked yet.",
    "watchButton": "Watch Again",
    "skipHint": "While replaying a scene, the 'Skip' button is active."
   }
  }
 },
 "sonMuhurShelf": {
  "title": "The Forty-Seventh Cycle — The Final Seal",
  "hiddenBeforeEnding": true,
  "unlockedBadge": "Sealed",
  "lockedBadge": "The Path Not Taken",
  "lockedDescription": "The choice of the forty-seventh cycle has been made. This path is now closed forever."
 },
 "resetCycleModal": {
  "settingsButton": "Begin a New Cycle (Reset Save)",
  "step1Title": "Begin a New Cycle?",
  "step1Body": "All your stage progress, your character, your name, your upgrades and your final seal will be permanently erased.",
  "step1Confirm": "Continue",
  "step2Title": "Final Confirmation — This Cannot Be Undone",
  "step2Body": "This wipes the current save completely and starts the game over from stage 1 and character select. Are you sure?",
  "step2Confirm": "Yes, Erase the Save and Begin a New Cycle",
  "cancel": "Cancel"
 }
};
