# Forest Scene (Three.js)

A small Three.js demo showing a forest scene. The project contains a single demo page:

- `index.html` — the main scene file (open in a browser or serve over HTTP).

## Contents

- `index.html` — demo entry point.

## Run locally

Recommended: serve the folder over a local HTTP server to avoid cross-origin issues with assets.

Using Python 3 (PowerShell):

```powershell
py -3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

Using Node (http-server):

```powershell
npx http-server . -p 8000
# then open http://localhost:8000 in your browser
```

Using VS Code Live Server: install the Live Server extension and click `Go Live`.

You can also open `index.html` directly in the browser, but some features (textures, models, or modules) may require serving via HTTP.

## Notes

- This project uses Three.js (either via CDN or a local copy referenced in `index.html`).
- If the scene references external assets (textures, models), make sure those files are present and served.

## Credits

- Built with Three.js.

## License

This project is provided without a license. Add a `LICENSE` file if you want to specify one.
