# Semper: Bible, Prayer & Devotional

*Redeemed, and always being redeemed.*

A quiet web app with four parts, each of which stands on its own:

- **Bible**: the Berean Standard Bible
- **Common Prayer**: the 1874 Reformed Episcopal Book of Common Prayer in contemporary language (an unofficial edition)
- **Morning & Evening**: C. H. Spurgeon's devotional with Scripture from the Berean Standard Bible
- **Analogy of Faith**: a 365-day systematic theology reading plan by Kasey Marsters

There's also a **References** section that explains theological terms and doctrines.

There are no ads, accounts or tracking code. A reader's place, checkmarks and settings stay on their own device.

## Where things are

| File | What it holds |
| --- | --- |
| `index.html` | The screens and their styles |
| `app.js` | Home screen, Bible reader, search, menu |
| `prayer.js`, `prayer/` | Common Prayer: services, psalms, collects, lessons, reading plan, church year |
| `devotional.js`, `devotional/` | Morning & Evening: one file per month, plus the glossary |
| `theology.js`, `theology/plan.json` | The Analogy of Faith reading plan |
| `feedback.js` | The feedback page, which sends its answers to a Google Form |
| `references.js`, `references/entries.json` | Theological terms and doctrine pages |
| `confessions.js`, `references/1689.json`, `references/westminster.json`, `references/pairs.json` | The 1689 and Westminster confessions, compared. After a change to any of the three files, run `node tools/pairs.js` |
| `backup.js` | Backing up and restoring the checkmarks for both reading plans |
| `bible/` | One file per book of the Bible |
| `bible/christ.json` | Where the words of Christ start and stop in each verse (0 means the whole verse), from the publisher's own files at bereanbible.com. The color is `--christ` in `index.html` |
| `sw.js` | Keeps a copy on the phone for offline use. Made by `tools/stamp.py` |

## Making a change

1. Edit the file.
2. Run `python3 tools/stamp.py`, so phones know there's a new version.
3. Commit both.

## Sources

The Berean Standard Bible, the 1874 prayer book and Spurgeon's *Morning and Evening* are in the public domain. The Analogy of Faith plan was made by Kasey Marsters and is used with permission. The 1689 Baptist Confession is in the public domain, with spelling modernized. The typeface is EB Garamond, under the SIL Open Font License (`font-license.txt`). The Semper name and the red headings are set in Goudy Bookletter 1911 by Barry Schwartz (`goudy-license.txt`).

Made with the help of AI. Corrections: https://semper.beingredeemed.me/#feedback
