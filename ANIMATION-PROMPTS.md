# Animasyon üretim prompt'ları — eksik ve zayıf animasyonlar

> Güncelleme — 26 Eylül 2026: Beş karakterin Sayfa A görselleri üretildi ve oyuna bağlandı. Aşağıdaki eksik listesi üretim öncesinin kaydıdır. Güncel uygulama ve doğrulama bilgisi `ART-UPGRADE.md` içinde; 27 Eylül: sekiz karelik yürümeler ve güncel üç skill + ultimate setleri de üretildi; eski C/S skill planlarının yerini artwork/SKILL-PROMPTS.md aldı. Diğer normal saldırı ve hareket eksikleri devam ediyor.

26 Eylül 2026 itibarıyla koddaki sprite eşlemelerine (`src/sprites.ts`, `src/kade-sprites.ts`, `src/sora-sprites.ts`) ve karelerin kendisine bakılarak hazırlandı. Prompt'lar İngilizce çünkü görsel üretici İngilizcede daha tutarlı; açıklamalar Türkçe.

## 1. Durum: ne eksik, ne zayıf

"Ödünç" = o durum için çizim yok; oyun başka bir animasyonun karesini gösteriyor.

| Karakter | Kaynak | Eksik (ödünç) | Zayıf |
| --- | --- | --- | --- |
| Ronin | LuizMelo Martial Hero 1 (8 animasyon) | yürüme (koşu döngüsü), blok (saldırı hazırlık karesi), sersemleme, gerçek yere düşme ve kalkma (ölüm animasyonu kullanılıyor, "yatış" aslında diz çökme), hava saldırısı, koşu saldırısı, bitirici, yakalama/fırlatma, zafer, tüm skill'ler ve ultimate (saldırı 1–2 kareleri) | havadaki savrulma döndürülmüş acı karesi |
| Kaito | LuizMelo Martial Hero 2 | Ronin ile aynı liste; Flame Dart (fırlatma) kılıç savuruşu gösteriyor | idle 4 kare, saldırılar 4'er kare (diğerlerinde 6–10): kesik kesik |
| Bastion | Hero Knight | Ronin ile aynı liste; Ironclad Reversal duruşu blok karesi, Fault Line ultimate'i yere vuruş karesi | acı paketinin 2. karesi beyaz siluet (kullanılamıyor); yatış = ölüm animasyonunun sonu |
| Kade | Özel üretim (motion-v2, kicks-v2, punch-v3, power) | yürüme (koşu döngüsü), sersemleme (acı ↔ idle gidip geliyor), yakalama/fırlatma, koşu saldırısı (tekme kopyası), silah kareleri | acı 1 kare; savrulma acı karesinin döndürülmüşü; kalkma tek gerçek kare |
| Sora | Özel üretim (atlas-pixel-v2) | yürüme (koşu döngüsü), blok (enerji toplama karesi), sersemleme, yakalama/fırlatma, hava/koşu saldırısı ve bitirici (hepsi aynı yumruk), tekme yok | idle 2 kare (kaskatı), koşu 4 kare (kesik), zıplama 2 kare, acı 1 kare |

Beşinde ortak en görünür sorunlar, önem sırasıyla:

1. Yürüme koşu döngüsüyle oynuyor. Oyuncu en çok yürüdüğü için en çok göze batan bu.
2. Yere düşme, yerde yatma ve kalkma yok. Kılıçlılar ölüm animasyonunu kullanıyor.
3. Sersemleme yok.
4. Yakalama/fırlatma geçici pozlarla oynuyor: blok karesi, normal kesik, ağır kesik.

## 2. Nasıl kullanılır

1. Her istekte tek sayfa üret. Önce "Ortak kurallar" bloğunu, sonra karakter kimlik satırını, sonra sayfa prompt'unu yapıştır.
2. Referans görselini ekle: `artwork/references/<karakter>-ref.png`. Bu dosyalarda her karakterden 6 mevcut kare tam olarak istenen hücre formatında duruyor (64×64 mantıksal piksel, 4× büyütülmüş, ayak çizgisi y60). Kade için `public/sprites/kade-unarmed/motion-v2.png`, Sora için `public/sprites/sora/atlas-pixel-v2.png` dosyalarını ikinci referans olarak ekleyebilirsin.
3. Çıktıyı şu adla kaydet: `public/sprites/<karakter>/sheet-a.png`, `sheet-b.png`, `sheet-c.png`. Sora'nın yenileme sayfası `sheet-s.png`.
4. Sayfa A içe aktarıcısı artık `src/core-sprites.ts` içinde: alpha/#FF00FF anahtarlama, karakterin kendi paletine indirgeme, son hücredeki idle'dan ölçek alma. B/C/S sayfaları için eşlemeler ayrıca eklenecek.
5. Arka plan, ızgara ya da ölçek bozulursa en alttaki düzeltme prompt'larını kullan.

