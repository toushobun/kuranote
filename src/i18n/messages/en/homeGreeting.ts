import type { LocaleMessages } from "../../localeMessagesType";

export const homeGreeting = {
  default: {
    emoji: "✍️",
    subtitle: "Every receipt is a clue to your life",
    title: "Let's record one today",
  },
  noLedger: {
    subtitle: "Create a ledger and you can get started",
    title: "Create your first ledger",
  },
  monthStartGreeting: {
    emoji: "🌱",
    subtitle: "Take it slow, one record at a time",
    title: "A new month",
  },
  monthEndGreeting: {
    emoji: "🌙",
    subtitle: "See where it all went",
    title: "Great job this month",
  },
  timeSlots: [
    {
      emoji: "🦉",
      subtitles: [
        "Late nights are rough. Record it and get some sleep",
        "What was the midnight snack? Record that too",
        "Even the moon is about to clock out",
        "Today's numbers can wait until tomorrow",
        "A little more scrolling, then bed",
      ],
      title: "Hello, night owl",
    },
    {
      emoji: "🌌",
      subtitles: [
        "Or are you already up?",
        "Dawn is close. Grab a little more sleep",
        "Up early? Good for you",
        "Quiet hours are perfect for tidying your ledger",
        "A new day is quietly beginning",
      ],
      title: "Still awake?",
    },
    {
      emoji: "☀️",
      subtitles: [
        "A new day. Take it easy",
        "Had breakfast yet?",
        "Here's to an energetic day",
        "Start the day with a cup of coffee",
        "Safe travels, and good luck today",
      ],
      title: "Good morning",
    },
    {
      emoji: "🌤️",
      subtitles: [
        "Let's make it a good one",
        "Busy morning? Don't forget to drink water",
        "Did you record the coffee?",
        "One thing at a time, no rush",
        "Work well, live well",
      ],
      title: "Good morning",
    },
    {
      emoji: "🍙",
      subtitles: [
        "What was lunch? Let's record it",
        "Full and ready for the afternoon",
        "Feeling sleepy? Have a stretch",
        "It's almost snack time",
        "The day's halfway done",
      ],
      title: "Good afternoon",
    },
    {
      emoji: "☕",
      subtitles: [
        "Have some tea and take a break",
        "Decided on dinner yet?",
        "Picking up groceries on the way home?",
        "Beautiful sunset. Take a look",
        "The day is almost over. Well done",
      ],
      title: "Good evening",
    },
    {
      emoji: "🌆",
      subtitles: [
        "Long day. Let's look back on it",
        "Did you enjoy dinner?",
        "Let's sort today's receipts",
        "Relax and enjoy your evening",
        "Did you record today's spending?",
      ],
      title: "Good evening",
    },
    {
      emoji: "🌙",
      subtitles: [
        "Record this one and get to bed",
        "You lived well today. Good night",
        "Tomorrow's a new day",
        "Put the phone down and rest",
        "Sweet dreams, see you tomorrow",
      ],
      title: "Time for bed",
    },
  ],
  holidays: {
    newYear: {
      emoji: "🎉",
      name: "New Year's Day",
      subtitles: [
        [
          "New Year's Eve is over. Get some rest",
          "First night of the year. Make a wish",
        ],
        [
          "The first sunrise of the year is coming",
          "Still up? Rest well in the new year too",
        ],
        [
          "A new year, starting with the first record",
          "New Year morning. Even the air feels new",
        ],
        [
          "Let's make this year a good one",
          "First day of the year. What will you do?",
        ],
        [
          "First meal of the year. What was it?",
          "Full and ready for the new year",
        ],
        [
          "First afternoon of the year. Relax",
          "Set a small goal for this year",
        ],
        [
          "First night of the year. Enjoy time with family",
          "How was the year's first day?",
        ],
        [
          "First day of the year. Good night",
          "Carry the good mood into the new year",
        ],
      ],
      title: "Happy New Year",
    },
    chineseNewYearEve: {
      emoji: "🏮",
      name: "Lunar New Year’s Eve",
      subtitles: [
        [
          "It's Lunar New Year's Eve. Get some sleep",
          "Last day. Let's wrap it up well",
        ],
        [
          "New Year's Eve morning is still quiet",
          "Still up? Today's going to be busy",
        ],
        [
          "All set for the holiday shopping?",
          "Good morning. Time to hang couplets",
        ],
        [
          "Clean up to welcome the new year",
          "Last shopping run before the new year. Record it",
        ],
        [
          "A whole year of hard work. Take a break today",
          "How's the reunion dinner coming along?",
        ],
        ["Travel safe on the way home", "The kitchen smells like the holiday"],
        [
          "What was the reunion dinner? Record it",
          "Has the Spring Festival Gala started?",
        ],
        ["Stay up and chat with family", "The new year bells will ring soon"],
      ],
      title: "Happy Lunar New Year's Eve",
    },
    springFestival: {
      emoji: "🧧",
      name: "Lunar New Year",
      subtitles: [
        ["The new year bells just rang", "Long night. Get some rest"],
        [
          "The first morning of the year is near",
          "Still up? Today's for New Year visits",
        ],
        [
          "First day of the year. May all go well",
          "Good morning. Put on your new clothes",
        ],
        [
          "Safe travels on your New Year visits",
          "New year, new start. Have a happy day",
        ],
        [
          "Record the red envelopes you received too",
          "A feast for the first lunch of the year",
        ],
        [
          "Don't forget to record the red envelopes you gave",
          "Visiting family and friends is tiring work",
        ],
        ["Visits done. Get some rest", "Enjoy a reunion meal with family"],
        [
          "First day of the year. Good night",
          "Let's keep recording life this year",
        ],
      ],
      title: "Happy Lunar New Year",
    },
    lanternFestival: {
      emoji: "🏮",
      name: "Lantern Festival",
      subtitles: [
        [
          "Fifteenth of the first month. The moon is full",
          "It's late. Get some rest",
        ],
        [
          "Still up? It's the Lantern Festival",
          "Almost dawn. Happy Lantern Festival",
        ],
        [
          "Remember to eat tangyuan today",
          "Good morning. The holiday is wrapping up",
        ],
        [
          "Homemade tangyuan or store-bought?",
          "The holiday's over. Time for a new rhythm",
        ],
        ["Sweet or savory tangyuan?", "How about tangyuan for lunch?"],
        [
          "Going to the lantern fair tonight?",
          "The evening lanterns are already lit",
        ],
        ["Been out to see the lanterns?", "Solved any lantern riddles?"],
        [
          "The Lantern Festival moon is extra round",
          "Together and whole. Good night",
        ],
      ],
      title: "Happy Lantern Festival",
    },
    labourDay: {
      emoji: "💪",
      name: "Labour Day",
      subtitles: [
        [
          "The holiday has started. Stay up if you like",
          "It's late. Rest well on your holiday",
        ],
        ["Still up? It's a day off", "Almost dawn. First day of the holiday"],
        ["A rare day off. Sleep in", "Good morning. Enjoy the holiday"],
        ["Where are you off to today?", "Record the travel tickets"],
        [
          "Record what you spend on the trip too",
          "Treat yourself to a nice lunch",
        ],
        ["Tired from fun? Take a break", "Busy sights today. Stay safe"],
        ["Well done. Rest up today", "Did you have fun today?"],
        ["Rest well and play again tomorrow", "Happy Labour Day. Good night"],
      ],
      title: "Happy Labour Day",
    },
    dragonBoatFestival: {
      emoji: "🎋",
      name: "Dragon Boat Festival",
      subtitles: [
        [
          "The Dragon Boat Festival is here. Get some rest",
          "It's late. Stay well this festival",
        ],
        [
          "Still up? It's the Dragon Boat Festival",
          "Almost dawn. Stay well this festival",
        ],
        ["Remember to eat zongzi today", "Good morning. Hang up some mugwort"],
        [
          "Did you make the zongzi yourself?",
          "The festival morning market must be lively",
        ],
        ["Sweet or savory zongzi?", "How about zongzi for lunch?"],
        [
          "Watched the dragon boat races?",
          "Good afternoon. Stay well this festival",
        ],
        [
          "Saw the dragon boats? Rest early",
          "What was dinner on the festival?",
        ],
        ["Stay well. Good night", "Safe and sound. Sweet dreams"],
      ],
      title: "Happy Dragon Boat Festival",
    },
    qixi: {
      emoji: "💕",
      name: "Qixi",
      subtitles: [
        ["The stars are bright on Qixi night", "It's late. Get some rest"],
        ["Still up? It's Qixi", "Almost dawn. Happy Qixi"],
        ["Another day of being loved", "Good morning. Happy Qixi"],
        ["Got the gift ready?", "Be kind to yourself today too"],
        ["Show someone special you care", "Have lunch together"],
        ["Plans tonight?", "Buy flowers for someone special"],
        ["The stars are bright tonight", "Record the romantic dinner"],
        ["Say good night to someone special", "May you be treated gently"],
      ],
      title: "Happy Qixi",
    },
    midAutumnFestival: {
      emoji: "🥮",
      name: "Mid-Autumn Festival",
      subtitles: [
        ["It's cool at night. Stay warm", "Mid-Autumn is here. Get some rest"],
        ["Still up? It's Mid-Autumn", "Almost dawn. Happy Mid-Autumn"],
        ["Got the mooncakes ready?", "Good morning. Happy Mid-Autumn"],
        ["Give your family a call", "Record the mooncake gift box"],
        ["Full moon, family together. Enjoy the meal", "Did you enjoy lunch?"],
        ["Travel safe on the way home", "The evening moon is already out"],
        ["Look up at the moon", "What filling were the mooncakes?"],
        ["Tonight's moon is the fullest", "Together and whole. Good night"],
      ],
      title: "Happy Mid-Autumn Festival",
    },
    nationalDay: {
      emoji: "🎆",
      name: "National Day",
      subtitles: [
        [
          "The long holiday has started. Stay up if you like",
          "It's late. Rest well on your holiday",
        ],
        [
          "Still up? First day of the long holiday",
          "Almost dawn. Happy National Day",
        ],
        ["The holiday's here. Let's go", "Good morning. Happy National Day"],
        ["Where are you off to today?", "Busy roads today. Stay safe"],
        [
          "Record what you spend on the trip too",
          "Try some local food for lunch",
        ],
        [
          "Tired from fun? Take a break",
          "Did you record the admission tickets?",
        ],
        ["Had fun? Get some rest", "Fireworks tonight?"],
        ["Rest well and play again tomorrow", "Happy National Day. Good night"],
      ],
      title: "Happy National Day",
    },
    hinamatsuri: {
      emoji: "🎎",
      name: "Hinamatsuri",
      subtitles: [
        ["Hinamatsuri is here. Get some rest", "It's late. Sweet dreams"],
        ["Still up? It's Hinamatsuri", "Almost dawn. Happy Hinamatsuri"],
        [
          "Give yourself a little happiness today",
          "Good morning. Happy Hinamatsuri",
        ],
        ["Are the hina dolls on display?", "Buy yourself something you like"],
        ["Had chirashi sushi yet?", "Something pink for lunch"],
        ["Bought hishi mochi and hina arare?", "Treat yourself at teatime"],
        ["May you always be treated gently", "Had clam soup for dinner?"],
        ["Happy Hinamatsuri. Good night", "May you always be happy"],
      ],
      title: "Happy Hinamatsuri",
    },
    goldenWeek: {
      emoji: "🎏",
      name: "Golden Week",
      subtitles: [
        [
          "You're on holiday. Staying up is fine",
          "It's late. Rest well on your holiday",
        ],
        [
          "Still up? There's plenty of holiday left",
          "Almost dawn. Where to today?",
        ],
        [
          "Enjoy the holiday. Where are you off to?",
          "Good morning. A rare chance to sleep in",
        ],
        [
          "Don't forget to record while you're out",
          "Recorded the Shinkansen tickets?",
        ],
        ["Have a nice lunch", "Crowded places today. Stay safe"],
        ["Tired from fun? Take a break", "Record your travel spending"],
        ["Had fun? Get some rest", "How was today?"],
        [
          "Rest well and play again tomorrow",
          "The holiday isn't over. Good night",
        ],
      ],
      title: "Happy Golden Week",
    },
    tanabata: {
      emoji: "🎋",
      name: "Tanabata",
      subtitles: [
        ["The stars are bright on Tanabata night", "It's late. Get some rest"],
        ["Still up? It's Tanabata", "Almost dawn. Happy Tanabata"],
        ["Write a wish on a tanzaku today", "Good morning. Happy Tanabata"],
        ["The bamboo is full of wishes", "What's your wish today?"],
        [
          "Make a wish. It might come true",
          "Somen for lunch, a Tanabata tradition",
        ],
        ["Head to a Tanabata festival this evening", "Wearing a yukata?"],
        ["Look up and find Vega", "Tonight the star lovers meet"],
        ["May all your wishes come true", "Happy Tanabata. Good night"],
      ],
      title: "Happy Tanabata",
    },
    obon: {
      emoji: "🏮",
      name: "Obon",
      subtitles: [
        ["It's late. Rest well", "Back home. Sleep soundly"],
        ["Still up? You're on holiday", "Almost dawn. Rest well"],
        ["Safe trip home", "Good morning. A rare holiday"],
        ["Visited the family grave?", "Record the tickets home"],
        ["Spend good time with family", "Home cooking is the best"],
        ["Joined the Bon dance?", "It's cooler in the evening. Take a walk"],
        ["Rest well tonight", "Saw the summer festival fireworks?"],
        ["May your family be safe and well", "Good night, see you tomorrow"],
      ],
      title: "It's Obon",
    },
    valentinesDay: {
      emoji: "💝",
      name: "Valentine's Day",
      subtitles: [
        ["Valentine's Day is here. Get some rest", "It's late. Sweet dreams"],
        [
          "Still up? It's Valentine's Day",
          "Almost dawn. Happy Valentine's Day",
        ],
        ["Love yourself today too", "Good morning. Happy Valentine's Day"],
        ["Got the chocolates ready?", "Send someone special a message"],
        ["Sweet spending is worth remembering too", "Have lunch together"],
        ["Plans tonight?", "Buy flowers for someone special"],
        [
          "Enjoy a lovely evening with someone special",
          "Record the romantic dinner",
        ],
        ["Say good night to someone special", "A day full of love. Good night"],
      ],
      title: "Happy Valentine's Day",
    },
    independenceDay: {
      emoji: "🎆",
      name: "Independence Day",
      subtitles: [
        [
          "Independence Day is here. Get some rest",
          "It's late. Rest well on your holiday",
        ],
        ["Still up? It's a day off", "Almost dawn. Happy Fourth of July"],
        [
          "Enjoy the holiday and relax today",
          "Good morning. Happy Fourth of July",
        ],
        ["Any parades today?", "Heading out? Wear sunscreen"],
        ["Had a barbecue? Record it", "How about a burger for lunch?"],
        ["Good afternoon. Grab a cold drink", "Recorded the picnic spending?"],
        ["Go see the fireworks", "The fireworks are beautiful"],
        [
          "Fireworks are over. Get some rest",
          "Happy Fourth of July. Good night",
        ],
      ],
      title: "Happy Fourth of July",
    },
    halloween: {
      emoji: "🎃",
      name: "Halloween",
      subtitles: [
        [
          "Halloween night. Watch out for tricksters",
          "It's late. Get some rest",
        ],
        ["Still up? It's Halloween", "Almost dawn. Happy Halloween"],
        ["Trick or treat!", "Good morning. Happy Halloween"],
        ["Got your jack-o’-lantern ready?", "What are you dressing up as?"],
        ["Got the candy ready?", "How about a slice of pumpkin pie?"],
        ["Record the costume and props", "It's getting dark. Party time"],
        ["What did you dress up as tonight?", "How much candy did you get?"],
        ["Party over. Get some rest", "Happy Halloween. Good night"],
      ],
      title: "Happy Halloween",
    },
    thanksgiving: {
      emoji: "🦃",
      name: "Thanksgiving",
      subtitles: [
        ["Thanksgiving is here. Get some rest", "It's late. Sweet dreams"],
        ["Still up? It's Thanksgiving", "Almost dawn. Happy Thanksgiving"],
        [
          "Thank you for living so thoughtfully",
          "Good morning. Happy Thanksgiving",
        ],
        ["Got the turkey ready?", "Message someone you're thankful for"],
        ["Enjoy a good meal with family", "How about a slice of pumpkin pie?"],
        [
          "There's something to be thankful for today too",
          "Record the feast ingredients",
        ],
        ["Did you enjoy Thanksgiving dinner?", "Say thank you to your family"],
        [
          "Thank yourself for today. Good night",
          "Sweet dreams, full of gratitude",
        ],
      ],
      title: "Happy Thanksgiving",
    },
    christmas: {
      emoji: "🎄",
      name: "Christmas",
      subtitles: [
        ["Santa's on the way", "It's late. Get some rest"],
        ["Still up? Santa hasn't come yet", "Almost dawn. Merry Christmas"],
        ["Has Santa been here?", "Good morning. Merry Christmas"],
        ["Opened your presents?", "Pick a gift for someone you like"],
        ["What was the Christmas feast?", "Record the fried chicken and cake"],
        ["The street lights are coming on", "Bought a Christmas cake?"],
        ["Enjoy Christmas night", "Spend Christmas with someone special"],
        ["Merry Christmas. Good night", "May all your wishes come true"],
      ],
      title: "Merry Christmas",
    },
    yearEnd: {
      emoji: "🔔",
      name: "New Year's Eve",
      subtitles: [
        ["Last day of the year. Get some rest", "It's late. Sweet dreams"],
        [
          "Still up? It's the last day of the year",
          "Almost dawn. Last day of the year",
        ],
        [
          "Last day of the year. Take it slow",
          "Good morning. Great job this year",
        ],
        ["Finished the big cleanup?", "Record the holiday shopping"],
        ["Look back on the year", "Last lunch of the year. Make it a good one"],
        ["Got the year-end soba ready?", "The last evening of the year"],
        ["Here's to next year", "Is this year's ledger all recorded?"],
        [
          "The new year bells will ring soon",
          "Great job this year. See you next year",
        ],
      ],
      title: "Great job this year",
    },
  },
  entryAnniversary: {
    emoji: "🎂",
    title: "{years} years of recording",
    subtitles: [
      ["Remember your very first record?", "It's late. Get some rest"],
      [
        "Still up? It's your recording anniversary",
        "Almost dawn. Happy anniversary",
      ],
      [
        "Another year together with KuraNote",
        "Good morning. Happy recording anniversary",
      ],
      ["Every record is a footprint of the year", "Keeping it up is amazing"],
      ["Thanks for recording so faithfully", "Treat yourself"],
      ["Look back on this year's ledger", "Where did this year go?"],
      ["Recorded anything today?", "Celebrate with something tasty"],
      [
        "Thanks for always recording. Good night",
        "Let's keep recording next year",
      ],
    ],
  },
  countdown: {
    title:
      "{days, select, 1 {{name} is tomorrow} 7 {1 week until {name}} 14 {2 weeks until {name}} 30 {1 month until {name}} other {{days} days until {name}}}",
    subtitles: {
      slot0: {
        first: "{name} isn't far. Get some sleep first",
        second: "Celebrate {name} in your dreams first",
      },
      slot1: {
        first: "Almost dawn, and {name} is getting closer",
        second: "Sleep a bit more. {name} is waiting",
      },
      slot2: {
        first: "Good morning. {name} is getting closer",
        second: "Start the day with something to look forward to",
      },
      slot3: {
        first: "How will you spend {name}? Think it over",
        second: "Put what you want to buy on a list first",
      },
      slot4: {
        first: "After lunch, plan for {name}",
        second: "Set aside a budget for {name}?",
      },
      slot5: {
        first: "Busy? Still think about {name}",
        second: "On the way home, plan for {name}",
      },
      slot6: {
        first: "Plan {name} tonight?",
        second: "One day closer to {name}",
      },
      slot7: {
        first: "Sleep early and {name} gets closer",
        second: "Counting the days to {name}",
      },
    },
  },
  longAbsence: [
    {
      emoji: "👋",
      subtitle: "Let's start again with today's record",
      title: "Long time no see",
    },
    {
      emoji: "🌱",
      subtitle: "Missed a few? No worries. Add them when you remember",
      title: "Welcome back",
    },
  ],
  settings: {
    countries: {
      CN: "China",
      JP: "Japan",
      US: "United States",
    },
    enabled: "On",
    entry: "Home greeting",
    holidays: "Holidays",
  },
} as const satisfies LocaleMessages["homeGreeting"];
