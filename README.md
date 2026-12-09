# bkuriakose.dev

Personal website: portfolio and writing.

Plain HTML, one CSS file and one small script for animations and the light/dark switch. There is no build step and nothing is loaded from other sites. Without JavaScript, or with reduced motion turned on, the page still shows everything.

## See it locally

Open `index.html` in a browser, or run a small server so links behave as they will online:

```powershell
python -m http.server 8000
```

Then go to http://localhost:8000.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Home: intro, projects, latest writing, about, contact |
| `blog/index.html` | List of all posts |
| `blog/*.html` | One file per post |
| `assets/css/style.css` | All styling |
| `404.html` | "Page not found" (used once hosted) |
| `favicon.svg` | Tab icon |

## Add a blog post

1. Copy an existing post in `blog/` and rename it (lowercase, words joined by hyphens).
2. Change the title, description, date and body.
3. Add a line for it at the top of the list in `blog/index.html` and in the writing section of `index.html`.

## Still to do

- [x] Experience section in `index.html` (from the CV)
- [ ] CV as `cv/cv.pdf`, then turn on the "Download CV" button
- [ ] LinkedIn and email under contact
- [x] Hosting: GitHub Pages at https://bkuriakose.dev (domain registered at Cloudflare; the `CNAME` file tells GitHub the address)
