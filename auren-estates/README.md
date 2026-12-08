# Auren Estates

The Coastal Residence is a live three.js garden house based on the supplied reference. It has four furnished rooms across two floors, a swimming pool, a winding path and a timber dining pergola.

Open `index.html` through VS Code Live Server, or run the following from this folder and visit `http://localhost:8000/`.

```sh
python -m http.server 8000
```

The site uses local assets and standalone ES modules. It requires no npm installation, build step, remote API or backend.

## Explore

- **Cinematic Tour** approaches through the courtyard, opens the two sliding glass leaves and pauses at the entrance for a left-to-right view of the living floor. The route continues up the oak stairs and returns to the pool garden.
- **Architectural Overview** supports orbit, zoom, floor selection and an exploded view.
- **Day** and **Night** retain the visitor's lighting choice when changing views.
- **Private viewing** prepares a downloadable demonstration enquiry locally.

The full-screen loader prepares the furnished house, lighting maps and first WebGL frame before revealing the site. The illustrated fallback uses compressed previews captured from this model. See the [asset sources](ASSET_SOURCES.md), [implementation checklist](IMPLEMENTATION_CHECKLIST.md) and [performance report](PERFORMANCE_REPORT.md).

The original house geometry is authored in `js/architecture.js`. Room positions, floor dimensions and camera connections are in `js/catalog.js` and `js/tour.js`.
