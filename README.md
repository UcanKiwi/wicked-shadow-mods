# Wicked Shadow mods

Make your own enemy, card or translation for [Wicked Shadow](https://ucankiwi.itch.io/wicked-shadow), a pixel horror survivor game in the browser. You have no weapon. Light throws your shadow, and your shadow kills.

**[Open the Workshop](https://ucankiwi.github.io/wicked-shadow-mods/)**. Paint it, try it in a small test yard, press *Send to GitHub*. You do not need to install anything or know how to code.

![The Workshop: a pixel painter, the numbers of an enemy, and the test yard](workshop/screenshot.png)

## What you can make

| | Where it goes | How long it takes |
|---|---|---|
| **An enemy** | `content/enemies/` | 15 to 60 minutes, most of it painting |
| **A card** | `content/cards/` | about 15 minutes |
| **A language** | `content/languages/` | about an hour for the 114 lines of the menu |
| **A new way to walk or a new card power** | `engine/` | a little JavaScript |

Not sure where to start? Look for [good first issues](https://github.com/UcanKiwi/wicked-shadow-mods/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22), or read [CONTRIBUTING.md](CONTRIBUTING.md).

## What happens with your work

- A person looks at every pull request and answers.
- Merged enemies and cards go into the community pack of the game. Players can turn the pack on in the settings.
- Merged translations go straight into the game, for everybody.
- Your GitHub name stands in your file and in the credits.
- Nights with the community pack do not count for records, goals or the world ranking, so your card may be a little wild.

## How it gets into the game

1. You press *Send to GitHub*. That opens a pull request.
2. A check runs, and a person plays what you made. You get an answer there. The first time, the check may wait until the owner has started it.
3. When it is merged, your work is in the Workshop a few minutes later.
4. It comes into the game with the next update. For enemies and cards, turn on **Settings, Community pack**.

Know somebody who would like this? [SHARE.md](SHARE.md) has the links and a short text to send.

## On your own computer

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install after that.

```
npm start     opens the Workshop on http://localhost:8080
npm test      checks every file and says in plain words what is wrong
```

## License

Everything here is under the [MIT license](LICENSE), except the font Jersey 15 in `workshop/`, which has [its own open license](workshop/jersey-15-license.txt).

The game itself is not in this repository. Its name, story, hero, art and music are not part of the MIT license.

Wicked Shadow is made by one student with a lot of help from AI, and so were this kit and its first examples. Now it needs people.
