# BAYSIDE — Onderzoek naar kleine zwarte vierkante artefacten

- **Onderzochte commit:** `ab50a3d5e75a17d72fda23547a7e6f0267e20f22` (`integrations/module-13-weather`)
- **Basiscommit vóór Module 13:** `a92124e`
- **Experimentele branch:** `investigation/black-square-artifacts` (gemaakt vanaf `ab50a3d`)
- **Datum:** 1 januari 2027
- **Status:** oorzaak bewezen; fix toegepast op `main` in commit `2871720` en aanwezig in de geconsolideerde `main` (`a658f9e`, 2027-01-02). De onderzoeksbranch en PR #9 zijn op 2027-01-02 verwijderd/gesloten.

## Conclusie

De zwarte blokjes/weefpatronen komen uit de **GTAO ambient-occlusion pass**. De exacte fout staat in `src/game/render/ambientOcclusion.js` in `AO_FRAGMENT`:

```glsl
float cosH0 = dot(V, cross(projN, sliceBitangent));
vec2 cosH = vec2(cosH0);          // regel 121: beide horizonnen krijgen dezelfde startwaarde
```

De tweede horizon moet de tegenovergestelde startwaarde krijgen:

```glsl
vec2 cosH = vec2(cosH0, -cosH0);
```

Door de dubbele initialisatie is de AO-berekening op schuine vlakken (vloer, plafond, loper in perspectief) systematisch te donker en afhankelijk van de per-pixel IGN-jitter. Die jitter heeft een periode van ongeveer 4 pixels en maakt daardoor een regelmatig diagonaal ditherpatroon. De bestaande denoise en upsample kunnen dat patroon niet wegnemen, omdat de fout al in de raw AO-buffer zit.

Dit is een **bestaand probleem sinds Graphics Module 5**. Module 13 veroorzaakt het niet: dezelfde fout staat al in `a92124e` en dezelfde blokjes verschijnen op de hotel-loper en tegelvloer zonder Module 13.

---

## 1. Analyse van de screenshot

### Wat zichtbaar is

De opdracht bevatte twee uitsneden:

1. Een bordeauxrood textielvlak (de loper in de hotel-lobby) met een fijn, regelmatig patroon van donkere puntjes/kleine vierkantjes, in diagonale rijen en kolommen, over het hele vlak verdeeld.
2. Een grijs-beige tegelvlak (de lobbyvloer) met een dicht, regelmatig dither-/weefpatroon van afwisselend lichte en donkere puntjes.

De patronen zijn **regelmatig en schermruimtegebonden**: ze lopen door over de procedurale textuur heen en verschijnen ook op volledig vlakke, onbelichte oppervlakken. Ze zien er niet uit als willekeurige ruis, en ook niet als JPEG-blokken van 8×8 pixels.

### Belangrijke beperking

De oorspronkelijke screenshotbestanden zijn niet als los bestand in de werkmap of repository aangetroffen. De bijlagen konden daarom alleen visueel via de chat worden beoordeeld; een numerieke pixelanalyse op de originele bestanden was niet mogelijk. Om die reden is dezelfde scène (hotel-lobby, rode loper en tegelvloer) opnieuw gerenderd en zijn daarop de pixelanalyses en readbacks uitgevoerd. De visuele overeenkomst tussen de bijlagen en de eigen opnamen is sterk: dezelfde diagonale puntjes op de loper en hetzelfde ditherpatroon op de vloer.

### Uitsluiting van andere categorieën op basis van patroon en bron

