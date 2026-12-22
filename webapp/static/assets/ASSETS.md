# Automotive images

## Additional section photographs

Generated with the built-in imagegen tool and saved beside this file. Each asset
is consumed by its corresponding section, rather than repeating one photograph
through the entire interface.

- `garage-collection.png` — final generation prompt: Photorealistic premium automotive editorial photograph for a dark silver black campus parking web app. Wide landscape composition: three distinct unbranded silver graphite and pearl white cars parked neatly in a contemporary aboveground university parking deck at blue hour, side/front three quarter views, architectural concrete, precise white line markings, soft platinum reflections, sophisticated black gray palette. Cars on right half; left half uncluttered darker architecture for UI text overlay. No text, no logos, no watermarks. Clearly different from a rear sedan underground garage photograph.
- `payment-detail.png` — final generation prompt: Photorealistic luxury automotive still life for a silver black parking payments dashboard. Wide landscape closeup of an unbranded brushed titanium bank card and a smartphone with blank black screen on dark leather car center console, silver steering wheel blurred behind, tasteful white light reflections, premium graphite black platinum palette, shallow depth of field. Objects grouped on right, dark negative space on left for UI text. No text, no numbers, no logo, no watermark. No visible payment provider branding.
- `campus-arrival.png` — final generation prompt: Photorealistic premium university arrival photograph, wide landscape. A pearl white modern unbranded electric car front three quarter view approaching an elegant contemporary campus entrance barrier, limestone academic buildings, landscaping, a few distant walking students, cinematic overcast daylight with silver gray black restrained palette, realistic beautiful materials. Composition main car on right side and uncluttered dark shaded architecture left for overlay. No text, logos or watermarks. Distinct outdoor campus setting, not an underground garage.


Generated with the built-in **imagegen** tool for this project. The supplied
ParkNova screenshot was a composition and material reference; it was not copied
into the application. Both generated production assets are saved in this folder.

- `silver-garage.png` — photographic hero, background and icon-tile material.
- `scan-car-example.png` — clearly labeled generated example photograph. Its
  visible `ABC123` plate is actually recognized by local OCR. The application
  never substitutes that string for recognition output.

## Final generation prompts

### silver-garage.png

Create a photorealistic ultra-wide cinematic website hero background, 1792x1024
landscape composition. A luxurious modern underground university parking garage,
brushed silver and graphite architecture, glossy charcoal concrete floor with
white lane markings, silver sport sedan seen from rear three-quarter on the RIGHT
HALF, another sleek dark coupe in distance, polished chrome reflections and white
linear LED ceiling lights, very subtle cool cyan accents, architectural
photography with realistic materials, dramatic premium automotive advertising,
elegant black gray silver white palette, no green or purple. LEFT HALF must be
mostly clean dark negative space for overlay UI titles. Top and bottom should fade
naturally into deep charcoal. No text, no logos, no watermark, no interface, no
typography, no recognizable car-brand badges. This is a production background
photo asset for Smart Campus Parking, not a UI screenshot.

### scan-car-example.png

Photorealistic production website asset: a luxury unbranded silver sedan seen
straight from the FRONT, parked inside a dark premium underground garage, the
whole front bumper, headlights and windshield visible. Camera low and centered,
car occupies central 75 percent of frame. Monochrome black gray platinum silver
palette and white LED ceiling reflections, no people. A REALISTIC WIDE WHITE
LICENSE PLATE is centered clearly on the front bumper with EXACTLY the six
characters 'ABC123' in large crisp black DIN-style license-plate lettering, no
other text on the plate, no country seal. Make this plate physically plausible
and easy to read by OCR, perpendicular to camera, no glare across the lettering.
1536x1024 landscape, cinematic high-end automotive photograph. No logos, no brand
badges, no watermark, no interface overlays. This image will be used as a labeled
example photo for a real OCR scanner demo; it must look like a real car photographed
in a parking garage, not a UI mockup.

## Code-native visuals

The moving parking campus, cars, pedestrians, roads, bay outlines and labels are
rendered from geometry in `parking-world.js`. They are interactive graphics, not
an image or a prerecorded video. Actual occupied/reserved/available bay states
come from the original Python models. Ambient traffic and pedestrians are labeled
visual simulation and do not create parking records.

`vendor/manifest.json` records the exact hashes and sources of bundled Three.js,
Tesseract, WebAssembly and English/Arabic language data. Their licenses accompany
the files. No external network connection is needed for rendering or OCR after
the local server is running.
