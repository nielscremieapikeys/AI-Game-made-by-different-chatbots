#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import shutil
import tarfile
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path.cwd()
WORK = ROOT / ".archive-work"
VIBE_ZIP = WORK / "VIBE-cinematics.zip"
VIBE_DIR = WORK / "vibe"
GTAO_DIR = WORK / "gtao"
INTERIOR_DIR = WORK / "interiors"


def safe_destination(root: Path, raw_name: str) -> Path:
    member = PurePosixPath(raw_name)
    if member.is_absolute() or any(part in ("", ".", "..") for part in member.parts):
        raise ValueError(f"Unsafe archive path: {raw_name}")
    target = root.joinpath(*member.parts)
    if not target.resolve().is_relative_to(root.resolve()):
        raise ValueError(f"Archive path escapes extraction directory: {raw_name}")
    return target


def extract_zip(source: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(source) as archive:
        bad_member = archive.testzip()
        if bad_member:
            raise ValueError(f"ZIP CRC check failed for {bad_member} in {source.name}")
        for item in archive.infolist():
            target = safe_destination(destination, item.filename)
            if item.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(item) as src, target.open("wb") as dst:
                shutil.copyfileobj(src, dst)


def extract_tar(source: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    with tarfile.open(source, "r:*") as archive:
        for item in archive.getmembers():
            target = safe_destination(destination, item.name)
            if item.isdir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            if not item.isfile():
                continue
            stream = archive.extractfile(item)
            if stream is None:
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with stream, target.open("wb") as dst:
                shutil.copyfileobj(stream, dst)


def copy_tree(source: Path, destination: Path) -> None:
    if not source.is_dir():
        raise FileNotFoundError(source)
    shutil.copytree(source, destination, dirs_exist_ok=True)


def replace_once(source: str, old: str, new: str, label: str) -> str:
    count = source.count(old)
    if count != 1:
        raise RuntimeError(f"Expected exactly one {label} anchor, found {count}")
    return source.replace(old, new, 1)


def apply_loading_integration(vibe: Path) -> None:
    copy_tree(vibe / "public/assets/cinematic", ROOT / "public/assets/cinematic")
    copy_tree(vibe / "tools/cinematic", ROOT / "tools/cinematic")
    copy_tree(vibe / "docs/cinematic", ROOT / "docs/cinematic")
    (ROOT / "src/loading").mkdir(parents=True, exist_ok=True)
    shutil.copy2(vibe / "src/loading/cinematicTimeline.js", ROOT / "src/loading/cinematicTimeline.js")
    loading_screen = (vibe / "src/loading/loadingScreen.js").read_text(encoding="utf-8")
    loading_screen = replace_once(
        loading_screen,
        "    if (detail && event.name && (!screen.dataset.phase || screen.dataset.phase === 'cinematic')) {",
        "    if (detail && event.name) {",
        "cinematic scene label visibility",
    )
    (ROOT / "src/loading/loadingScreen.js").write_text(loading_screen, encoding="utf-8")
    shutil.copy2(vibe / "tests/cinematic-original.test.mjs", ROOT / "tests/cinematic-original.test.mjs")

    main_path = ROOT / "src/main.js"
    main_path.write_text("""import './styles/game.css';
import './styles/loading.css';
import { preloadModelPack } from './game/assets/modelBuffer.js';
import { preloadViceAssets } from './game/world/viceData.js';
import { createLoadingScreen } from './loading/loadingScreen.js';
import { startVideoCinematic } from './loading/videoCinematicPlayer.js';

const screen = createLoadingScreen();
let cinematic = null;

function report(progress, label, detail) {
  screen.update({ progress, phase: 'loading', label, detail });
}

async function boot() {
  report(0.02, 'Preparing the BAYSIDE cinematic', 'Seven original moving scenes are starting while the world is prepared.');

  try {
    cinematic = startVideoCinematic(document.querySelector('#cinematic'), {
      onSceneChange: (scene) => screen.scene(scene),
      onError: (error) => {
        console.warn('Cinematic video fallback:', error);
        screen.fallback('A cinematic clip could not be decoded. The loading screen is continuing.');
      },
    });
  } catch (error) {
    console.warn('Cinematic player unavailable:', error);
    screen.fallback();
  }

  try {
    report(0.08, 'Loading vehicle and world models', 'Preparing the shared model pack.');
    await preloadModelPack();

    report(0.36, 'Loading island and district data', 'Preparing building placement and world assets.');
    await preloadViceAssets();

    report(0.68, 'Starting the game engine', 'Initializing physics, world geometry, traffic and gameplay systems.');
    const { gameReady } = await import('./game/game/Game.js');

    report(0.82, 'Building the playable world', 'Finishing world setup and enabling the start menu.');
    await gameReady;

    report(1, 'Ready', 'BAYSIDE is ready.');
    screen.complete();
    cinematic?.dispose();
    cinematic = null;
  } catch (error) {
    console.error(error);
    screen.fail(error, () => globalThis.location.reload());
  }
}

void boot();
""", encoding="utf-8")

    html_path = ROOT / "index.html"
    html = html_path.read_text(encoding="utf-8")
    if 'id="loading-screen"' not in html:
        marker = '    <div id="ui"></div>\n'
        html = replace_once(
            html,
            marker,
            marker + """    <div id="cinematic" aria-hidden="true"></div>
    <div id="loading-screen" role="status" aria-live="polite">
      <div class="loading-brand">
        <span class="eyebrow">An original island cinematic</span>
        <h1>BAYSIDE</h1>
        <p>Unified Island · Real-time loading experience</p>
      </div>
      <div class="loading-footer">
        <div class="loading-meta">
          <span id="loading-phase">Preparing the cinematic</span>
          <span id="loading-percent">0%</span>
        </div>
        <div class="loading-track" aria-hidden="true"><span id="loading-progress"></span></div>
        <p id="loading-detail">Original motion scenes are starting while the island loads.</p>
        <button id="loading-retry" type="button" hidden>Retry startup</button>
      </div>
    </div>
""",
            "loading screen HTML insertion",
        )
    html_path.write_text(html, encoding="utf-8")


def apply_gtao_integration(gtao: Path) -> None:
    render_dir = ROOT / "src/game/render"
    render_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(gtao / "src/game/render/ambientOcclusion.js", render_dir / "ambientOcclusion.js")
    graphics_docs = ROOT / "docs/graphics"
    graphics_docs.mkdir(parents=True, exist_ok=True)
    shutil.copy2(gtao / "docs/graphics/BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md", graphics_docs / "BLACK_SQUARE_ARTIFACTS_INVESTIGATION.md")
    shutil.copy2(gtao / "gtao-horizon-fix.patch", graphics_docs / "gtao-horizon-fix.patch")
    ao_model = WORK / "aoModel.js"
    if not ao_model.is_file():
        raise FileNotFoundError("AO quality model was not fetched from the existing graphics branch")
    shutil.copy2(ao_model, render_dir / "aoModel.js")

    post_path = render_dir / "postprocessing.js"
    post = post_path.read_text(encoding="utf-8")
    if "import { AmbientOcclusionPass } from './ambientOcclusion.js';" not in post:
        post = replace_once(
            post,
            "import { __bsGfx } from '../game/visualExtras.js';",
            "import { __bsGfx } from '../game/visualExtras.js';\nimport { AmbientOcclusionPass } from './ambientOcclusion.js';",
            "GTAO import",
        )
    if "  DepthTexture," not in post:
        post = replace_once(post, "  Color,\n", "  Color,\n  DepthTexture,\n", "DepthTexture import")

    post = replace_once(
        post,
        "  dispose() {\n    (this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose());\n  }\n};",
        """  dispose() {
    for (const pass of this.passes) pass.dispose?.();
    this.passes.length = 0;
    this.renderTarget1.depthTexture?.dispose();
    this.renderTarget2.depthTexture?.dispose();
    (this.renderTarget1.dispose(), this.renderTarget2.dispose(), this.copyPass.dispose());
  }
};""",
        "composer resource cleanup",
    )

    class_anchor = "  composer = null;\n  quality = `high`;"
    if "  ao = null;" not in post:
        post = replace_once(post, class_anchor, "  composer = null;\n  ao = null;\n  quality = `high`;", "renderer AO state")

    pattern = re.compile(r"  setQuality\(e\) \{.*?\n  \}\n  resize\(\) \{", re.S)
    matches = list(pattern.finditer(post))
    if len(matches) != 1:
        raise RuntimeError(f"Expected one renderer setQuality method, found {len(matches)}")
    replacement = """  setQuality(e) {
    this.quality = [`low`, `medium`, `high`].includes(e) ? e : `high`;
    this.composer?.dispose();
    this.composer = null;
    this.ao = null;

    // Scene colour and depth are rendered once, then GTAO composites into the
    // ping-pong target before optional bloom and final output/tone mapping.
    const tier = this.quality;
    const target = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: tier === `low` ? 2 : 4,
    });
    const composer = new EffectComposer(this.gl, target);
    const ao = new AmbientOcclusionPass(this.camera, tier);
    ao.scene = this.scene;
    composer.addPass(new sO(this.scene, this.camera));
    composer.addPass(ao);
    if (tier === `high`) {
      composer.addPass(new UnrealBloomPass(new Vector2(innerWidth, innerHeight), 0.18, 0.35, 4.5));
    }
    composer.addPass(new oO());

    // Both composer buffers need independent depth textures because the
    // composer swaps targets after the GTAO pass.
    const depthA = new DepthTexture(1, 1);
    const depthB = new DepthTexture(1, 1);
    depthA.name = `sceneDepthA`;
    depthB.name = `sceneDepthB`;
    composer.renderTarget1.depthTexture = depthA;
    composer.renderTarget2.depthTexture = depthB;

    this.composer = composer;
    this.ao = ao;
    __bsGfx(this);
    this.resize();
  }
  aoDiagnostics() {
    return this.ao
      ? { ...this.ao.diagnostics(), composer: !!this.composer }
      : { enabled: false, technique: `GTAO`, quality: this.quality, composer: !!this.composer };
  }
  resize() {"""
    post = post[:matches[0].start()] + replacement + post[matches[0].end():]
    post_path.write_text(post, encoding="utf-8")


def apply_interiors(interiors: Path) -> None:
    destination = ROOT / "src/game/interiors"
    destination.mkdir(parents=True, exist_ok=True)
    architecture = (interiors / "single_zip/architecture.ts").read_text(encoding="utf-8")
    architecture = replace_once(
        architecture,
        "export function generateAllInteriors(viceJsonPath: string = 'public/assets/cybercab/vice.json'): BuildingInterior[] {\n  const buildings = loadBuildingData(viceJsonPath);",
        "export function generateAllInteriors(viceJsonData: any): BuildingInterior[] {\n  const buildings = loadBuildingData(viceJsonData);",
        "interior generator input contract",
    )
    (destination / "architecture.ts").write_text(architecture, encoding="utf-8")
    shutil.copy2(interiors / "single_zip/integration.ts", destination / "integration.ts")


def apply_game_ready_export() -> None:
    game_path = ROOT / "src/game/game/Game.js"
    game = game_path.read_text(encoding="utf-8")
    old = "gameApp.start().then("
    new = "export const gameReady = gameApp.start();\ngameReady.then("
    game = replace_once(game, old, new, "gameReady promise export")
    game_path.write_text(game, encoding="utf-8")


def main() -> None:
    for folder in (VIBE_DIR, GTAO_DIR, INTERIOR_DIR):
        if folder.exists():
            shutil.rmtree(folder)
    WORK.mkdir(exist_ok=True)

    # Reassemble the 2-part VIBE archive exactly as committed on main.
    with (ROOT / "archive/VIBE-cinematics.zip.part001").open("rb") as first, (ROOT / "archive/VIBE-cinematics.zip.part002").open("rb") as second, VIBE_ZIP.open("wb") as merged:
        shutil.copyfileobj(first, merged)
        shutil.copyfileobj(second, merged)
    extract_zip(VIBE_ZIP, VIBE_DIR)
    extract_zip(ROOT / "archive/gtao-horizon-fix.zip", GTAO_DIR)
    extract_tar(ROOT / "archive/single_interiors.zip", INTERIOR_DIR)

    # Sanity-check the actual video payloads before copying them into public assets.
    media_files = list((VIBE_DIR / "public/assets/cinematic").glob("*.mp4"))
    webm_files = list((VIBE_DIR / "public/assets/cinematic").glob("*.webm"))
    poster_files = list((VIBE_DIR / "public/assets/cinematic").glob("*.jpg"))
    if not (len(media_files) == len(webm_files) == len(poster_files) == 7):
        raise RuntimeError("The VIBE archive must contain 7 MP4s, 7 WebMs and 7 poster images")
    if not (VIBE_DIR / "src/loading/cinematicTimeline.js").is_file():
        raise FileNotFoundError("Cinematic timeline missing from VIBE archive")
    if b"cosH0, -cosH0" not in (GTAO_DIR / "src/game/render/ambientOcclusion.js").read_bytes():
        raise RuntimeError("GTAO horizon correction is missing from the archived shader")

    apply_loading_integration(VIBE_DIR)
    apply_gtao_integration(GTAO_DIR)
    apply_interiors(INTERIOR_DIR)
    apply_game_ready_export()

    # Retain source provenance and make the architectural limitation explicit.
    report = {
        "cinematicScenes": len(media_files),
        "mp4Files": len(media_files),
        "webmFiles": len(webm_files),
        "posterFiles": len(poster_files),
        "gtaoFixVerified": True,
        "interiorSourceFiles": ["architecture.ts", "integration.ts"],
        "interiorRendererIntegrated": False,
        "productionBranchTouched": False,
    }
    (ROOT / "docs/integration/archive-integration-manifest.json").parent.mkdir(parents=True, exist_ok=True)
    (ROOT / "docs/integration/archive-integration-manifest.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    shutil.rmtree(WORK)
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
