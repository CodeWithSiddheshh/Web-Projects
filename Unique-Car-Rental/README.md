# Unique — Premium Car Rental in New York

A seven-page, buildless rental demonstration written in HTML, CSS and vanilla JavaScript modules. Serve the project root over HTTP to enable module loading.

## Local preview

From the project directory, run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`.

For GitHub Pages, Netlify or Vercel, serve the repository root as static files. There is no build command. All internal links and assets use relative paths, including on project subpaths.

## Main files

- `index.html`, `fleet.html`, `vehicle.html`, `booking.html`, `about.html`, `services.html` and `contact.html` are independent entry points.
- `js/data.js` defines the eight vehicles, illustrative USD rates, trim-specific specifications and manufacturer references.
- `js/home.js` controls the featured vehicle carousel and seven-stage Porsche design study. Desktop uses Motion scroll progress. Small screens and reduced-motion settings use manual frame navigation.
- `js/booking.js` calculates elapsed time in America/New_York and rounds partial rental days up. Review and confirmation run in memory.
- `assets/images/` holds generated automotive campaign imagery, locally optimized as WebP. Gallery imagery illustrates the models. Manufacturer links identify the source for performance specifications.
- `assets/fonts/` and `js/vendor/` contain self-hosted fonts, Motion and their licenses.

## Demo behaviour

Favourites persist in browser local storage. Enquiries stay in memory. Confirming a reservation generates a local reference and does not submit information to a server or create a commercial reservation.

The hosting domain is unspecified. Set absolute social preview URLs, canonical URLs and a sitemap when assigning a production domain.
