/* ============================================================================
 * en/kanon.js — kanon.js'in İngilizcesi: aynı bölümler, aynı biçim (tests/v2.dil.test.mjs denetler). Yalnızca Admin'in Hikâye sekmesi okur.
 * ==========================================================================*/
export const KANON = Object.freeze([
  { id: 'cember', ad: 'The Great Circle', alt: 'The world and its laws', parca: [
    { ad: 'Not a prize, but a seal', metin: [
      'Every warrior who longs to perfect the blade dreams of the Great Circle. Legend says that whoever reaches the Obsidian Throne in the thousandth room wins the secret of invincibility and absolute freedom. No one who entered has ever returned.',
      'In truth the Circle is a crucible and a seal, raised centuries ago to halt the Oblivion, a rot that was swallowing the world. In time it forgot its purpose and became a machine that locks all who fall into it in an endless trial.'
    ] },
    { ad: 'Three unbreakable laws', metin: [{
      'Cycle and Memory': 'Those who die in the Circle do not truly die. Their ashes are drawn to the very bottom, to the Rust Pit (Stage 1), and they wake again with their memory erased.',
      'The Blood Lock of the 500th Gate': 'The first 500 stages are preparation. The gate to the Forbidden Zone (501–1000) and the Throne opens only when one of two bound souls sacrifices the other and takes the blade essence they gathered across 500 rooms.',
      'The Curse of the Chosen Witness': 'Of two lovers who fall into the Circle together, one forgets everything in each cycle. The other is cursed to remember every cycle in full.'
    }, 'For the hero the player chooses, this is the first day of the adventure. For the lover who greets them in the Sanctuary, it is the forty-seventh cycle.'] }
  ] },
  { id: 'kahramanlar', ad: 'Alaz and Sera', alt: 'Two lovers, two opposite blades', parca: [
    { ad: 'The chosen and the unchosen', metin: [
      'The player chooses one of the two. The one left unchosen does not vanish from the story: they are the hero\'s lover, a partner sworn in blood, the only friend in the Sanctuary until stage 499, the hand behind the betrayal at 500 and the last duel at 1000. Below they are simply called "the lover"; the story is the same for either choice.',
      'The hero may be given a custom name once, and that name is locked. The lover always keeps their own name.'
    ] },
    { ad: 'Styles and emblems', metin: [{
      'Alaz, Ember Cleave': 'Heavy, wide and shattering; a dense two-hit rhythm. The heated blade (Searing Tip) breaks armor and shields. The emblem is the sharp-edged Ember Shard in gold and crimson.',
      'Sera, Silver Flow': 'Swift, long and fluid; a three-hit chain. Flow, gathered without taking damage, leaves a deep bleed. The emblem is the curved Silver Vortex in moon silver.',
      'The Seal of the Total Eclipse': 'When the two emblems overlap, they merge without losing a single line. The vortex stands for the cycle that has rewound forty-seven times; the star, for the shard that will shatter it.'
    }, 'At 750 and 1000 the lover always fights in the style opposite to the hero\'s.'] }
  ] },
  { id: 'uyanis', ad: 'Awakening in the Rust Pit', alt: 'Stage 1 • Where the lie begins', parca: [
    { ad: 'The bandaged arm', metin: [
      'The hero wakes at the very bottom of the arena, memory in pieces and a dim scar upon the chest. The lover is at their side, right arm wrapped in a white bandage.',
      ['The lover', 'We both fell into the Great Circle together. My sword arm broke in the fall; I can no longer fight. But I will not leave you alone in this pit. The day you open the 500th Gate, we will walk out of here hand in hand.'],
      'In the Sanctuary they light the hearth, forge the steel, and draw the hero back with the oath seal after every fall. Their only lie is the arm: it is not broken. The bandage hides the scars of older cycles, and their own emblem.'
    ] },
    { ad: 'Four phases in the Sanctuary', metin: [{
      '1–150, warm closeness': 'Teasing, flirting and trust. Every rescue adds one more kiss to the debt.',
      '151–350, slips of the tongue': 'The lover lets slip things that never happened in this cycle: "You are leaving your left shoulder open again. In the twelfth—". They know the hero loves walking in the rain; the hero never told them.',
      '351–499, the hidden farewell': 'The tenderness grows heavy. "Promise me that you will keep breathing, even if you hate me." The hero takes it for worry about the great battle.',
      '501–1000, the empty Sanctuary': 'No one is left to tease them; only old words echo off the stone walls.'
    }] }
  ] },
  { id: 'gizem', ad: 'What the Sanctuary hides', alt: 'Stages 1–499 • The truth of every system', parca: [
    { ad: 'Seen and true', metin: ['Everything that looks warm in the first half takes on another meaning after the betrayal:', {
      'Defeat and the start of the act': 'The lover draws them back not only out of mercy, but so that they reach 500 tempered and unbroken.',
      'Forge': 'Every level pressed into the sword is a Mark of Transfer. The strength of 500 rooms gathers in the hilt and becomes the only weapon that can open the blood lock. More and more, the lover\'s emblem glows upon the hilt.',
      'Mirror Duel': 'The Glass does not train; it passes the hero\'s dodge direction, rhythm and hesitation, their Battle DNA, into the lover\'s ring. On the upper tiers the shadow sometimes stands the way the lover does.',
      'Charms': 'Given as fragments of freedom; they are sacrificial seals that will open the Forbidden Throne.',
      'Runes': 'The old sealing script of the Throne. As it is deciphered, it proves to read not "Freedom" but "Break the Seal with Blood".',
      'Costumes': 'Thought to be relics of fallen masters. Most of them are the hero, who died and was forgotten in the past 46 cycles. In one lining there is a note: "There was no break beneath the bandage. Why did you lie?"',
      'Mastery': 'Nothing newly learned, but the waking muscle memory of 46 cycles.',
      'Ultimate (Twin Oath)': 'Every burst brings the bond closer to being locked from one side only. After 400 a crimson crack burns in the seal.',
      'Daily quests': 'The lover\'s notes push the hero toward the Mirror and the bosses on purpose: to complete the DNA record and to feed the sword quickly.',
      'Showcase': 'Not a collection, but the silent archive of the cycles. After 501 the old descriptions are struck through.',
      'Bosses': 'They know the hero from earlier cycles. "Back again? How many times has that voice in the Sanctuary pulled you back?"',
      'Traps': 'After 501 they bear the seal marks the lover left when passing ahead.'
    }] }
  ] },
  { id: 'kitap1', ad: 'The First Book: Oath and Ashes', alt: 'Stages 1–500', parca: [
    { ad: 'Five eras on the way to the Gate', metin: [{
      'I. The Pit of Rust and Ash (1–100)': 'Awakening and first trust. Their one shared dream is to climb out of the pit. Bosses: The Chained Headsman (50), Rustlord Ironbreaker (100).',
      'II. The Glass Gallery (101–200)': 'The floor of speed and shadows. For the first time the lover lets slip details of past cycles. Bosses: The Mirrorless Assassin (150), Lady of Broken Glass (200).',
      'III. The Crimson Hearths (201–300)': 'The underground furnaces where weapons are forged. The bosses whisper that they have seen the hero before. Bosses: The Bellows Warden (250), The Ember Sultan (300).',
      'IV. The Silent Summit (301–400)': 'Ramparts that open to the sky. The hero believes freedom is near; the lover speaks less each night and counts the seals. Bosses: The Storm Archer (350), The Glacial Arbiter (400).',
      'V. Threshold of the Great Gate (401–500)': 'The guardians of the Gate. In the last ten rooms the lover cannot meet the hero\'s eyes: "This is the last threshold. Whatever happens, do not forgive me." Bosses: The Crimson General (450), The Sealkeeper (500).'
    }] }
  ] },
  { id: 'ihanet', ad: 'Stage 500: The Betrayal', alt: 'The moment the story breaks', parca: [
    { ad: 'The silence of victory', metin: ['The Sealkeeper falls, but no fanfare sounds and no gold spills. The battle music dies, the great gate opens on golden light, and the Circle Key drops to the ground. The hero lowers the sword. Familiar footsteps sound behind them; smiling, they turn to the lover. They believe they have done it.'] },
    { ad: 'The bandage and the dagger', metin: ['The lover\'s bandage comes loose and falls. The arm is not broken; it bears the pale scars of old cycles, and a shining emblem. They draw the hero close and drive the hidden obsidian dagger into their chest. The hero sinks to their knees. The lover takes from their hand the Oath Blade the two had forged together for 500 stages; the Mark of Transfer bursts into flame, all that was gathered flows into the lover, and the Seal of the Total Eclipse splits in two. Then they take the Circle Key as well.',
      ['The lover', 'Forty-six times you died here in my arms. Each time the Circle sent us back to the beginning, erased your memory, and made me watch every scream. The only way to end this curse is the Throne at 1000. And the 500th Gate opens only with the blood of the one you love most.']] },
    { ad: 'Why did they do it?', metin: ['Not out of hatred, but to protect. As they deal the last blow with the hero\'s own sword they say: "Go back to the pit. Forget me once more; I will descend into this hell alone." They believe the hero will wake safe in the Rust Pit, remembering nothing.'] },
    { ad: 'The first broken cycle', metin: ['As the hero falls into the depths, the last spark of the Sealkeeper kindles the half of the broken oath ring upon their chest with a cold blue flame. The arena cannot pull them back to the first stage. They fall to the Broken Threshold beneath the Gate (Stage 501). Their sword is gone; beside them, driven into the ground, stands only a cracked but keen Obsidian Greatshard.', 'For the first time their memory has not been erased. The lover, who believes them dead, has long since begun to climb into the darkness of 501–1000.'] }
  ] },
  { id: 'kitap2', ad: 'The Second Book: Broken Oath', alt: 'Stages 501–1000 • Waking memory', parca: [
    { ad: 'The cooling hearth', metin: ['The fire goes out; where the lover stood, only the bandage remains. In place of warm notes come the Trail Marks they left while climbing. The hero now forges their own steel: at the Forbidden Forge they work the obsidian shard with Rift Essence and gold. Power no longer grows as fast as before; but a right build, made with patience, reaches 1000 all the same. The ultimate is halved as well: Eclipse Rift becomes "Lone Ember", Silver Cage becomes "Cracked Crescent".'] },
    { ad: 'VI. The Broken Threshold (501–600)', metin: ['Pure rage. At 550 the hero realizes that the warning note on an old piece of armor is in their own handwriting: those "old warriors" were always themselves. Bosses: The Guardian of Ashes (550), Judge of the Threshold (600).'] },
    { ad: 'VII. The Forgotten Cycles (601–700)', metin: ['Cycle 1: they fought arm in arm and laughing, and the hero died in the lover\'s arms at the 500th Gate. Cycle 14: the lover sacrificed themselves in the hero\'s place, and the Circle tortured them by leaving their memory open on purpose. Bosses: The Hourglass Keeper (650), The Twin Memories (700).'] },
    { ad: 'VIII. Ring of the Blood Moon (701–800)', metin: ['At 750 the hero catches up with the lover. Seeing the hero alive and remembering everything, the lover\'s mask of ice shatters for the first time. They unleash their opposite style, and falter for an instant at the sight of an old move; then the darkness of the Throne veils their eyes, and they flee.', ['The lover', 'You should have died... at least in the pit you would have been safe!'], 'Bosses: Your Beloved, the unfinished duel (750), The Eclipse Knight (800).'] },
    { ad: 'IX. The Speechless Void (801–900)', metin: ['The full reason for the betrayal comes to light. Cycle 32: they stopped fighting and tried to grow old in peace in the pit; the Oblivion rotted them both and sent them back to the start. Cycle 41: the lover solved the Blood Lock. Breaking the trust of someone who had fallen in love with them for the forty-seventh time consumed them, and the whisper of the Throne they heard as they climbed turned their love into an obsessive will to control. Bosses: The Silent Watcher (850), Architect of the Void (900).'] },
    { ad: 'X. The Thousandth Blade (901–1000)', metin: ['The memory is whole: the first kiss, the 46 deaths, the dagger. The one who stands opposite is no longer a common traitor, but the closest person of all, become a monster while trying to save the one they loved. Bosses: the spirit of the stolen Oath Blade, The Flawless Echo (950), Your Crowned Beloved (1000).'] }
  ] },
  { id: 'taht', ad: 'Stage 1000: The Throne Room', alt: 'The last duel', parca: [
    { ad: 'Two phases', metin: ['The lover waits on the steps of the Obsidian Throne with the stolen Oath Blade. First they use the Battle DNA recorded by the Mirror: they read habits and aim for the left shoulder they used to tease about in the Sanctuary. Then they unleash their own opposite style and the power of the Throne. The old sword clashes with the new one the hero forged at the Forbidden Forge.'] },
    { ad: 'The mirror of 500', metin: ['With the last blow the crown shatters and the crimson mist leaves their eyes. This time it is the lover who kneels, and the sword is in the hero\'s hand.', ['The lover', 'I risked your hatred to save you... and then the Throne swallowed me too. All your memories have come back, haven\'t they? Then you decide, my love.'], 'The music falls silent. Four paths open, and the choice is permanent.'] }
  ] },
  { id: 'finaller', ad: 'Four endings', alt: 'The end of the forty-seventh cycle', parca: [
    { ad: 'Forgive: The Forty-Eighth Dawn', metin: ['The hero lowers the sword and holds out a hand. Together they break the Circle Key, the walls split open to daylight for the first time, and two wounded warriors walk out side by side. Title: Merciful Steel.'] },
    { ad: 'Execute: Retribution', metin: ['This time it is the hero who deals the blow of 500. They take back their old sword and sit upon the Throne. They have won, and are alone forever. Title: The Lone Sovereign.'] },
    { ad: 'Seal: The Reversed Cycle', metin: ['The hero seals the Broken Key into the lover\'s chest. This time the sword arm truly breaks; the arena hurls them down into the Rust Pit, alone, their memory intact. Title: Cold Justice.'] },
    { ad: 'Reject Both: Sealbreaker', metin: ['The hero drives the sword into the heart of the Obsidian Throne. Every seal, and the curse of 47 cycles, collapses. Without a single word they turn their back and walk through the crumbling gate into the sun. Title: Sealbreaker.'] }
  ] },
  { id: 'farklar', ad: 'Differences in the game', alt: 'This summary tells the canon document; the game departs from it here', parca: [
    { ad: 'Where they part', metin: [{
      'The betrayal': 'In the game there is no dagger; the lover deals a single sword cut. The player loses neither gold nor power.',
      'Memories': 'In cycle 14 the lover runs to the Gate alone, but it does not open for them. In 32 they tell everything and the hero does not believe it. In 41 they raise the sword for the first time, cannot bring it down, and put on the bandage that night. There are also short memory shards from other cycles.',
      'Execute': 'The hero does not sit on the Throne; they walk past the empty Throne into the night.',
      'Seal': 'The lover is not thrown into the Rust Pit; they are chained to the Throne.',
      'Reward armors': 'In the document: Dawn Oath, Crown of Retribution, Circle Warden and Free Sword; in the game: Golden Cracks, Crimson Execution, Obsidian Warden, and Ash and Void.'
    }] }
  ] }
]);
