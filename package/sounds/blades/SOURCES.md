# Where these sounds come from

The ten `.wav` files were copied byte for byte from
[github.com/Kaal31/benderthemes](https://github.com/Kaal31/benderthemes) (ThemeHub) at commit
`47299af520f3115e08e5e206eeedb510baa76ee8`, folder `bundle/sounds/DHT Verified MC360 Blades 1.7.2`.

- That folder's `SOURCES.txt` says they are the sounds of the MC360 2.1 skin, taken from a
  user-supplied `XBMC360.7z`. The pack's author field and ThemeHub credit Team Blackbolt.
- ThemeHub's `CREDITS.md` credits "MC360 Blades sounds" to Team Blackbolt. Separately, it lists
  "Xbox 360 dashboard sounds" as "Microsoft (extracted)".
- MC360 is a fan recreation skin for XBMC. Nobody working on this theme has checked whether any
  file is bit-identical to the audio in the console's firmware.

Each file's git blob id matches the one recorded at that commit (checked 2026-12-28). `pack.json` and
this file were written for this theme.

## Licence

No licence accompanies these files. That is fine for personal use, but whoever publishes a build that
contains them is redistributing them. The theme also runs without them: delete the `.wav` files and it
plays its own synthesised sounds (`src/audio/synth.ts`).

## Files

| File | md5 | Used for |
| --- | --- | --- |
| `cursor.wav` | `37cb6ec6a4e358024ca77226a566d72a` | moving the focus |
| `select.wav` | `15912b42635d148a286b8479e97b6538` | A button; toggles (quieter) |
| `back.wav` | `8d2a7b6507a820923ac50eb9a4020c81` | B button |
| `tier2_enter.wav` | `b7796352ee3453e0e9ceb72b76880ed2` | opening a deeper page |
| `guide_open.wav` | `1609af6a8530ff4c30005a936c6fad6b` | side panel opens |
| `guide_close.wav` | `d969b640b28a143d154bf97a50283d00` | side panel closes |
| `bladeslide_1.wav` | `51c60d04dd7f3a72db2fc73a9fd2bf6e` | sliding to blade 1 (and 5) |
| `bladeslide_2.wav` | `f1914cf5c1827d23fa69171abe14946c` | sliding to blade 2 |
| `bladeslide_3.wav` | `312a51124621202e09873f10fedc690a` | sliding to blade 3 |
| `bladeslide_4.wav` | `115b359c4df85d82c3dc34607ace3284` | sliding to blade 4 |

The source pack has no error sound, so that one is synthesised.

## Replacing or adding a sound

- **Same name:** overwrite the file, for example `cursor.wav`.
- **Another name or format** (`.wav`, `.ogg`, `.mp3`): put it in this folder and change the cue's `files` in
  `src/audio/cues.ts`, then rebuild. Its volume is `gain` in the same table.
- **Error sound:** add `error.wav`; it is picked up without any other change.
- A blade slide should have its "clunk" about 390 ms in, where the animation lands. Otherwise change
  `TIMING.blade` in `src/config/theme.ts` to match your file.
- ThemeHub's own screens use `pack.json` instead, so change the name there too.

Update the table above when you replace a file; `tests/audio.test.mjs` compares it with the folder.

## Alternatives

Public packs on DeckThemes, not included here:

- [Xbox 360 Blades](https://deckthemes.com/packs/view?themeId=c88e382d-a2cc-4f38-b963-403c0fac4b47) by squabbled
- [Xbox 360 Blades Dash UI](https://deckthemes.com/packs/view?themeId=06e79321-cc1f-42ac-a6ab-e2a800b0456c) by Helljumper
