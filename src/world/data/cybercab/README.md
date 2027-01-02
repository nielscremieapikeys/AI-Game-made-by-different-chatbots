# Cybercab world literals

These files are static data extracted from archive/Cybercab-Robotaxi-v0.54.0-production.zip!/assets/index-ZQQV1x2t.js.

The extraction script parses the source with the TypeScript compiler AST. It accepts literal arrays, objects, strings, numbers, booleans and null, plus `JSON.parse` calls whose argument is a static string literal. It does not execute the bundled application.

The source world declares right-handed metre units with +X right, +Y up and +Z forward. No coordinate conversion is applied in these data files. World, vehicle and model transforms must be implemented explicitly and tested before rendering or simulation.

Regenerate the files after extracting the Cybercab production archive:

    Expand-Archive -LiteralPath .\archive\Cybercab-Robotaxi-v0.54.0-production.zip -DestinationPath .\tmp\cybercab-v054 -Force
    npm run extract:cybercab-world -- --bundle .\tmp\cybercab-v054\assets\index-ZQQV1x2t.js --out .\src\world\data\cybercab

manifest.json records the source variables and bundle line positions. The two Cybercab ZIPs share the same normalised runtime payload, so the production bundle is used as the extraction source of record.

The `curb-pickup-zones.json` file is the statically extracted `ob` dataset from the source bundle. It contains twelve explicit legal curb pickup/drop-off areas, each with a curb polyline, matching sidewalk/wait polyline, heading and road ID. The AST extractor writes this file as part of the normal `extract:cybercab-world` command; the bundled JavaScript is never executed.
