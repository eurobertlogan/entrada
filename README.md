# entrada

A base for facial access control. Enroll a person with three captures, verify them live, and keep a log of every decision. The whole thing runs in the browser: the camera stream, the models and the database never leave the device.

Built for the cases where a gym, a condo or a small club needs to know who is at the door without shipping biometrics to a cloud provider.

![The dashboard with sample data](public/previa.png)

## Stack

React 19, Vite, Tailwind CSS v4 and Motion. The interface is assembled from [beUI](https://beui.dev) motion components, copied into `src/components/motion`: card, input, select, multi select, combobox, switch, radio, tabs, alert, collapsible, tooltip, avatar group, timeline, table, pagination, breadcrumb, notification stack, bottom sheet, pull to refresh, adaptive stepper, morphing search and bar chart.

## What is inside

| screen | what it does |
|---|---|
| Painel | movement of the day, last readings, seven day chart |
| Pessoas | roster with photo, unit, enrollment quality, removal |
| Verificar | live camera, face box, name, distance, release or deny |
| Registros | full history with filters and CSV export |
| Ajustes | decision threshold, retention, backup, wipe |

Enrollment is a three step wizard: data, three captures from different angles, review. Captures can come from the webcam or from photos on disk.

## How the recognition works

Three small networks, loaded from the site itself:

1. **tiny face detector** finds the face box (192 KB);
2. **68 landmarks** align the face (352 KB);
3. **face recognition** turns the aligned face into 128 numbers (6.1 MB).

Two photos of the same person produce close vectors. The distance is Euclidean and the decision is a threshold on that distance.

Measured on two official portraits of the same person, taken years apart, against a portrait of a different person:

| comparison | distance |
|---|---|
| same person, different photo | 0.384 |
| different people | 0.789 |
| default threshold | 0.55 |

Inference takes about 200 ms per photo after the first pass, which pays for the shader warm up.

## What this is not

**It is not a lock controller.** A web page can be tampered with, so the release decision cannot be taken by the browser and trusted by a door. Real access control decides on a server or on the device, with a signature, and the page only captures.

**Liveness is reserved, not implemented.** The setting exists so the schema does not change later. Without a blink or depth challenge, a printed photo passes.

**Biometrics are sensitive personal data under the LGPD.** Article 5, item II. Use requires a specific purpose, notice to the person, and, in practice, an alternative way in for whoever does not want to enroll a face.

**Accuracy is not uniform.** Older models are less accurate on darker skin, on women and on older people. The threshold has to be calibrated with real people from the actual population, watching both false accepts and false rejects.

Treat the repository as a starting point with the right shape: the enrollment, the matching math, the threshold, the log and the local storage. The operational and legal parts are yours.

## Architecture

- React 19 with Vite and TypeScript. No backend, no router library: the hash is the route.
- Tailwind CSS v4 with local tokens; the only UI code is the beUI set in `src/components`.
- IndexedDB for people, events and settings.
- `@vladmandic/face-api` (Apache-2.0) copied into `public/vendor` by the build.
- Models copied from the npm package into `public/modelos`, so the site works offline and without a CDN.
- Interface in Brazilian Portuguese, in the tone a doorman uses.

```
src/lib/tipos.ts     types and defaults
src/lib/limiar.ts    distance, best match, decision, confidence
src/lib/db.ts        IndexedDB, export and wipe
src/lib/motor.ts     model loading, face reading, thumbnail
src/lib/camera.ts    getUserMedia with human readable errors
src/lib/estado.tsx   React context: load, save, refresh
src/screens/         painel, pessoas, cadastro, verificar, registros, ajustes
src/components/      beUI motion components and the bar chart
src/test/            16 tests on the matching math
public/              fonts, icon and preview image
scripts/             vendor copy
```

## Commands

```
npm install
npm run dev       # http://localhost:4334, copies the models first
npm run build     # type check, bundle and copy the models
npm test          # 16 tests on the matching math
npm run preview   # serves the build
```

The first run copies about 7.7 MB of models from `node_modules`. They are ignored by git on purpose.

## License

MIT. The recognition library is Apache-2.0, the beUI components are MIT and the fonts are SIL OFL-1.1. See [NOTICE.md](NOTICE.md).
