# Out of Office Club

A game-night club page. The site is plain HTML, CSS, and JavaScript, so it can sit on a free static host. Seat requests are appended to a private Google Sheet.

Spreadsheet: https://docs.google.com/spreadsheets/d/10XLmdwMBrrBqunFQ4IxjsCanKNhu_JRZbFTU63nOnNg/edit

The sheet stays private. The page never contains the spreadsheet. It talks to a Google Apps Script that runs as the sheet owner and only adds a row.

## Connect the sheet (once)

1. Open the spreadsheet above.
2. **Extensions → Apps Script.** Delete the sample `myFunction`, paste everything in `apps-script/Code.gs`, and save.
3. **Deploy → New deployment → Web app.**
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Deploy, and accept the permission prompt (it needs to edit that spreadsheet).
5. Copy the URL that ends in `/exec`.
6. Paste it into `static/config.js`:

```javascript
window.BAD_SPORT = {
  sheetUrl: 'https://script.google.com/macros/s/......../exec'
};
```

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version**. The URL stays the same.

Do not turn the sheet into “anyone can edit.” Strangers could then change or delete rows. The script is the only writer you need.

## View it locally

```bash
python3 -m http.server 5000
```

Open http://127.0.0.1:5000. Stop any old Flask process first, or it will still be holding that port.

Until `sheetUrl` is filled in, the lobby count shows a dash and the form explains that the sheet is not connected.

## Host it for free

Cloudflare Pages or GitHub Pages. No build step. Publish this folder as the site root (`index.html` at the top).

On Cloudflare Pages: create a project, set the build command to nothing, and set the output directory to `/`.

After you change `static/config.js`, publish again so the live site has the script URL.