Öncelik sırası: bütün karakterler için Sayfa A (tamamlandı), sonra Sayfa B, sonra yeni mekanikler için Sayfa D, sonra Ronin, Kaito ve Bastion için Sayfa C, en son Sora'nın yenileme sayfası. Kalan: 5 B + 5 D + 3 C + 1 S = 14 sayfa.

## 3. Ortak kurallar (her prompt'un başına)

```
PIXEL-ART ANIMATION SPRITESHEET for an existing side-view beat-'em-up in the style of Little Fighter 2.
Reference 1 shows this character's EXISTING frames, already in the exact cell format required. Copy its identity, proportions, outline, palette and pixel density exactly. Draw NEW POSES only; do not repeat the reference poses except where a cell asks for the neutral idle.
Canvas: exactly 1536x1024 PNG, 6 columns x 4 rows of equal 256x256 cells, read left to right, top to bottom.
Each cell is a 64x64 logical pixel canvas magnified EXACTLY 4x with nearest neighbour: every visible pixel is a solid 4x4 block on one shared grid. No anti-aliasing, gradients, blur, glow, painterly shading or sub-pixel detail. Low detail like a 1990s 16-bit sprite drawn pixel by pixel.
Scale: identical body scale in every cell and identical to Reference 1 (standing height given below). Ground line at logical y60 (output y240) in every cell; grounded feet touch it exactly. Body centre around logical x30.
Exactly one figure per cell, facing RIGHT, fully inside its own cell with at least 3 logical pixels of padding including weapons and motion smears. Nothing crosses a cell border.
Background: every empty pixel is flat #FF00FF hot pink (chroma key), including gaps between limbs. Not transparent, not black. No shadows, floor, scenery or checkerboard.
Palette: only the colours of Reference 1, a dark outline, 2-3 flat tones per material.
Motion: strong readable silhouettes with clear anticipation, action and recovery. Short connected pixel smears only on the striking limb or blade in impact frames; no detached effects, sparks, symbols or text.
No labels, numbers, grid lines, borders or watermark. This is a production animation sheet, not concept art.
```

## 4. Karakter kimlik satırları

Ortak kurallardan sonra ilgili satırı yapıştır.

```
CHARACTER: RONIN, a wandering samurai. Wide dark-maroon conical straw hat that hides the eyes, long crimson scarf trailing behind, pale grey-lilac kimono top, very wide dark maroon-brown hakama, dark katana with a violet-blue sheen carried low in the right hand. Standing height 52 logical px (37 px wide). About 24 colours: #331a19 #3c1e2b #452432 #4d2d2c #5c3747 #7c5969 #97828a #beacb3 #8a0b41 #ce2038 #442b61 #5f4181 #331685 #dadada.
```

```
CHARACTER: KAITO, a lean masked swordsman. Black topknot, red oni demon mask with white eye slits, indigo-blue kimono with a dark sash, black wide trousers, light grey shin wraps, long dark katana with a pale blade. Standing height 56 logical px (33 px wide). About 20 colours: #08080d #1c1c27 #232774 #333892 #1f0d60 #000334 #878790 #a0a0ad #d2d2d2 #a11324 #cd2c3f #881422 #b47d55 #c9a179.
```

```
CHARACTER: BASTION, an armoured knight. Grey steel great helm with a narrow visor slit, grey plate armour, dark red tabard and sash accents, a white cloth plume streaming from the helm, long greatsword held two-handed. Standing height 51 logical px. At most 24 colours from: #333c3f #3c494d #414e53 #4c5a5f #56666c #667980 #888888 #929ca0 #a4aeb2 #c9c9c9 #e2e2e2 #713030 #883636.
```

```
CHARACTER: KADE, an unarmed dockside brawler. Tan skin, messy spiky dark-brown hair, olive-green sleeveless vest over a white undershirt, ivory hand wraps, baggy charcoal-blue trousers, brown boots. NO weapons in any cell (for weapon cells he uses bare hands). Standing height 56 logical px. 16 colours.
```

```
CHARACTER: SORA, an unarmed adult woman martial artist. Short navy-black hair with a small tied topknot, short brick-red scarf, muted teal sleeveless tunic, slim dark-navy trousers, ochre hand wraps, dark boots. Lean adult proportions, face only a few pixels with one dark eye mark. NO weapons. Standing height 56 logical px (about 30 px wide). 16 colours.
```

