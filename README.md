# buzz by testerlabs

a quiz night on your tv. phones are the buzzers.

buzz is a party quiz for a tv. one laptop runs the show, each team joins with one phone and buzzes in, and the scores add themselves up. nothing to install for guests.

live: https://stester101.github.io/buzz/

## how to host

1. open the live link and press **host a quiz**. pick a ready-made pack or write your own questions.
2. plug the laptop into the tv. teams scan the code on screen with one phone each.
3. press next. phones buzz, type, tap and drop pins. you judge, buzz keeps the score.

never hosted before? press **try a practice run** on the front page for a night with pretend teams. the [guide](https://stester101.github.io/buzz/guide.html) explains every button.

## plans

- **free:** the whole game. every round type, the lab theme, up to 4 teams, the starter packs (quick, starter).
- **pro:** party themes (christmas, halloween, birthday, pub), every pack, up to 12 teams, autopilot, solo practice, awards, reactions, question bank with import and share links, stats, your own quiz name and logo.

pro is invite-only during the beta and opens with an unlock code (`BUZZ-XXXX-XXXX`). there are no payments yet. guests never need pro: the tv and the phones follow the host.

## what is in this repo

- `index.html`, `pricing.html`, `guide.html`: the product pages
- `host.html`: the host app (add `#tv` for the tv window)
- `play.html`: the team phone page
- `remote.html`: the host's phone remote
- `print.html`, `cards.html`: answer sheets and table cards
- `quizzes/`: ready-made packs as plain text, and `index.json` (the list the pages read)
- `assets/`: tokens, themes, pro, fonts and the shared css for the product pages
- `img/`: icons and the link preview picture (`node img/src/render.mjs` redraws the pngs)
- `database.rules.json`: Firebase Realtime Database rules for your own copy
- add `?quiz=<name>` to `host.html` to load a pack, and `&demo=1` for a practice run with pretend teams

run `node tools/stamp.js` before each push (cache-busting and a syntax check).

## run your own copy

fork the repo, create a Firebase project with anonymous and google sign-in and a realtime database using `database.rules.json`, put your config in `firebase-config.js`, and turn on github pages. the guide has the short version.

guest lists and private questions are never stored in this repo.

## credits

made by testerlabs. design: the testerlabs design system. fonts are free: [Onest](https://fonts.google.com/specimen/Onest), [Inconsolata](https://fonts.google.com/specimen/Inconsolata) and [Mulish](https://fonts.google.com/specimen/Mulish), all under the SIL Open Font License. map places are found with OpenStreetMap. picture packs use images from Wikimedia Commons.