| Categorie | Beoordeling |
|---|---|
| JPEG-/videocompressie | Onwaarschijnlijk. De opdracht is een PNG-schermafbeelding met Windows Knipprogrammer en het patroon is een regelmatig pixelraster, geen 8×8 DCT-blokken. |
| Textuur- of mipmapartefact | Uitgesloten. De vloer en loper zijn vlakke oppervlakken; het patroon verdwijnt volledig als alleen de AO-pass wordt uitgeschakeld, terwijl texturen en filtering gelijk blijven. |
| Shadow mapping | Uitgesloten als oorzaak van dit raster. De AO-pass gebruikt uitsluitend de dieptebuffer en reconstructert normalen; de fout is reproduceerbaar op een geïsoleerde kamer zonder schaduwen. |
| Shader precision / quantization | Niet de oorsprong. De fout blijft exact gelijk bij MSAA 4× versus 0× en bij verschillende dieptetextuurformaten in de geïsoleerde test. |
| Procedural noise/hash (inclusief `wetHash`/`wetNoise` van Module 13) | Uitgesloten als oorzaak. De fout treedt op zonder Module 13 en verdwijnt bij het uitschakelen van AO; de IGN-functie in de AO-shader levert wel het *patroon*, maar alleen omdat de verkeerde horizoninitialisatie de jitter versterkt. |
| Render-targetformaat (HalfFloat, MSAA, DepthTexture) | Uitgesloten als oorzaak. Dezelfde targets en dieptebuffers blijven actief wanneer AO wordt uitgeschakeld, en dan is het beeld schoon. |

---

## 2. Waarschijnlijke oorzaak (bewezen)

**Bestand:** `src/game/render/ambientOcclusion.js`
**Functie/shader:** `AO_FRAGMENT`, binnen `AmbientOcclusionPass` (GTAO, Graphics Module 5)
**Bewezen fout:** regel 121, `vec2 cosH = vec2(cosH0);`

### Waarom deze code het artefact veroorzaakt

GTAO integreert per pixel occlusie over een aantal richtingen (“slices”). Per slice worden twee horizonnen bijgehouden: één aan elke zijde van de normaal, in `cosH.x` en `cosH.y`. De code berekent eerst:

```glsl
float angleN = (nSin >= 0.0 ? 1.0 : -1.0) * acos(nCos);
float cosH0 = dot(V, cross(projN, sliceBitangent));
vec2 cosH = vec2(cosH0);
```

`cosH0` is de startwaarde voor de ene tangenthorizon. De andere tangenthorizon wijst de tegenovergestelde kant op en hoort dus `-cosH0` te zijn. De Three.js-referentie (`examples/jsm/shaders/GTAOShader.js`) doet dat ook expliciet met twee tegengestelde waarden. Door beide componenten gelijk te initialiseren:

- krijgt de tweede horizon een onmogelijke beginwaarde wanneer het vlak schuin ten opzichte van de camera staat (`N·V < 1`, dus `sin(angleN) ≠ 0`), zoals vloer en plafond in perspectief;
- kan `max(cosH.y, sH)` daardoor nooit de juiste lagere horizon bereiken;
- wordt de AO te laag (donkerder) en afhankelijk van de hoek tussen normaal en kijkrichting;
- wordt het resultaat afhankelijk van de per-pixel rotatie `rot = 6.2831853 * ign(gl_FragCoord.xy + ...)` en `stepJitter`. IGN is een interleaved gradient noise met een vaste periode van ongeveer 4 pixels. Daardoor slaat de fout om in een regelmatig diagonaal ditherpatroon in de raw AO-buffer;
- valt de fout weg op vlakken die precies frontaal worden bekeken (`cosH0 ≈ 0`), wat verklaart waarom sommige wanden schoon lijken en vloer, plafond en loper niet.

De fout wordt zichtbaar in de uiteindelijke compositie omdat de AO-pass vóór bloom/output draait en het resultaat met de scène vermenigvuldigt:

```glsl
// AO_FRAGMENT, regels 160-165
float hPos = acos(clamp(cosH.y, -1.0, 1.0));
float hNeg = -acos(clamp(cosH.x, -1.0, 1.0));
float termPos = -cos(2.0 * hPos - angleN) + nCos + 2.0 * hPos * nSin;
float termNeg = -cos(2.0 * hNeg - angleN) + nCos + 2.0 * hNeg * nSin;
```

### Waarom denoise het niet oplost

- `DENOISE_FRAGMENT` (regels 173-213) is een depth-aware bilaterale filter. Die middelt de fout deels uit, maar behoudt het ruimtelijke patroon.
- `COMPOSITE_FRAGMENT` (regels 215-273) doet depth-aware bilineaire upsampling en vermenigvuldigt de scène met AO. De fout zit al vóór deze stap in `aoTargets[0]` (raw AO).

### Meetbewijs in de raw buffer

Readback met `gl.readRenderTargetPixels` op de hotel-lobby (320×180, quality `high`):