## 5. Sayfa A — temel hareketler (beş karakterde aynı düzen)

Yürüme, blok, sersemleme, darbe alma, yere düşme, kalkma, eşya alma. Oyunda en çok görülen eksikler burada.

```
SHEET A — CORE MOVEMENT. Swordsmen keep the weapon in hand; unarmed fighters keep their fists in guard.
ROW 1, WALK cycle, 6 looping frames: upright relaxed fighting guard (NOT a running lean), short steps, weapon or fists held in guard, gentle body bob. 1 right foot forward contact, 2 weight passing over the right foot, 3 left leg passing, 4 left foot forward contact, 5 weight passing over the left foot, 6 right leg passing.
ROW 2, GUARD and DIZZY: 1 raising the guard (weapon or forearms coming up in front of the face), 2 full block held (braced, knees bent, chin tucked, weight back). 3-6 DIZZY loop, stunned and defenceless (knees soft, arms hanging, weapon drooping, no stars or symbols): 3 swaying backward with the head lolling up, 4 slumping forward, 5 swaying back the other way, 6 wobbling upright with a glazed look.
ROW 3, HIT and KNOCKDOWN: 1 hit in the face from the front (head snapped back, torso recoiling, feet planted), 2 recoil held (hunched, one hand raised), 3 hit from behind (lurching forward), 4 launched backward into the air (body arched, feet leaving the ground, arms flung), 5 airborne tumble (body nearly horizontal, back toward the ground, limbs trailing), 6 hitting the ground flat on the back with a small bounce (limbs lifting off the floor).
ROW 4, DOWN, GET UP and UTILITY: 1 lying flat on the back, face up, limp, body stretched along the ground line; 2 rolling onto one side and pushing up with a hand; 3 kneeling on one knee; 4 rising into stance, almost standing; 5 crouching to pick an item off the floor, one hand at ground level; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (used for scale registration).
```

## 6. Sayfa B — yakalama, fırlatma, hava ve koşu saldırıları, bitirici (beş karakterde aynı düzen)

Yeni yakalama mekaniği şu an geçici pozlarla oynuyor; bu sayfa gerçek pozlarını getirir. Rakip çizilmez. Karakter, önündeki (sağdaki) görünmez bir bedene hareket eder.

```
SHEET B — GRAB, THROW, AIR, RUN and FINISHER. The opponent is NOT drawn: the character acts on an invisible body standing just in front of them (to the right). Swordsmen keep the sword in the rear hand and grab with the free front hand.
ROW 1, CATCH and GRAB STRIKE: 1 lunging reach, the front hand shooting forward at chest height to grab a collar; 2 holding: front arm extended gripping an invisible collar at chest height, rear hand keeping the weapon cocked back (unarmed: rear fist chambered), feet planted wide; 3 grab-strike chamber (rear hand or knee drawing back while the grip holds); 4 grab-strike impact: short knee to the gut, or pommel or fist smash, with a small connected smear; 5 back into the holding pose; 6 throw brace: both hands gripping the invisible body, knees bent low as if about to lift a person.
ROW 2, THROW and CAUGHT: 1 heave: lifting the invisible body upward, back arching; 2 overhead: both arms fully above the head, body stretched tall; 3 release: torso lunging forward and down, arms extended forward-down, letting go; 4 follow-through: bent forward, arms low, rear foot lifting. 5 CAUGHT, this character being held by the collar by someone on the right: pulled up onto the toes, leaning toward the right, hands clawing at an invisible arm, weapon dangling; 6 CAUGHT flinch: same hold, head snapped back from a blow, eyes shut.
ROW 3, JUMP ATTACK and RUNNING ATTACK: 1 airborne chamber, feet about 8 logical px above the ground line, tucked, weapon or limb drawn back; 2 airborne strike at full extension with a connected smear (diagonal downward slash or flying kick); 3 the same strike held while descending, smear gone. 4 running attack chamber (low sprinting lean, weapon cocked); 5 running attack impact: long lunging slash or shoulder charge at full extension with a connected smear; 6 recovery slide (braced, leaning back, one foot skidding).
ROW 4, FINISHER and VICTORY: 1 finisher chamber, a big overhead wind-up for a heavy blow on a stunned foe; 2 finisher impact, a full-body heavy strike with the largest smear on the sheet; 3 finisher recovery; 4 victory flourish (weapon twirl or fist pump); 5 victory pose held, proud and readable at small size; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (scale registration).
```

## 7. Sayfa C — karaktere özel skill'ler

