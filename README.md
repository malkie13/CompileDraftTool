# CompileDraftTool
-UPDATE Dec 05, 2026-

Added new feature - 
Random Draft: Prompts for a number of players, set selection, and then provides a randomly chosen set of three protocols per player.

By default, it does not allow for duplicate protocols between player sets and requires a minimum number of protocols of 3 * player count (6 for two players, 12 for four players, 24 for 8 players, etc). If the selected sets don't meet that minimum, it will prompt you and you cannot proceed until that minimum is met. 

In an attempt to mimic Event Kit 01 you may enable duplicates. Event Kit 01 draws from the pool of 15 protocols in MN01 and AX01 to create random boosters of 3 protocols per player (8 players total) with the possibility of cross-player duplicates. That means that theoretically all 8 players could have Death as one of their protocols and no player would have two or three of the same protocol in a single booster. For the tool, the minimum number of protocols is 3 regardless of player count, since you need 3 unique protocols for a single player, though two, three, four, etc. players could, conceivably, have the same three protocols. If you are using this tool while playing with physical cards and not using this for a digital version (which will likely have it's own limitations for duplicates, or not, depending on how it's built), this could result in you needing more copies of a single protocol than you have (unless you have 8 copies of all three Main and Aux releases, or whatever sets you limited this to). How useful the duplicate-allowing version of Random Draft is for you will vary wildly based on how much of a card hoarding gremlin you are. 

Oh, and I moved the Start Over button.

-UPDATED Nov 25, 2026-

Update to allow for the selection of different Blind Elimination Draft Pool sizes
- Currently limited 8 to 12
- 8 is the functional minimum as you need 6 to draft from and each player eliminates 1 from the blind pool (6+2=8).
- 9 is the default as that's how the Blind Elimination Draft was created between BGG and the original Compile Discord server. I prefer this both for familiarity's sake (it used to only be 9) and because having the one extra keeps an element of choice throughout each step of the draft.
- 12 was chosen arbitrarily as an upper limit, and even then feels a little silly. There are 12 protocols in any of the Main boxes, and each release (01, 02, 03) has 15 protocols. Going higher than 12 and you may as well simply draft from a full release (Main + Aux).

-UPDATED Jul 14, 2026- 

Added MN03 and AX03, Styles Updated
(Styles taken from https://github.com/chuckplayer/compile )
Drafting tool for the Compile card game.

These are my original python scripts.
DBtool.py is a python tool to take a csv file, formatted and named like the included protocols.csv, to create a properly formatted protocols.json. It can also be used to append new entries to protocols.json.

CompileDraftTool.py is the original python script for guiding players through the draft process of the Compile card game by Greater Than Games, it uses protocols.json as the database of available protocols and includes two draft formats: Standard (the format from the original rules) and Blind Elimination (randomly eliminates from the total pool down to a pool of 9 protocols, prompts players to each eliminate a protocol, then proceeds with the draft process).

With the aid of DeepSeek I built out a java app as it exists now and can be accessed at https://malkie13.github.io/CompileDraftTool/