| Buffer | Gemiddelde AO | Pixels met AO < 0,01 |
|---|---:|---:|
| Raw AO (`aoTargets[0]`) | 0,5564 | 860 |
| Denoised AO (`aoTargets[1]`) | 0,5561 | 60 |

De raw AO is al fout, met een zichtbaar diagonaal patroon op vlakke plafond- en vloerdelen; de denoise verandert het gemiddelde vrijwel niet. De raw en denoised dumps staan in `.experiments/out/ab50a3d-hotel-baseline-ao-raw.png` en `...-ao-denoised.png`.

---

## 3. Exacte betrokken bestanden en code

### Primaire oorzaak

- `src/game/render/ambientOcclusion.js`
  - `AO_FRAGMENT` regels 37-171
  - IGN-jitter: regels 53-55, 96 en 100
  - horizoninitialisatie: regels 114-121 (fout op regel 121)
  - horizonupdates: regels 139 en 154
  - AO-integratie: regels 160-170
  - `DENOISE_FRAGMENT`: regels 173-213
  - `COMPOSITE_FRAGMENT`: regels 215-273
  - `AmbientOcclusionPass`: vanaf regel 291; uitvoering van de passes rond regel 487

Exacte verdachte code:

```glsl
// src/game/render/ambientOcclusion.js, regels 119-121
float angleN = (nSin >= 0.0 ? 1.0 : -1.0) * acos(nCos);
float cosH0 = dot(V, cross(projN, sliceBitangent));
vec2 cosH = vec2(cosH0);
```

### Ondersteunende code

- `src/game/render/aoModel.js`
  - kwaliteitspresets `low`, `medium`, `high` (regels 10-56); alle drie gebruiken dezelfde `AO_FRAGMENT`, alleen `resolutionScale`, `directions`, `steps`, `denoisePasses` en radii verschillen.
- `src/game/render/postprocessing.js`
  - compositierender target met `HalfFloatType` en MSAA `samples` (regels 734-735);
  - `AmbientOcclusionPass` toevoegen aan de composer (regels 737-742);
  - `DepthTexture` op beide buffers (regels 751-752).
- `src/game/render/weather.js` (Module 13)
  - `wetten()` met `wetHash`/`wetNoise` en de natte-materialen-shader;
  - regen, reflecties en `uFogDensity`;
  - deze code raakt `AO_FRAGMENT` niet.
- `src/game/render/ambientOcclusion.js` wijziging in Module 13 (bewezen door diff `a92124e..ab50a3d`): alleen `uFogDensity` in `COMPOSITE_FRAGMENT` en het doorgeven van `scene.fog.density` (regels 228, 268-270, 484). De horizoninitialisatie op regel 121 is in Module 13 niet aangepast.

---

## 4. Reproduceerstappen

Alle experimenten zijn uitgevoerd in aparte kopieën onder `.experiments/`; de echte bronbestanden zijn niet gewijzigd. Alleen in de experimentkopieën is een debug-handle `window.__game = gameApp` toegevoegd om scene-state en AO-targets uit te lezen.

### Omgeving