Ronin, Kaito ve Bastion'ın skill'leri ve ultimate'ları şu an saldırı 1–2 karelerini kullanıyor. Kade'in Falcon Spirit'i ve Sora'nın Tide Mirror / Frost Geyser'ı mevcut büyü pozunu kullanıyor; oklar, şahin, alev izi, buz sütunu ve klonlar oyun tarafından çiziliyor, bu yüzden onlara Sayfa C gerekmez.

### Ronin

```
SHEET C — RONIN SIGNATURE MOVES.
ROW 1, IAI SLASH (dash-through quick draw): 1 low draw stance, hand on the hilt, weight forward; 2 explosive dash, body low and nearly horizontal, blade drawn, a long straight crimson-white connected streak behind him; 3 finished past the target: upright, blade extended behind, scarf whipping; 4 re-sheathing with a sharp click pose. PARRY STANCE: 5 calm counter stance, blade held low and horizontal, knees bent, head bowed; 6 parry: blade snapping up diagonally to deflect.
ROW 2, COUNTER STRIKE and SHADOW STEP: 1 riposte slash impact with a crimson smear; 2 riposte follow-through. 3 dissolving into drifting crimson smoke (body half broken into pixel wisps); 4 reappearing out of the smoke with the blade raised high; 5 downward strike impact with a smear; 6 recovery crouch.
ROW 3, CRIMSON REQUIEM (ultimate): 1 kneeling, gripping the hilt, a thin crimson outline hugging the body; 2 explosive draw; 3 horizontal slash; 4 rising diagonal slash; 5 downward diagonal slash crossing the previous one into an X; 6 final pose: back turned, sheathing, scarf settling.
ROW 4, WEAPON ITEMS (katana sheathed at the hip): 1 wooden baseball bat wind-up behind the shoulder; 2 bat swing impact with a smear; 3 bat follow-through; 4 green glass bottle wind-up; 5 bottle leaving the hand; 6 NEUTRAL IDLE STANCE (scale registration).
```

### Kaito

```
SHEET C — KAITO SIGNATURE MOVES.
ROW 1, STORM DARTS, a rapid volley thrown with the free left hand while the sword stays back (the game draws the small darts): 1 left hand reaching to the sash; 2 throw, arm snapping forward; 3 next throw with the other shoulder leading, crouched lower; 4 recovery into guard. SKY SLASH (launcher): 5 low crouch, blade low behind; 6 springing upward, the blade sweeping straight up with a tall vertical crescent.
ROW 2, CYCLONE, a travelling spin with the sword held straight out (the game adds the wind): 1 wind-up, body coiled, blade drawn back; 2 spin facing the viewer, blade sweeping forward; 3 spin with his back to the viewer; 4 spin facing the other way, blade trailing; 5 airborne spin finish, rising, blade overhead with a wide connected crescent; 6 landing crouch.
ROW 3, HEAVEN SPLITTER (ultimate): 1 two-handed guard, thin pale-blue outline hugging the body; 2 blade raised high overhead; 3 massive downward cut with a huge connected crescent; 4 blade driven to the floor, held; 5 recovery; 6 relaxed breathing idle variant.
ROW 4, WEAPON ITEMS (katana sheathed at the hip; the game draws the item): 1 bat-sized grip wind-up behind the shoulder; 2 swing impact with a smear; 3 follow-through; 4 bottle-sized grip wind-up; 5 release; 6 NEUTRAL IDLE STANCE (scale registration).
```

### Bastion

```
SHEET C — BASTION SIGNATURE MOVES.
ROW 1, FURNACE RUSH, an armored charge wreathed in heat (the game adds the burning trail): 1 bracing wind-up, greatsword held low across the body, a thin golden outline hugging the armour; 2 first charging stride, shoulder lowered; 3 second stride, plume streaming back; 4 third stride with small pixel flames licking off the greaves; 5 impact: shoulder and blade driving forward with a connected smear; 6 skidding stop, blade planted.
ROW 2, EARTHBREAKER and IRONCLAD REVERSAL: 1 greatsword raised high overhead; 2 blade slammed into the floor, knees bent, small stone chunks at the tip; 3 brace: sword planted point-down in front, both hands on the pommel, feet wide; 4 absorbing a blow, shoulders jolted, feet planted; 5 retaliation, ripping the sword up and around in a full circular sweep with a round connected smear; 6 recovery.
ROW 3, FAULT LINE (ultimate) and HURT RE-DRAW (replaces the unusable white-silhouette frame): 1 two-handed overhead lift; 2 hammering the blade into the ground, cracks at the tip; 3 held impact; 4 heavy flinch, armour rattling; 5 staggering back one step; 6 regaining footing.
ROW 4, WEAPON ITEMS (greatsword slung on the back; the game draws the item): 1 bat-sized grip wind-up; 2 swing impact with a smear; 3 follow-through; 4 bottle-sized grip wind-up; 5 release; 6 NEUTRAL IDLE STANCE (scale registration).
```

