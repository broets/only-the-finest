// Word packs. Each entry is a pair of similar words: "one|other".
// One is the secret word; the other is what the impostor gets in "Similar word" mode.
// A leading emoji is shown as a picture. Packs with pic:true have one on every word.
(function (root) {
  const PACKS = [
    { id: 'an', name: 'Animals', pic: true, words: [
      '🐶 Dog|🐺 Wolf', '🐱 Cat|🐯 Tiger', '🐴 Horse|🦓 Zebra', '🐰 Rabbit|🐿️ Squirrel', '🐸 Frog|🐢 Turtle',
      '🐝 Bee|🦋 Butterfly', '🦆 Duck|🐧 Penguin', '🐬 Dolphin|🦈 Shark', '🐘 Elephant|🦛 Hippo', '🐔 Chicken|🦃 Turkey',
      '🐮 Cow|🐐 Goat', '🐍 Snake|🦎 Lizard', '🐙 Octopus|🦀 Crab', '🐻 Bear|🐼 Panda', '🦉 Owl|🦅 Eagle',
      '🐌 Snail|🐛 Caterpillar', '🦒 Giraffe|🐫 Camel', '🐭 Mouse|🐹 Hamster'] },
    { id: 'fo', name: 'Food', pic: true, words: [
      '🍕 Pizza|🌮 Taco', '🍔 Hamburger|🌭 Hot dog', '🍎 Apple|🍐 Pear', '🍓 Strawberry|🍒 Cherries', '🍌 Banana|🍍 Pineapple',
      '🥞 Pancakes|🧇 Waffle', '🍝 Spaghetti|🍜 Noodle soup', '🥚 Egg|🥓 Bacon', '🍟 Fries|🥔 Potato', '🥕 Carrot|🥦 Broccoli',
      '🍉 Watermelon|🍇 Grapes', '🥪 Sandwich|🌯 Burrito', '🧀 Cheese|🧈 Butter', '🍞 Bread|🥐 Croissant', '🥗 Salad|🥣 Cereal',
      '🌽 Corn|🥒 Cucumber'] },
    { id: 'sw', name: 'Treats', pic: true, words: [
      '🍦 Ice cream|🍰 Cake', '🍪 Cookie|🧁 Cupcake', '🍩 Donut|🥧 Pie', '🍫 Chocolate|🍬 Candy', '🍭 Lollipop|🍯 Honey',
      '🍿 Popcorn|🥨 Pretzel', '🥤 Soda|🧃 Juice box', '🥛 Milk|☕ Hot chocolate', '🍮 Pudding|🍧 Shaved ice', '🍵 Tea|🍋 Lemonade'] },
    { id: 'go', name: 'Things that go', pic: true, words: [
      '🚗 Car|🚕 Taxi', '🚌 School bus|🚚 Truck', '🚲 Bicycle|🛴 Scooter', '✈️ Airplane|🚁 Helicopter', '🚀 Rocket|🛸 Flying saucer',
      '🚂 Train|🚇 Subway', '⛵ Sailboat|🛶 Canoe', '🚒 Fire truck|🚑 Ambulance', '🚜 Tractor|🏍️ Motorcycle', '🎈 Balloon|🪂 Parachute',
      '🛹 Skateboard|⛸️ Ice skates', '🚢 Cruise ship|⚓ Anchor'] },
    { id: 'ho', name: 'Around the house', words: [
      'Couch|Armchair', 'Refrigerator|Freezer', 'Toothbrush|Hairbrush', 'Pillow|Blanket', 'Bathtub|Shower', 'Microwave|Oven',
      'Lamp|Candle', 'Vacuum|Broom', 'Mirror|Window', 'Stairs|Ladder', 'Fork|Spoon', 'Clock|Calendar', 'Garage|Basement',
      'Doorbell|Alarm clock', 'Laundry basket|Trash can', 'Scissors|Tape', 'Umbrella|Raincoat', 'Remote control|Light switch'] },
    { id: 'pl', name: 'Places', words: [
      'Beach|Swimming pool', 'Library|Bookstore', 'Hospital|Dentist office', 'Zoo|Aquarium', 'Airport|Train station',
      'Movie theater|Concert hall', 'Grocery store|Farmers market', 'Campground|Cabin', 'Museum|Art gallery', 'Farm|Greenhouse',
      'Amusement park|Water park', 'Hotel|Summer camp', 'Castle|Lighthouse', 'Desert|Volcano', 'Gym|Playground', 'Barbershop|Nail salon'] },
    { id: 'jo', name: 'Jobs', words: [
      'Firefighter|Lifeguard', 'Teacher|Librarian', 'Chef|Baker', 'Astronaut|Pilot', 'Doctor|Veterinarian', 'Plumber|Electrician',
      'Farmer|Gardener', 'Magician|Clown', 'Detective|Spy', 'Judge|Referee', 'Photographer|Painter', 'Mail carrier|Pizza delivery driver',
      'Dentist|Barber', 'Coach|Principal', 'Ninja|Knight', 'Actor|News anchor'] },
    { id: 'sp', name: 'Sports and games', words: [
      'Soccer|Lacrosse', 'Basketball|Volleyball', 'Baseball|Kickball', 'Tennis|Ping-pong', 'Bowling|Mini golf', 'Skiing|Snowboarding',
      'Hockey|Figure skating', 'Swimming|Surfing', 'Gymnastics|Cheerleading', 'Chess|Checkers', 'Hide and seek|Tag', 'Football|Rugby',
      'Karate|Boxing', 'Archery|Darts', 'Tug of war|Arm wrestling', 'Trampoline|Bounce house', 'Jigsaw puzzle|Crossword', 'Frisbee|Yo-yo'] },
    { id: 'sc', name: 'School', words: [
      'Backpack|Lunchbox', 'Homework|Pop quiz', 'Recess|Gym class', 'Locker|Desk', 'Pencil|Marker', 'Field trip|Snow day',
      'Cafeteria|Classroom', 'Report card|Permission slip', 'Science fair|Talent show', 'Yearbook|Class photo', 'Glue stick|Eraser',
      'Spelling bee|Book report', 'Graduation|Prom', 'Substitute teacher|New student', 'Calculator|Ruler', 'Marching band|Choir'] },
    { id: 'na', name: 'Outdoors and weather', words: [
      'Snowman|Igloo', 'Thunderstorm|Tornado', 'Rainbow|Sunset', 'Waterfall|River', 'Mountain|Hill', 'Campfire|Fireworks',
      'Cactus|Pine tree', 'Moon|Star', 'Island|Peninsula', 'Mud|Quicksand', 'Snowball|Hail', 'Cave|Tunnel', 'Garden|Orchard',
      'Acorn|Pinecone', 'Fog|Smoke', 'Leaf pile|Haystack'] },
    { id: 'ce', name: 'Holidays and parties', words: [
      'Birthday|Anniversary', 'Halloween|Costume party', 'Thanksgiving|Family reunion', 'Christmas tree|Wreath', 'Gingerbread house|Candy cane',
      'New Year\'s Eve|Fourth of July', 'Valentine|Birthday card', 'Pumpkin|Scarecrow', 'Wedding|Graduation party', 'Piñata|Party hat',
      'Santa Claus|Elf', 'Stocking|Gift bag', 'Parade|Carnival', 'Sleepover|Camping trip', 'Easter egg|Chocolate bunny', 'Mistletoe|Holly'] },
    { id: 'st', name: 'Stories and legends', words: [
      'Dragon|Dinosaur', 'Unicorn|Pegasus', 'Mermaid|Siren', 'Vampire|Zombie', 'Wizard|Witch', 'Pirate|Viking', 'Ghost|Mummy',
      'Superhero|Sidekick', 'Robot|Alien', 'Fairy|Genie', 'Bigfoot|Loch Ness Monster', 'Giant|Ogre', 'Treasure map|Magic wand',
      'Time machine|Spaceship', 'Cinderella|Snow White', 'Haunted house|Dungeon'] },
    { id: 'te', name: 'Screens and tech', words: [
      'Selfie|Group photo', 'Text message|Voicemail', 'Password|Username', 'Headphones|Speaker', 'Laptop|Tablet', 'Emoji|Meme',
      'Podcast|Audiobook', 'Group chat|Video call', 'Charger|Battery', 'Wi-Fi|Bluetooth', 'Video game|Board game', 'Smartwatch|Fitness tracker',
      'Drone|Kite', 'Screenshot|Photocopy', 'Autocorrect|Spell check', 'Streaming show|Movie trailer'] },
    { id: 'mu', name: 'Music and shows', words: [
      'Guitar|Violin', 'Piano|Accordion', 'Drums|Tambourine', 'Karaoke|Lip sync', 'Concert|Music festival', 'Trumpet|Saxophone',
      'Ballet|Tap dance', 'Cartoon|Puppet show', 'Game show|Talk show', 'Encore|Standing ovation', 'Record player|Jukebox',
      'Drum solo|Guitar solo', 'Movie sequel|Movie remake', 'Stand-up comedy|Magic show'] },
    { id: 'ai', name: 'Working with Claude', words: [
      'Prompt|Search query', 'Context window|Short-term memory', 'Token|Syllable', 'Artifact|Attachment', 'Hallucination|Tall tale',
      'Agent|Intern', 'System prompt|House rules', 'Usage limit|Speed limit', 'Deep research|Term paper', 'Connector|Extension cord',
      'Terminal|Browser', 'Pull request|Permission form', 'Vibe coding|Improv', 'Chatbot|Pen pal', 'Skill|Recipe', 'Merge conflict|Family argument',
      'Bug|Typo', 'Copy and paste|Drag and drop'] }
  ];
  root.PACKS = PACKS;
  if (typeof module !== 'undefined') module.exports = { PACKS };
})(typeof window !== 'undefined' ? window : globalThis);
