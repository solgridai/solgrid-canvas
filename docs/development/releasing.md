# Releasing

Versions follow [Semantic Versioning](https://semver.org). Before 1.0, a minor version may change the HTTP API or behaviour, and a patch version only fixes things.

1. Set the version in `VERSION`, `package.json`, `daemon/package.json`, `web/package.json` and `web/package-lock.json`. `npm run docs:check` fails if they differ.
2. In `CHANGELOG.md` and `CHANGELOG.zh-CN.md`, rename `Unreleased` to `x.y.z - YYYY-MM-DD` and add a new empty `Unreleased` above it. Keep the `+ [Fixed] …` format; the app reads it.
3. Run `npm run check`, `npm run smoke:video` and `npm run e2e`. Try `npm start` in a fresh clone.
4. Merge to `main`, then tag it:

```bash
git tag v0.6.2
git push origin v0.6.2
```

The Release workflow checks that the tag matches `VERSION`, runs the tests, builds the web app and creates a GitHub Release with that version's changelog section and a ready-to-run archive.

## Not publishing to npm

SolGrid Canvas is distributed from GitHub, not npm. The root package keeps `private: true` and has no `publishConfig`.

To install the command globally, use the archive attached to a release. It contains the built web app:

```bash
gh release download v0.6.2 --repo solgridai/solgrid-canvas --pattern '*.tgz'
npm install -g ./solgridai-canvas-0.6.2.tgz
solgrid-canvas start
```

`npm install -g github:solgridai/solgrid-canvas` does not work: the repository does not contain `web/dist`, and the package leaves out the sources needed to build it.