- Headless Chromium via Playwright `1.58.2`
- Renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))`, dus **softwarematige Vulkan-rendering**, geen echte GPU
- Viewport: 320×180 en 480×270, `deviceScaleFactor: 1`
- Node.js-scripts:
  - `tools/investigation/scene-capture.cjs` — volledige app, hotel-lobby, varianten `baseline`, `ao_off`, optioneel `DUMP_AO=1` en `DENOISE_PASSES`
  - `tools/investigation/minimal-ao.cjs` — geïsoleerde WebGL-testkamer met exact dezelfde AO-shaders, readback van raw/denoised/composite/depth
  - `tools/investigation/crop.cjs` — PNG-crops en pixelstatistieken

### Stappen

1. Maak een aparte kopie van `ab50a3d` (en voor de basiscontrole van `a92124e`), bouw de app met `npm run build` en voeg alleen de debug-handle toe.
2. Start een statische server op de gebouwde `dist` en open de app met Playwright/Chromium onder SwiftShader.
3. Ga naar de hotel-lobby (`enterViceInterior('hotel-lobby')`), zet kwaliteit op `high`, tijd op 13:00 en weer op `clear`; roep `present(0, 1, false)` en `debugApi().renderSky()` aan.
4. Leg vast met `window.bayside.snapshot()` (PNG) voor de varianten `baseline` en `ao_off` (`g.renderer.ao.enabled = false`).
5. Lees voor `DUMP_AO=1` de AO-render targets uit met `gl.readRenderTargetPixels` en schrijf de half-float waarden als PNG.
6. Herhaal dit met de experimentele patch `vec2 cosH = vec2(cosH0, -cosH0);` in een aparte kopie (`.experiments/ab50a3d-fixed`).
7. Herhaal de scene-capture op basiscommit `a92124e` zonder Module 13 (`.experiments/a92124e`), clear weather, hotel-lobby.
8. Draai de geïsoleerde testkamer met de originele shader en de gepatchte shader voor de presets `low`, `medium` en `high`, plus de controles MSAA/diepteformaat.

Voorbeeldcommando’s (vanuit de werkmap):

```bash
LIB="$PWD/.syslibs/root/usr/lib/x86_64-linux-gnu:$PWD/.syslibs/root/lib/x86_64-linux-gnu"
LD_LIBRARY_PATH="$LIB" EXP=.experiments/ab50a3d OUT=.experiments/out \
  SCENE=hotel VARIANTS=baseline,ao_off W=320 H=180 PREFIX=ab50a3d \
  node tools/investigation/scene-capture.cjs

LD_LIBRARY_PATH="$LIB" W=640 H=360 \
  CONFIGS='[{"name":"orig-high","shader":"original","quality":"high","denoisePasses":1},{"name":"fixed-high","shader":"fixed","quality":"high","denoisePasses":1}]' \
  node tools/investigation/minimal-ao.cjs
