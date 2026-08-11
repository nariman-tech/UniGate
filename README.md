# Unigate — University Requirements, One Click

A simple static website listing admission requirements for universities in Italy, Germany, and Hungary.

## Files
- `index.html` — the page structure
- `style.css` — all the visual styling
- `script.js` — loads `data.json` and builds the page dynamically
- `data.json` — **this is the only file you'll usually need to edit** to add or change universities

## 1. Try it on your computer
You can't just double-click `index.html` because browsers block `fetch()` for local files.
Instead, open a terminal in this folder and run:

```
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## 2. Push it to GitHub (from Visual Studio / VS Code)
1. Open this folder in Visual Studio.
2. Open the built-in terminal (View → Terminal) and run:
   ```
   git init
   git add .
   git commit -m "First version of the Unigate site"
   ```
3. Go to github.com, click **New repository**, name it (e.g. `unigate`), don't add a README (you already have one), click **Create repository**.
4. Copy the commands GitHub shows you under "…or push an existing repository from the command line", something like:
   ```
   git remote add origin https://github.com/YOUR-USERNAME/unigate.git
   git branch -M main
   git push -u origin main
   ```
5. Run those in the same terminal.

## 3. Turn on GitHub Pages (free hosting)
1. On your repository page, go to **Settings → Pages**.
2. Under "Build and deployment", set **Source** to `Deploy from a branch`.
3. Set **Branch** to `main` and folder to `/ (root)`, click **Save**.
4. Wait a minute, then refresh — GitHub will show you a live URL like:
   `https://YOUR-USERNAME.github.io/unigate/`

That's it — your site is live, and it's free.

## 4. Adding a new university
Open `data.json`. Find the country's `"universities"` list and copy an existing entry, then edit the text:

```json
{
  "name": "New University Name",
  "program": "Program name",
  "requirements": [
    "Requirement one",
    "Requirement two"
  ],
  "deadline": "Deadline text",
  "notes": "Anything worth flagging"
}
```

Save, then repeat the git steps to push the update:
```
git add .
git commit -m "Add new university"
git push
```
GitHub Pages updates automatically within a minute or two.

## Notes
- The sample requirements included are illustrative — double-check current requirements against each university's official page and the relevant national portal (Universitaly, uni-assist, Stipendium Hungaricum) before relying on them.
- No backend, database, or Python needed for this version — it's a fully static site.