## 8. Sayfa S — Sora yenileme (zayıf olanlar)

```
SHEET S — SORA RE-DRAW OF THIN ANIMATIONS. Unarmed.
ROW 1, IDLE loop, 6 frames: breathing guard, fists up, feet planted, subtle scarf and topknot sway; frame 6 flows back into frame 1.
ROW 2 and the first two cells of ROW 3, RUN cycle, 8 frames: 1 right foot contact, 2 right foot down, 3 right passing, 4 right up, 5 left foot contact, 6 left foot down, 7 left passing, 8 left up. Forward lean, arms pumping, scarf streaming.
ROW 3, cells 3-6, JUMP: 3 crouch take-off, 4 rising with legs extended, 5 tucked apex, 6 falling with legs reaching down.
ROW 4, FLOWING PALM and KICK: 1 left palm strike with a short teal smear; 2 right palm strike; 3 double palm push with a bigger teal smear; 4 roundhouse kick at full extension with an ochre smear; 5 kick recovery; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (scale registration).
```

## 8b. Sayfa D — yeni mekaniklerin pozları (beş karakterde aynı düzen)

Takla, havada toparlanma, yanma, donma, içme ve eşya fırlatma artık oyunda var. Şimdilik geçici pozlarla oynuyorlar: takla ve toparlanmada zıplama karesi döndürülüyor, donmada acı karesi kullanılıyor. Eşyaları oyun kendisi çiziyor, bu yüzden bu sayfada eller boş kavrama pozunda olmalı.

```
SHEET D — NEW MECHANICS. Held items are drawn by the game: never draw a weapon, stone, crate or bottle; draw the hands in the grip pose with the item's space left empty.
ROW 1, ROLL and AIR RECOVERY: 1 dropping from a sprint into a tight tuck; 2 rolling ball on the back and shoulders; 3 rolling ball on the front; 4 coming out of the roll into a low crouch. 5 mid-air somersault, tucked and upside down; 6 opening out of the flip, legs reaching down to land.
ROW 2, FIRE, ICE and DRINK: 1 burning knockdown flight, body arched backward, a few small pixel flame tongues licking off the back and limbs (part of the sprite, orange and yellow, no glow); 2 lying on the back still smouldering with tiny flames; 3 frozen stiff mid-flinch, arms half raised (the game adds the ice block, draw only the body); 4 breaking out of ice, shoulders jerking, a few pale ice chips flying; 5 raising a bottle-sized empty grip to the mouth; 6 head tilted back, drinking.
ROW 3, HEAVY OBJECT (both hands gripping an invisible crate-sized object): 1 bending at the knees to lift it from the floor; 2 holding it high overhead, arms straight up; 3 slow heavy step with the load overhead; 4 the other foot forward, still overhead; 5 throwing it: torso lunging forward, arms snapping forward-down; 6 follow-through, bent forward, hands open.
ROW 4, LIGHT WEAPON: 1 quick short slash chamber with the hand in a knife grip; 2 short slash at full extension with a small connected smear; 3 running throw: sprinting lean, throwing arm snapped forward, hand open; 4 air throw: airborne, arm snapped forward and down; 5 walking with a bat-sized grip resting on the shoulder; 6 NEUTRAL IDLE STANCE copied exactly from Reference 1 frame 1 (scale registration).
```

## 9. Düzeltme prompt'ları

Arka plan düz pembe değilse (şeffaf, siyah, gölgeli, dama desenli):

```
Edit this exact spritesheet. Keep every character pixel, pose, position, scale and the 6x4 cell layout unchanged. Replace ALL background pixels, including the gaps between limbs, with flat #FF00FF. Remove any shadow, glow, floor, gradient or checkerboard. Change nothing else.
```

Izgara bozulduysa (figürler hücre sınırını aşıyor, bir hücrede iki figür var):

```
Redraw this sheet as exactly 6 columns x 4 rows of equal 256x256 cells on a 1536x1024 canvas. Exactly one figure per cell, each fully inside its own cell with padding; keep every pose, the order and the character design. Flat #FF00FF background.
```

Ölçek kaydıysa (bazı figürler daha büyük ya da küçük):

```
Make every figure exactly the same body scale as the neutral idle stance in the last cell (row 4, column 6), feet on the same ground line (y240 in each cell). Keep all poses, order, design and the flat #FF00FF background.
```
