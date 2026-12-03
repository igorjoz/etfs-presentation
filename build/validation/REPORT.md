# Final visual and narrative upgrade

The main route uses 21 slides across three acts. It allocates three minutes to each act and reserves one minute for discussion. The 22-slide appendix and numerical labs are available through the existing controls and deep links. The opening waits for a Buy click or the first use of an advance key.

| Area | Verification |
|---|---|
| Math and data | 41 tests passed. Coverage includes the complete inventory of positive-weight VOO equities, dollar exposure, ICI’s dated observations and rounding, fees, diversification and the preserved numerical models. |
| Playback | 25 offline browser checks passed, including font rendering, the opening trigger, navigation, fullscreen, progress and author credit. |
| Interactions | 157 checks passed. They cover treemap areas, direct tile selection, the investment amount, backward navigation, offline labs, keyboard and touch, and reduced motion. |
| Layout | 127 browser frames sampled across the main slides and appendix. All measured text stayed inside the safe area without overlapping. Checked 1920×1080, 1600×900, 1366×768 and 1280×720. |
| Portrait | Checks at 390×844 and 820×1180, plus touch selection of a VOO holding and independent checks of all main slides. |
| PDF | 43 landscape pages, 15 original publication links, embedded Montserrat and an exact author credit on each page. The title and the holdings page were rasterized for visual inspection. |
| Video | H.264 at 1920×1080 and 30 fps. The 600-second video and eight chapter clips are checked by the export validator. |

The initial review preserved desktop and portrait screenshots. In the revised deck, the title statistic has more space, the two title lines fit cleanly, and the same tiles travel into the weighted treemap. Dark intervals between outgoing and incoming headlines keep text from crossing over the moving tiles. The holding selector remains available on touchscreens and when several tiles are too small to tap individually.

Security weights were checked across two extracts of the same N-PORT filing. The formatted SEC report was accessible, while the raw SEC XML download returned HTTP 403. The map shows 503 positive-weight equity lines and one calculated residual. The source notes explain the exclusions, data provenance and why security-level sectors are omitted. No public URL was configured, so the deck uses its offline Explore entry on the closing slide.

Browser coverage used Chromium, with device and touch emulation for the phone layouts. The timing comes from the timeline and a 961-word speaking script. Physical phones, classroom projection and a live read-through remain unverified.

[Desktop slide overview](desktop-slides.jpg) · [Portrait treemap](portrait-compress-390.png) · [Mobile tile selection](explore-exposure-selection-390.png) · [PDF title](final-pdf-02.png) · [PDF treemap](final-pdf-03.png)

[Buy to title](transition-video-buy-to-title.png) · [Title to treemap](transition-video-title-to-voo.png) · [Test output](tests.txt) · [Browser checks](browser.json) · [Interaction checks](interactions.json) · [Export results](exports.json) · [Manifest](../../dist/manifest.json)
