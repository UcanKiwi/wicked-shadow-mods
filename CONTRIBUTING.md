# How to add your own

## The easy way, in the browser

1. Open the [Workshop](https://ucankiwi.github.io/wicked-shadow-mods/) and choose *Enemy*, *Card* or *Language*.
2. Start from one of the examples, or start empty.
3. Change it. The four pictures on the right show how an enemy looks in the dark and in the light. Press *Try it* to fight it.
4. Write your GitHub name at the bottom. The red list tells you what is still missing.
5. The first time only: [make your own copy of this project](https://github.com/UcanKiwi/wicked-shadow-mods/fork) (a "fork"). Log in to GitHub, press *Create fork*, then come back to the Workshop. This is normal, everybody works in their own copy.
6. Press **Send to GitHub**.
7. Is the big text box on GitHub empty? Then your file was too long for the link, as every translation is. It is already copied, so click into the box and paste it with Ctrl + V (Cmd + V on a Mac).
8. Press *Commit changes*, then *Propose changes*, then *Create pull request*, and once more *Create pull request* on the next page. Your work is only sent after the last one. The words on the buttons can differ a little.

That is all. If it is your first time here, the check waits until the owner has started it, so do not worry when nothing happens at first. After that a person looks at it.

## Add your own card in 15 minutes

A card is one small file. This is `content/cards/heavy-ink.json`, without its icon:

```json
{
  "kind": "card",
  "id": "heavy-ink",
  "name": "Heavy ink",
  "by": "UcanKiwi",
  "text": "Your shadow hits {22n}% harder, but you walk {4n}% slower",
  "max": 4,
  "powers": [
    { "what": "damage", "percent": "22n" },
    { "what": "speed", "percent": "-4n" }
  ],
  "color": "#6a3df0"
}
```

`n` is the level of the card. `"22n"` is 22, 44, 66 and 88. `"30-4n"` is 26, 22, 18 and 14.

A card has one or two powers. There are two kinds:

**Always on:** `{ "what": "speed", "percent": "6n" }`. `what` is `speed`, `reach`, `damage` or `pickup`.

**Something happens:** `{ "when": "kills", "every": "38-4n", "do": "chill", "size": "40+8n", "strength": 1 }`

- `when` is `kills`, `seconds`, `lamps` or `hurt`.
- `do` is `push`, `burst`, `chill`, `heal`, `sparks` or `light`.

The limits are in `engine/powers.js`. The checker tells you when a number is too high.

## What makes a good enemy

- **You can see it in the dark.** Only the glowing colours show there. Two or three glowing pixels in the right place are scarier than twenty.
- **It has its own shape.** Look at it very small. Can you still tell it apart from the others?
- **It looks to the right.** The game turns it around by itself.
- **It is fair.** Fast and tough at the same time is no fun.

## What gets merged

Yes: things you made yourself, that work, and that fit a dark old town at night.

No: characters from other games or films, real people, hate, gore, anything sexual, and machine translations that nobody read. Tiny changes only to get a pull request are closed too. They make work and help nobody.

If something does not fit yet, you get a comment that says why. Most things need one or two small changes.

**AI:** you may use it, but say so in the pull request, and check the result yourself.

## Your rights, in plain words

You keep the copyright on what you make. By opening a pull request you say that it is your own work and that you share it under the [MIT license](LICENSE). This means that anybody may use it, also in things that cost money. Wicked Shadow may be sold on Steam one day, and your work may be in it. You get the credit, but no payment. If you do not want that, please do not send it.

## If you like code

- `engine/moves.js`: how enemies walk
- `engine/powers.js`: what cards can do
- `engine/rules.js`: what the checker allows
- `workshop/`: the page itself. No framework, no build step

The game and the test yard run the same code for walking and for cards. The rest of the yard is a simple version of a night, so numbers can feel a little different in the game. Run `npm test` before you send it. Please open an issue first when you plan something big.
