// DOOMSDAY.exe spoiler data. Plain word lists, matched locally. Nothing leaves the browser.
(() => {
  // Words that say "this is about the movie"
  const TOPIC = [
    "doomsday", "avengers", "avengers 5", "doctor doom", "dr doom", "dr\\. doom", "victor von doom", "von doom",
    "rdj", "downey", "thor", "loki", "captain america", "steve rogers", "sam wilson", "bucky", "winter soldier",
    "ant-man", "antman", "shang-chi", "fantastic four", "fantastic 4", "reed richards", "mister fantastic",
    "sue storm", "invisible woman", "johnny storm", "human torch", "ben grimm", "magneto", "professor x",
    "charles xavier", "cyclops", "mystique", "nightcrawler", "gambit", "namor", "shuri", "black panther",
    "wakanda", "mcu", "marvel", "multiverse", "incursion", "secret wars", "x-men", "xmen"
  ];
  // Words that say "this gives something away"
  const SIGNAL = [
    "spoiler", "spoilers", "spoiled", "spoilt", "dies", "died", "death", "dead", "killed", "kills", "kill",
    "ending", "the end scene", "final scene", "post[- ]credits?", "mid[- ]credits?", "credits? scene", "after credits",
    "cameo", "cameos", "twist", "revealed", "reveal", "returns", "came back", "comes back", "sacrifice", "sacrificed",
    "funeral", "leak", "leaked", "leaks", "final battle", "survives", "survived", "i can'?t believe", "turns out",
    "plot", "who wins", "last scene", "end credits", "they killed"
  ];
  const STRONG = ["#?doomsday ?spoilers?", "spoilers? (?:for|from) doomsday", "doomsday (?:ending|post[- ]credits?)"];

  const rx = (arr) => new RegExp("(?:^|[^a-z0-9])(?:" + arr.join("|") + ")(?:$|[^a-z0-9])", "i");
  const TOPIC_RX = rx(TOPIC), SIGNAL_RX = rx(SIGNAL), STRONG_RX = new RegExp(STRONG.join("|"), "i");

  function isSpoiler(text) {
    if (!text || text.length < 12) return false;
    const t = text.slice(0, 4000);
    if (STRONG_RX.test(t)) return true;
    return TOPIC_RX.test(t) && SIGNAL_RX.test(t);
  }

  const LIES = [
    "Spoiler: it was all a dream. Nobody was ever in danger.",
    "Spoiler: the real villain was the friends we made along the way.",
    "Spoiler: everyone survives and they all go out for dosa.",
    "Spoiler: the final battle is settled with rock, paper, scissors.",
    "Spoiler: the post-credit scene is just the heroes doing their taxes.",
    "Spoiler: the villain wins. Then says sorry.",
    "Spoiler: the whole movie is three hours of a cat knocking things off a table.",
    "Spoiler: there is no movie. You have been staring at a screensaver.",
    "Spoiler: the horned guy was right all along.",
    "Spoiler: it ends with a group photo. Everyone blinks.",
    "Spoiler: the big twist is that the hammer was a phone charger.",
    "Spoiler: the multiverse is just someone's group chat."
  ];

  const TAUNTS = {
    eat: ["Mine now.", "Another spoiler. Delicious.", "You're welcome, mortal.", "Spoiler? What spoiler?", "I lied. Obviously."],
    idle: ["Your tabs are a disgrace.", "I could rule this browser.", "Kneel. Or scroll. Either works.", "Don't mind me.", "I'm watching your feed, mortal."],
    poke: ["Hands off the god.", "You can't catch an illusion.", "Missed me.", "Rude."],
    clones: ["Which one is real?", "Pick a dagger. Any dagger."],
    reveal: ["Your loss.", "Fine. Ruin it yourself."]
  };

  window.DDX_DATA = { isSpoiler, LIES, TAUNTS };
})();