```

---

## 5. Resultaten van de gecontroleerde experimenten

Elke test veranderde één variabele tegelijk.

### 5.1 Volledige app, hotel-lobby, 320×180, quality `high`, clear

| Variant | AO | Resultaat |
|---|---|---|
| `ab50a3d` baseline | aan | Duidelijk donkerdere loper en vloer met regelmatig diagonale puntjes/weefpatroon. Gemiddelde helderheid (luma) in vaste crops: loper 41,9; vloer 129,9. |
| `ab50a3d` `ao_off` | uit | Schoon beeld; geen patroon. Lopers en vloer weer helder. |
| `a92124e` baseline (zonder Module 13) | aan | Exact hetzelfde patroon en dezelfde donkere loper/vloer. |
| `ab50a3d` + fix | aan | Schoon beeld; geen patroon meer. Loper 55,3; vloer 159,1. Nog steeds zachte, geometrische contact-AO rond voeten en randen. |
| `ab50a3d` + fix, `ao_off` | uit | Loper 68,1; vloer 174,7. Het verschil met de fix is de overgebleven, gewenste contact-AO. |

Vaststellingen:

- **Eerste stap waarin het patroon verschijnt:** de raw AO-output (`aoTargets[0]`). De fout is al aanwezig vóór denoise, compositing, bloom en output.
- **AO uitschakelen** verwijdert het patroon volledig, terwijl de scene-, depth-, MSAA-, bloom- en outputpaden identiek blijven.
- **Fix** verwijdert het patroon in de volledige app en laat de bedoelde contact-AO intact.

### 5.2 Geïsoleerde testkamer (640×360, `denoisePasses: 1`)

Raw AO-gemiddelde op vlakke, onoccludeerde lucht/plafond en linker vloer:

| Preset | Origineel plafond / vloer | Met fix plafond / vloer |
|---|---|---|
| `low` (320×180, 2 dir × 4 steps) | 0,584 / 0,444 | 0,975 / 0,858 |
| `medium` (480×270, 3 dir × 5 steps) | 0,536 / 0,497 | 0,850 / 0,942 |
| `high` (640×360, 4 dir × 6 steps) | 0,533 / 0,490 | 0,901 / 0,957 |

Een vlak oppervlak zonder occluders hoort raw AO ≈ 1,0 te hebben. De originele shader geeft op alle drie de kwaliteitsniveaus ≈ 0,44-0,58 met sterke ruis. De gepatchte shader komt op ≈ 0,85-0,98 en verwijdert het ditherpatroon. De volledige waarden en ook de denoised/composite-metingen staan in `.experiments/out/minimal-ao-results.json`.

### 5.3 Overige controles

- **MSAA 4× versus 0×** en **dieptetextuur `UnsignedInt`** in de geïsoleerde test gaven vrijwel dezelfde raw AO-waarden; MSAA of het diepteformaat is niet de oorzaak.
- **Denoise en composite:** raw AO was al fout (gemiddelde 0,5564); denoise veranderde dat naar 0,5561 en verlaagde alleen het aantal bijna-nul-pixels (860 → 60). Het patroon blijft in de denoised dump zichtbaar. De fout ontstaat dus in `AO_FRAGMENT`, niet in de denoise of upsample.
- **Module 13-basiscontrole:** het volledige beeld van `ab50a3d` en `a92124e` verschilt gemiddeld 2,72/255 per kanaal in clear weather (kleine verschillen in lucht/atmosfeer), maar het AO-patroon op loper en vloer is identiek. De crops van beide commits tonen dezelfde diagonale puntjes.
- **Bestaande projectdocumentatie:** `docs/graphics/WEATHER.md` vermeldt al vóór dit onderzoek: “Pre-existing, not changed: the Module 5 occlusion pass strongly darkens flat ground in SwiftShader, also in clear weather on the base commit. Not checked on a real GPU.” Dat klopt met de hier gevonden shaderfout.

### Beeldbestanden

- Origineel `ab50a3d`: [volledig beeld](../../.experiments/out/ab50a3d-hotel-baseline.png), [loper-crop](../../.experiments/out/cmp-orig-runner.png), [vloer-crop](../../.experiments/out/cmp-orig-floor.png)
- Basis `a92124e`: [volledig beeld](../../.experiments/out/a92124e-hotel-baseline.png), [loper-crop](../../.experiments/out/cmp-base-runner.png), [vloer-crop](../../.experiments/out/cmp-base-floor.png)
- AO uit: [AO uit](../../.experiments/out/ab50a3d-hotel-ao_off.png)
- Met fix: [volledig beeld 320×180](../../.experiments/out/fixed320-hotel-baseline.png), [loper-crop](../../.experiments/out/cmp-fixed320-runner.png), [vloer-crop](../../.experiments/out/cmp-fixed320-floor.png), [fix met AO uit](../../.experiments/out/fixed320-hotel-ao_off.png)
- Raw AO-dump: [raw](../../.experiments/out/ab50a3d-hotel-baseline-ao-raw.png), [denoised](../../.experiments/out/ab50a3d-hotel-baseline-ao-denoised.png)
- Geïsoleerde test: `.experiments/out/minimal-orig-*.png`, `.experiments/out/minimal-fixed-*.png`, `.experiments/out/minimal-ao-results.json`

---

## 6. Is Module 13 verantwoordelijk?

**Nee. Het is een bestaand probleem dat Module 13 niet heeft veroorzaakt.**

Bewijs:

1. `git show a92124e:src/game/render/ambientOcclusion.js` bevat dezelfde fout op regel 121: `vec2 cosH = vec2(cosH0);`.
2. De capture op `a92124e` (zonder Module 13) toont exact dezelfde blokjes op de hotel-loper en vloer als `ab50a3d`.
3. De Module 13-diff in `ambientOcclusion.js` voegt alleen `uFogDensity` toe aan `COMPOSITE_FRAGMENT`; de raw AO-berekening en de horizoninitialisatie zijn niet gewijzigd.
4. Met AO uit is het beeld onder Module 13 schoon, inclusief alle weather- en output-shaders.

Module 13 kan de zichtbaarheid hooguit beïnvloeden: in regen of mist wordt de AO in de composite verder uitgevoerd met `farFade *= exp(-fogDepth * fogDepth)`, en natte materialen zijn donkerder. Dat verandert de mate waarin de fout opvalt, niet de oorzaak. In clear weather is het patroon al aanwezig.

---

## 7. Beste minimale oplossing

Eén regel in `src/game/render/ambientOcclusion.js`, in `AO_FRAGMENT` binnen `AmbientOcclusionPass`:

```diff
-    vec2 cosH = vec2(cosH0);
+    vec2 cosH = vec2(cosH0, -cosH0);
```

Waarom dit de beste minimale oplossing is:

- het herstelt de wiskundige beginvoorwaarde voor de tweede horizon, in overeenstemming met de Three.js GTAO-referentie;
- er zijn geen shaders verwijderd, vervangen of extra passes toegevoegd;
- de kosten en het render-targetformaat blijven gelijk;
- in de geïsoleerde test en de hotel-lobby verdwijnt het patroon en blijft de bedoelde contact-AO behouden;
- de fix is toegepast op `main` (commit `2871720`); `src/game/render/ambientOcclusion.js` bevat op de geconsolideerde `main` (`a658f9e`) de regel `vec2 cosH = vec2(cosH0, -cosH0);` en de geconsolideerde `main` slaagt voor alle 232 tests en de build. De oude onderzoekscontext (`graphics/aaa-development`, PR #9) is historisch.

---

## 8. Resterende onzekerheden

1. **Geen echte GPU beschikbaar.** Alle browsertests draaiden op SwiftShader (ANGLE/Vulkan, softwarematig). De fout zit in de GLSL-logica en is daarmee renderer-onafhankelijk, maar de exacte zichtbaarheid op de Windows-GPU van de gebruiker (ANGLE/D3D11) is niet in deze omgeving bevestigd.
2. **Originele screenshotbestanden ontbraken.** De bijlagen konden alleen visueel worden bekeken; exacte pixelgrootte, kleurwaarden en periodiciteit op de oorspronkelijke PNG’s zijn niet gemeten. De pixelanalyses zijn uitgevoerd op de reproduceerde scènes.
3. **Kleur- en weergaveverschillen per GPU.** Half-float AO, MSAA-resolve en sRGB-output kunnen per driver kleine verschillen geven in de sterkte van het patroon; de oorzaak en de fix zijn daarvan onafhankelijk.
4. **Zichtbaarheid onder Module 13-weer.** In regen/mist kan de extra fog-fade in de composite de AO verzwakken, waardoor de blokjes minder opvallen. Dat is geen oplossing van de fout.

---

## 9. Hypothesenoverzicht

| Hypothese | Bestand / functie | Exacte verdachte code | Test | Resultaat | Status |
|---|---|---|---|---|---|
| GTAO initialiseert beide horizonnen gelijk | `ambientOcclusion.js`, `AO_FRAGMENT` | `vec2 cosH = vec2(cosH0);` | Raw AO-readback, geïsoleerde kamer, patch naar `vec2(cosH0, -cosH0)` | Origineel 0,44-0,58 op vlakke vlakken; fix 0,85-0,98; patroon weg in hotel | **Bewezen oorzaak** |
| Denoise/upsample veroorzaakt patroon | `ambientOcclusion.js`, `DENOISE_FRAGMENT` / `COMPOSITE_FRAGMENT` | 8-taps bilaterale filter en depth-aware bilineaire upsample | Raw buffer vóór denoise bekeken; denoise aan/uit | Raw AO heeft patroon al; denoise gem. 0,5564 → 0,5561 | Uitgesloten als oorsprong |
| MSAA / DepthTexture / HalfFloat-target | `postprocessing.js`, `ambientOcclusion.js` | `HalfFloatType`, `DepthTexture`, `samples` | MSAA 4× vs 0×, diepteformaat, AO uit terwijl targets actief blijven | Vrijwel identieke raw AO; AO uit is schoon | Uitgesloten |
| Module 13 weather-hash/reflecties/fog | `weather.js`, `wetten()` | `wetHash`/`wetNoise`, planar reflection, `uFogDensity` | Capture basiscommit `a92124e`; diff; AO uit | Zelfde patroon zonder Module 13; AO uit schoon | Uitgesloten als oorzaak; kan zichtbaarheid beïnvloeden |
| Textuur/filtering/mipmap of shadow map | procedurale materialen / schaduwcode | — | AO uit en geïsoleerde kamer zonder texturen/schaduwen | Patroon verdwijnt met AO uit en ontstaat in kale testkamer | Uitgesloten |
| JPEG/compressie | screenshot | — | Visuele patroonanalyse, PNG-omgeving | Regelmatig pixelraster, geen 8×8-blokken; patroon in raw AO-buffer | Uitgesloten |
