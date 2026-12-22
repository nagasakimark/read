// More questions for every book, beyond "who" and "what". One line each:
//   book | type | English (read aloud) | Japanese shown under it | answer | wrong | wrong | pages that prove it
//     type infer / cause / feeling: options are  emoji english=にほんご
//   book | first / last / next N | right page | other pages      options are lines of the book
//   book | line | Japanese clue | right page | other pages       find the line that tells you
// The answer must follow from the words. A picture alone must not give it away.
// tools/test_books.mjs checks pages, options and wording. Review status is in docs/BOOK_REVIEW.md.
export const QUESTIONS = `
s1a | last | 3 | 1 2
s1a | infer | How many times did Sam sit at the end? | さいごに なんかい すわった？ | 3️⃣ three=3かい | 1️⃣ one=1かい | 2️⃣ two=2かい | 3
s2a | infer | Who naps? | おひるねを したのは だれ？ | 👨‍👩‍👦 all three=3にん みんな | 🧒 Tim=ティムだけ | 👧 Pam=パムだけ | 4
s2a | next 1 | 2 | 3 4
s2b | first | 1 | 2 4
s2b | infer | What do I do three times? | 3かい したことは なに？ | 🥤 sip=のむ | 🪑 sit=すわる | 😴 nap=ひるね | 3
s3a | cause | Why does the cat sit in the cap? | ねこは どこに すわりたかった？ | 🧢 in the cap=ぼうしの なか | 🛏️ on a bed=ベッドの うえ | 🎁 in a box=はこの なか | 2
s3a | first | 1 | 2 3
s3b | infer | Who is on the cot at the end? | さいごに ベッドに いるのは？ | 🧒🐶 Tom and dog=トムと いぬ | 🐷 pig=ぶただけ | 🐷🐶 pig and dog=ぶたと いぬ | 3 4
s3b | last | 4 | 1 2
s3c | line | 「さわらなかった」と わかる ぶんは？ | 3 | 1 2
s3c | infer | How many pets does Sam pat? | サムは なんびき なでた？ | 2️⃣ two=2ひき | 3️⃣ three=3びき | 1️⃣ one=1ぴき | 1 2 3
s4a | next 2 | 3 | 1 4
s4a | cause | Why did Ken get the hen? | ケンが にわとりを つかまえられたのは なぜ？ | 🏃 it ran to Ken=ケンの ほうへ はしってきた | 😴 it had a nap=ねていた | 🎩 the hat=ぼうしが あつかった | 3 4
s4b | line | 「ケンを おうえんする」 ぶんは？ | 4 | 1 3
s4b | infer | What are Meg and Ken doing? | ふたりは なにを している？ | 🏃 a race=かけっこ | 😴 a nap=ひるね | 🍳 lunch=ごはん | 1 2 3 4
s4c | cause | Why did Ken get a cup? | ケンが コップを とったのは なぜ？ | 🥵 it is hot=あついから | 🥶 it is cold=さむいから | 😴 bed=ねむいから | 1 2
s4c | first | 1 | 2 3
s5a | next 2 | 3 | 1 4
s5a | feeling | Is Bob kind to the bug? | ボブは むしに どうした？ | 👋 let it go=にがして あげた | 🏠 kept it=つれて かえった | 🚫 ran off=にげだした | 4
s5b | infer | How many things are in the bag? | かばんに いくつ はいっていた？ | 3️⃣ three=3つ | 2️⃣ two=2つ | 5️⃣ five=5つ | 2 3 4
s5b | last | 4 | 2 3
s5c | feeling | How is Bill at the end? | ビルの きもちは？ | 🙂 not sad=かなしくない | 😢 sad=かなしい | 😠 mad=おこっている | 4
s5c | cause | Why is Bill in bed? | ビルが ベッドに いるのは なぜ？ | 🤒 sick=びょうきだから | 🌙 night=よるだから | 🥱 up late=ねぼうしたから | 1 2
s5c | next 2 | 3 | 1 4
s6a | cause | Why did the fox run? | きつねが にげたのは なぜ？ | 🧑 Jack=ジャックが きたから | 🌧️ rain=あめが ふったから | 🐶 a dog=いぬが きたから | 2 3
s6a | line | 「つかまえられない」と わかる ぶんは？ | 4 | 1 2
s6b | infer | What can Zip do? | ジップが できることは どれ？ | 🐝 buzz=ブンブン いう | 🏊 swim=およぐ | 🎤 sing=うたう | 3
s6b | last | 4 | 1 2
s6c | infer | How do they feel? | ふたりは どんな きもち？ | 😄 glad=わくわく している | 😢 sad=かなしい | 😴 sleepy=ねむい | 3 4
s6c | first | 1 | 2 3
s7a | infer | Who has a farm bird? | とりを かっているのは だれ？ | 👧 Meg=メグ | 🧒 Ken=ケン | 🧑 Bob=ボブ | 1
s7a | line | 「ぼくは どうぶつが すき」と わかる ぶんは？ | 4 | 1 3
s7b | line | 「ほっている」と わかる ぶんは？ | 3 | 1 2
s7b | last | 4 | 2 3
s7b | infer | What do the bugs do in the mud? | むしは どろの なかで なにを する？ | 🐇 hop and dig=はねたり ほったり | 😴 nap=ねる | 🍽️ eat=たべる | 2 3
s7c | cause | Why does Tim hug Pam? | ティムが パムを ハグしたのは なぜ？ | 🫙 the jam=ジャムを くれたから | 🤕 hurt=けがを したから | 👋 bye=おわかれだから | 3 4
s7c | next 1 | 2 | 3 4
s8a | line | 「さかなの いる ばしょ」が わかる ぶんは？ | 2 | 1 3
s8a | last | 3 | 1 2
s8a | infer | Who has a wish? | ねがいごとを したのは だれ？ | 👦 Josh=ジョシュ | 🐟 the fish=さかな | 👧 Beth=ベス | 3
s8b | infer | What is Chuck? | チャックは どんな どうぶつ？ | 🐥 chick=ひよこ | 🐟 fish=さかな | 🐶 dog=いぬ | 1
s8b | last | 4 | 1 2
s8c | infer | How many things did Josh get? | ジョシュは いくつ かった？ | 2️⃣ two=2つ | 1️⃣ one=1つ | 5️⃣ five=5つ | 2 3
s8c | first | 1 | 2 3
s9a | infer | Is the bath hot or cold? | おふろの おゆは？ | ♨️ hot=あつい | 🧊 cold=つめたい | 🚫 no bath=おゆが ない | 2
s9a | line | 「おゆの ようす」が わかる ぶんは？ | 2 | 1 3
s9b | infer | What pen does Josh have? | ジョシュの ペンは どんな ペン？ | 🖍️ thick=ふとい ペン | 🖊️ thin=ほそい ペン | 🚫 no pen=ペンは ない | 2 4
s9b | next 1 | 2 | 3 4
s9c | infer | Who sat on the path? | みちに すわったのは？ | 👧🦋 both=ベスと ガの りょうほう | 👧 Beth=ベスだけ | 🐱 cat=ねこ | 1 2
s9c | line | 「ガの からだ」が わかる ぶんは？ | 3 | 1 2
s10a | line | 「もう うたった」と わかる ぶんは？ | 3 | 1 2
s10a | infer | What does the king like to do? | おうさまが することは？ | 🎤 sing=うたう | 🏊 swim=およぐ | 🍳 cook=りょうりする | 2 3
s10b | cause | Why does Beth go to the bank? | ベスが ぎんこうに いったのは なぜ？ | 💵 cash=おかねを とりに | 🍟 chips=ポテトを たべに | 🛁 a bath=おふろに はいりに | 1 2
s10b | last | 3 | 1 2
s10c | infer | What color is Chuck? | チャックは なにいろ？ | 🎀 pink=ピンク | ⚫ black=くろ | 🔴 red=あか | 3
s10c | first | 1 | 2 3
s11a | next 1 | 2 | 3 4
s11a | feeling | Do they like camp? | ふたりは キャンプを どう おもった？ | 😄 fun=たのしい | 😢 sad=かなしい | 😠 mad=いやだ | 4
s11b | infer | Who is with the hen? | にわとりと いっしょに いるのは？ | 🧒 Ken=ケン | 👧 Meg=メグ | 🐶 dog=いぬ | 3
s11b | cause | Why does the hen sit on the nest? | にわとりが すに いるのは なぜ？ | 😌 to rest=やすむため | 🏃 to run=はしるため | 🎤 to sing=うたうため | 1 2
s11b | last | 4 | 1 2
s11c | infer | Who has lunch? | おひるを たべたのは だれ？ | 👧👦 Meg and Josh=メグと ジョシュ | 👧 Meg=メグだけ | 👦 Josh=ジョシュだけ | 3
s11c | first | 1 | 2 4
s12a | cause | Why did Dan get a snack? | ダンが おやつを たべたのは なぜ？ | 🏊 he swam a lot=たくさん およいだから | 😴 he had a nap=ねていたから | 🌧️ rain=あめだから | 2 3 4
s12a | last | 4 | 1 2
s12b | infer | Who can skip and spin? | りょうほう できるのは だれ？ | 👧 Meg=メグ | 🧒 Ken=ケン | 🚫 no one=だれも いない | 1 2 3
s12b | line | 「たのしい」と わかる ぶんは？ | 4 | 1 2
s12c | cause | Why did Tom get a mop? | トムが モップを とったのは なぜ？ | 🥛 a spill=ミルクが こぼれたから | 🌧️ rain=あめだから | 🐶 a dog=いぬが きたから | 2 3 4
s12c | last | 4 | 1 2
s13a | next 3 | 4 | 1 2
s13a | infer | What did the cat fall off? | ねこは なにから おちた？ | 🧱 block=ブロック | 🛏️ bed=ベッド | 🌳 tree=き | 1 4
s13b | feeling | Why is Bob glad? | ボブが うれしいのは なぜ？ | 🍑🥛 plum and milk=ももと ミルクが あるから | 🎁 a gift=プレゼントが あるから | 🏆 a win=かったから | 2 3 4
s13b | first | 1 | 2 4
s13c | infer | What can the slug not do? | ナメクジが できないことは？ | 👏 clap=てを たたく | 🍌 slip=すべる | 🪨 sit=すわる | 3
s13c | line | 「きもち」が わかる ぶんは？ | 4 | 1 3
s14a | next 1 | 2 | 3 4
s14a | feeling | Are the frog and crab friends? | かえると かには どうなった？ | 😄 they had fun=いっしょに あそんだ | 😠 they were mad=けんかした | 😴 they had a nap=ねた | 3 4
s14b | infer | What does the truck bring? | トラックが はこんだ ものは？ | 🧳 a trunk=トランク | 🐟 fish=さかな | 🌳 a tree=き | 2
s14b | last | 4 | 1 2
s14c | infer | Who had the drum first? | たいこは だれから もらった？ | 🧒 Dan=ダン | 👧 Meg=メグ | 👦 Sam=サム | 4
s14c | line | 「たいこを くれた ひと」が わかる ぶんは？ | 4 | 1 2
s15a | cause | What does Dan do with the string? | ダンは ひもで なにを した？ | 🎸 strum=かきならした | 🎣 fish=つりを した | 🎁 a gift=プレゼントに した | 1 2
s15a | next 1 | 2 | 3 4
s15b | cause | Why is Tom wet? | トムが ぬれたのは なぜ？ | 💦 he splashed=みずを バシャバシャ したから | 🌧️ rain=あめだから | 🥛 milk=ミルクを こぼしたから | 1 2 3 4
s15b | last | 4 | 1 2
s15c | next 1 | 2 | 3 4
s15c | infer | What is for lunch? | おひるごはんは なに？ | 🦐 shrimp=えび | 🍟 chips=ポテト | 🥚 egg=たまご | 2 3 4
s16a | infer | When did they see the red sunset? | あかい そらを みたのは いつごろ？ | 🌇 end of the day=ゆうがた | 🌅 morning=あさ | 🏫 at school=がっこうの じかん | 4
s16a | next 2 | 3 | 1 4
s16b | cause | Why did Meg yell? | メグが さけんだのは なぜ？ | 🐟💦 it kicked=ナマズが あばれたから | 😴 sleepy=ねむかったから | 🏆 a win=ゆうしょう したから | 3 4
s16b | last | 5 | 1 3
s16c | next 2 | 3 | 1 4
s16c | feeling | Why was Dan glad? | ダンが うれしかったのは なぜ？ | 🎒 he got the backpack=リュックを もらったから | 🌞 sun=はれたから | 🐶 a dog=いぬが きたから | 3 4
s17a | infer | What did the seed grow into? | たねは なにに なった？ | 🌳 a tree=き | 🐝 a bee=はち | 🐟 a fish=さかな | 3 4
s17a | next 2 | 3 | 1 4
s17b | infer | When is Sam at the zoo at the end? | さいごは いつごろ？ | 🌙 night=よる | 🌅 morning=あさ | 🕛 lunch time=おひる | 4
s17b | last | 4 | 1 2
s17c | cause | Why did Meg wait? | メグが すぐに たべなかったのは なぜ？ | 🔥 too hot=あつすぎたから | 🧂 not good=おいしくないから | 🥄 no spoon=スプーンが ないから | 3 4
s17c | next 2 | 3 | 1 4
s17d | infer | Who will Sam see again? | サムは だれに 「またね」と いった？ | 🐑 the sheep=ひつじ | 🧒 Lee=リー | 🦒 a giraffe=キリン | 6
s17d | next 4 | 5 | 1 3
s18a | cause | Why did Sam and Meg run? | ふたりが はしったのは なぜ？ | 🚂 it can not wait=でんしゃが まってくれないから | 🐶 a dog=いぬが きたから | 🎁 a gift=プレゼントが あるから | 2 3
s18a | last | 4 | 1 2
s18b | infer | Is the goat cold? | やぎが きていた ものは？ | 🧥 a coat=コート | 🎩 a hat=ぼうし | 🧦 socks=くつした | 3
s18b | line | 「きもち」が わかる ぶんは？ | 4 | 1 2
s18c | feeling | Why is the snail glad? | かたつむりが うれしいのは なぜ？ | 🌧️ rain=あめが すきだから | 🏃 it can run=はしれるから | 🌞 sun=はれたから | 3 4
s18c | first | 1 | 2 3
s18d | cause | Why was the goat sad? | やぎが かなしかったのは なぜ？ | 🌧️ it was wet=ぬれて いたから | 🍽️ no food=ごはんが ないから | 🐶 a dog=いぬが いたから | 4
s18d | next 4 | 5 | 2 3
s19a | cause | Why does Dan have a light? | ダンが あかりを もっているのは なぜ？ | 🌃 it is night=よるだから | 🎂 a party=たんじょうびだから | 🌧️ rain=あめだから | 1 2
s19a | line | 「あかりの ようす」が わかる ぶんは？ | 3 | 1 2
s19b | cause | Why did the clown run to the cow? | ピエロが うしの ところへ いったのは なぜ？ | 🤝 to help=たすけるため | 🥛 to get milk=ミルクを もらうため | 🎉 to play=あそぶため | 2 3 4
s19b | last | 4 | 1 3
s19c | infer | Who gets the coin? | コインを とるのは だれ？ | 🧒 Dan=ダン | 👦 Tom=トム | 🤡 clown=ピエロ | 4
s19c | next 1 | 2 | 3 4
s19d | cause | Why is the owl his friend? | ふくろうが ともだちに なったのは なぜ？ | 🪙 it saw the coin=コインを みつけて くれたから | 🎤 it can sing=うたが じょうずだから | 🍽️ it gave food=ごはんを くれたから | 5 6
s19d | next 3 | 4 | 1 6
s20a | cause | Why can they see a star? | ほしが みえるのは なぜ？ | 🌑 it is dark=くらいから | 🏔️ on a hill=やまの うえだから | 🌞 it is sunny=はれだから | 2 3
s20a | line | 「ほしまでの とおさ」が わかる ぶんは？ | 4 | 1 3
s20b | infer | How did the cow get the corn? | うしは どうやって コーンを たべた？ | 👧 Meg took it=メグが もってきた | 🐄 it ran=じぶんで とりに いった | 🌧️ rain=あめで おちてきた | 3
s20b | next 2 | 3 | 1 4
s20c | cause | Why did they run to the barn? | なやへ はしったのは なぜ？ | ⛈️ the storm=あらしだから | 🐄 the cow=うしが いるから | 😴 a nap=ねむいから | 1 2 3
s20c | line | 「すぐに おわった」と わかる ぶんは？ | 4 | 1 2
s20d | cause | Why did they park the car in the barn? | くるまを なやに いれたのは なぜ？ | ⛈️ a storm=あらしが くるから | 🔧 to fix it=なおすため | 🌙 night=よるだから | 2 3
s20d | next 2 | 3 | 1 6
s21a | infer | Who sent the letter? | てがみを かいたのは だれ？ | 🧒 Dan=ダン | 👧 Meg=メグ | 👩 her sister=おねえさん | 3
s21a | feeling | Why is her sister glad? | おねえさんが うれしいのは なぜ？ | ✉️ a letter=てがみが きたから | 🍰 a cake=ケーキが あるから | 🌞 sun=はれたから | 2 3 4
s21a | next 1 | 2 | 3 4
s21b | infer | Where is the bee? | はちは どこに いる？ | 👂 near his ear=みみの ちかく | 🌳 in a tree=きの うえ | 🏠 in the house=いえの なか | 4
s21b | next 2 | 3 | 1 4
s21c | cause | Why does Meg hug the cat? | メグが ねこを だっこしたのは なぜ？ | 🤕 it got hurt=けがを したから | 🎂 a party=たんじょうびだから | 😠 it was bad=いたずらしたから | 2 3
s21c | last | 4 | 1 2
s21d | cause | Why did my brother look under a chair? | おにいさんが いすの したを みたのは なぜ？ | 👒 to find a hat=ぼうしを さがすため | 🐶 to see a dog=いぬを みるため | 🍔 to get a burger=ハンバーガーを とるため | 4 5
s21d | next 4 | 5 | 1 2
s22a | infer | What is the bunny like? | どんな うさぎ？ | 😄 not shy=はずかしがらない | 😳 shy=はずかしがりや | 😠 mad=おこりんぼう | 4
s22a | line | 「てんき」が わかる ぶんは？ | 2 | 1 3
s22b | infer | When is the sky dark? | そらが くらいのは いつ？ | 🌃 at night=よる | 🕛 at lunch=おひる | 🌅 morning=あさ | 4
s22b | last | 4 | 1 2
s22c | cause | Why does Meg try to dry the puppy? | メグが こいぬを ふくのは なぜ？ | 🟤 it is muddy=どろだらけだから | 🎀 to look good=おしゃれのため | 🥶 snow=ゆきが ふったから | 3 4
s22c | next 2 | 3 | 1 4
s22d | cause | Why was Meg happy again? | メグが また うれしく なったのは なぜ？ | 🐶 it came back=こいぬが かえってきたから | 🎁 a gift=プレゼントを もらったから | 🌞 sun=はれたから | 5 6
s22d | next 3 | 4 | 2 6
s23a | infer | Who made the cake? | ケーキを つくったのは だれ？ | 👦 Sam=サム | 👧 Meg=メグ | 🧔 Dad=おとうさん | 1
s23a | line | 「おおきさ」が わかる ぶんは？ | 4 | 1 2
s23b | feeling | Why did Tom run? | トムが はしったのは なぜ？ | 🐍 the snake=へびが いたから | 🌧️ rain=あめだから | 🏆 a race=きょうそうだから | 1 2 3
s23b | next 2 | 3 | 1 4
s23c | infer | How many kids ride? | なんにんで じてんしゃに のる？ | 5️⃣ five=5にん | 2️⃣ two=2にん | 3️⃣ three=3にん | 5
s23c | last | 5 | 1 2
s23d | cause | Why did Mike get a stick? | マイクが ぼうを とってきたのは なぜ？ | 🌲 to free the kite=たこを とるため | 🔥 to make a fire=ひを つけるため | 🐶 for the dog=いぬと あそぶため | 4 5 6
s23d | next 3 | 4 | 1 6
s24a | infer | Where is the note now? | メモは いま どこに ある？ | 🍦 in a cone=コーンの なか | 🛏️ in bed=ベッドの なか | 🪨 by a stone=いしの そば | 4
s24a | next 2 | 3 | 1 4
s24b | infer | How does the mule hum? | ラバは なにで きょくを ならす？ | 🧪 with a tube=くだで | 🥁 with a drum=たいこで | 🎸 with a string=ひもで | 2 3
s24b | last | 4 | 1 2
s24c | cause | Why do the kids laugh? | みんなが わらったのは なぜ？ | 🍦 the cone hat=コーンが ぼうしだから | 🐶 a dog=いぬが きたから | 💧 he got wet=ぬれたから | 1 2 3
s24c | next 1 | 2 | 3 4
s24d | cause | Why was Rex sad? | レックスが かなしかったのは なぜ？ | 🦴 no bone=ほねが なかったから | 🌧️ rain=あめだから | 🤒 sick=びょうきだから | 3 4
s24d | next 4 | 5 | 1 3
s25a | infer | Who plays? | あそんだのは だれ？ | 👧🧒 Meg and Dan=メグと ダン | 👧 Meg=メグだけ | 🧒 Dan=ダンだけ | 2 3
s25a | line | 「どんな ひか」が わかる ぶんは？ | 1 | 2 3
s25b | infer | What did Sam make from the clay? | ねんどで なにを つくった？ | 🍱 a tray=おぼん | 🥤 a cup=コップ | 🐷 a pig=ぶた | 1 2
s25b | first | 1 | 3 4
s25c | infer | Who can play in the hay? | ほしくさで あそべるのは？ | 🐔 the hen=にわとり | 🐶 the dog=いぬ | 🐱 the cat=ねこ | 3
s25c | last | 4 | 1 2
s25d | feeling | Why was it a fun day? | たのしい ひだったのは なぜ？ | 🐱 the cat came back=ねこが もどってきたから | 🍰 a cake=ケーキが あったから | 🏫 no school=がっこうが ないから | 5 6
s25d | next 3 | 4 | 1 6
s26a | infer | Who eats meat? | おにくを たべるのは だれ？ | 👧 she=おんなのこ | 👦 he=おとこのこ | 🐶 the dog=いぬ | 3
s26a | line | 「ばしょ」が わかる ぶんは？ | 1 | 2 3
s26b | feeling | Do I like the sea? | うみを どう おもっている？ | 😍 a dream=ゆめみたいに すてき | 😠 bad=きらい | 😴 sleepy=たいくつ | 4
s26b | next 1 | 2 | 3 4
s26c | infer | Can Meg open the gate now? | メグは いま もんを あけられる？ | 🫏 no, the donkey has the key=かぎを ろばに とられた | 🔑 yes, she has the key=かぎを もっている | 🚪 no gate=もんが ない | 4
s26c | next 2 | 3 | 1 4
s26d | cause | Why will we come back? | また きたいのは なぜ？ | 😄 it was fun=たのしかったから | 👒 a lost hat=ぼうしを なくしたから | 🌧️ rain=あめだったから | 6
s26d | next 2 | 3 | 1 5
s27a | cause | Why do they go home? | おうちへ かえったのは なぜ？ | 🥶 it is cold=さむいから | 🌙 it is night=よるだから | 🍽️ lunch=ごはんだから | 4
s27a | next 2 | 3 | 1 4
s27b | infer | Who said hi to the rainbow? | にじに 「ハイ」と いったのは？ | 🧒 the child=こども | 🐶 the dog=いぬ | 👩 Mom=おかあさん | 4
s27b | line | 「いろ」が わかる ぶんは？ | 2 | 1 3
s27c | cause | Why did Joe cry? | ジョーが ないたのは なぜ？ | 🔥 the pie was hot=パイが あつかったから | 🥧 no pie=パイが ないから | 🤕 he fell=ころんだから | 2 3 4
s27c | next 2 | 3 | 1 4
s27d | infer | What will Joe do? | ジョーは これから なにを する？ | ⛄ make one again=また つくる | 🏖️ go to the beach=うみへ いく | 🥧 eat pie=パイを たべる | 6
s27d | next 2 | 3 | 1 5
s28a | infer | Who sees the bird? | とりを みたのは だれ？ | 👧 the girl=おんなのこ | 👦 the boy=おとこのこ | 🐱 the cat=ねこ | 3
s28a | last | 4 | 1 2
s28b | infer | What does Meg have? | メグの あたらしい ものは？ | 👗 a skirt=スカート | 👕 a shirt=シャツ | 🧢 a cap=ぼうし | 3
s28b | line | 「シャツの いろ」が わかる ぶんは？ | 2 | 1 3
s28c | infer | What is the third word? | 3ばんめの ことばは？ | 🪱 worm=みみず | 🐦 bird=とり | 👧 girl=おんなのこ | 3
s28c | line | 「じょうずに できた」と わかる ぶんは？ | 4 | 1 2
s28d | cause | Why did the bird not eat the worm? | とりが みみずを たべなかったのは なぜ？ | 💗 it was kind=やさしい きもちに なったから | 🤒 it was sick=びょうきだから | 🏃 the worm ran=みみずが にげたから | 4 5
s28d | next 3 | 4 | 1 6
s29a | infer | Where is the mouse at the end? | ねずみは さいごに どこに いる？ | 🌱 on the ground=じめんの うえ | 🏠 in the house=いえの なか | 🌳 in a tree=きの うえ | 3 4
s29a | next 2 | 3 | 1 4
s29b | infer | What can the boy do? | おとこのこが できることは？ | ✏️ draw=えを かく | 🏊 swim=およぐ | 🍳 cook=りょうりする | 2
s29b | line | 「きもち」が わかる ぶんは？ | 4 | 1 3
s29c | infer | When did Paul see the hawk? | ポールが タカを みたのは いつ？ | 🌅 at dawn=よあけ | 🌃 at night=よる | 🕛 at lunch=おひる | 1 3
s29c | last | 4 | 1 2
s29d | cause | Why was the toy in the house? | おもちゃが いえに あったのは なぜ？ | 🐱 the cat got it=ねこが はこんだから | 👦 Roy took it in=ロイが いれたから | 🌧️ the rain=あめで ながれたから | 2 5
s29d | next 2 | 3 | 1 6
s30a | cause | Why is hot bread good now? | あつい パンが うれしいのは なぜ？ | 🥶 it is cold=さむい ひだから | 🌞 it is hot=あつい ひだから | 🎂 a party=たんじょうびだから | 2 3
s30a | last | 4 | 1 2
s30b | infer | What can we do at the circus? | サーカスで できることは？ | 💃 dance=おどる | 🏊 swim=およぐ | 😴 sleep=ねる | 4
s30b | line | 「まちの おおきさ」が わかる ぶんは？ | 1 | 2 3
s30c | infer | Who has the gem at the end? | さいごに ほうせきを つけているのは？ | 🦒 the giraffe=キリン | 👦 Chris=クリス | 🐱 a cat=ねこ | 4
s30c | next 2 | 3 | 1 4
s30d | cause | Why did we laugh? | みんなが わらったのは なぜ？ | 🍰 the clown fell in a cake=ピエロが ケーキに おちたから | 🐶 the dog ran=いぬが はしったから | 🌧️ rain=あめだから | 4
s30d | next 4 | 5 | 1 2
s31a | infer | What is in the photo? | しゃしんに うつったのは？ | 🐋 a whale=くじら | ⛄ a snowman=ゆきだるま | 🐶 a dog=いぬ | 3 4
s31a | next 2 | 3 | 1 4
s31b | cause | Why can the judge not catch the witch? | まじょが つかまらないのは なぜ？ | 💨 she can dodge=よけるのが じょうずだから | 😴 the judge is asleep=ねているから | 🌉 no bridge=はしが ないから | 3 4
s31b | next 1 | 2 | 3 4
s31c | cause | Why can the lamb climb now? | こひつじが のぼれるように なったのは なぜ？ | 🩹 I wrap the knee=ひざを てあてしたから | 🍽️ it ate=ごはんを たべたから | 😴 it had a nap=ねたから | 1 3 4
s31c | next 2 | 3 | 1 4
s31d | cause | Why did Phil go to the bridge? | フィルが はしへ いったのは なぜ？ | 📱 Ned rang him=ネッドが よんだから | 🏫 for school=がっこうだから | 🐶 to walk a dog=いぬの さんぽ | 2 3 4
s31d | next 4 | 5 | 1 2
s32a | infer | Where is the rabbit? | うさぎが すわったのは どこ？ | 🧻 on the napkin=ナプキンの うえ | 🧺 in the basket=かごの なか | 🌳 in a tree=きの うえ | 4
s32a | last | 4 | 1 2
s32b | infer | What can the robot do? | ロボットが できることは？ | 📮 open a mailbox=ポストを あける | 🍳 cook=りょうりする | 🎤 sing=うたう | 2
s32b | line | 「ロボットの ふく」が わかる ぶんは？ | 3 | 1 2
s32c | infer | What is funny in the bucket? | バケツの なかに いたのは？ | 🐠 a goldfish=きんぎょ | 🐸 a frog=かえる | 🧤 a mitten=てぶくろ | 4
s32c | next 2 | 3 | 1 4
s32d | cause | Why did the rabbit hide? | うさぎが かくれたのは なぜ？ | 🤖 the robot came=ロボットが こわかったから | 🌧️ rain=あめだから | 🎉 a game=かくれんぼだから | 2 3 4
s32d | feeling | How did it end? | さいごは どうなった？ | 😄 they had fun=なかよく なった | 😢 they were sad=かなしく なった | 😠 they were mad=けんかした | 5 6
s32d | next 1 | 2 | 4 6
s33a | infer | What is the turtle going to eat? | かめの テーブルに あるのは？ | 🍎 an apple=りんご | 🍌 a banana=バナナ | 🍕 a pizza=ピザ | 1 3
s33a | line | 「ひとりぼっちじゃない」と わかる ぶんは？ | 4 | 1 2
s33b | infer | What did the baby do at the end? | あかちゃんは さいごに どうした？ | 😴 it slept=ねむった | 😢 it cried=ないた | 😆 it had a giggle=わらった | 4
s33b | next 2 | 3 | 1 4
s33c | infer | What will they do next? | このあと なにを する？ | 🍽️ eat=たべる | 😴 sleep=ねる | 🏃 run=はしる | 4
s33c | first | 1 | 2 4
s33d | infer | How does the turtle feel at first? | かめは はじめ どう おもった？ | 🤔 what is it=なんだろう？ | 😠 mad=おこった | 😴 sleepy=ねむい | 3
s33d | next 3 | 4 | 1 6
s34a | infer | Who will win a race? | かけっこを したら どちらが かちそう？ | 🐰 the rabbit=うさぎ | 🐢 the turtle=かめ | 🐶 the dog=いぬ | 1 2 3 4
s34a | line | 「かめが ゆっくり」と わかる ぶんは？ | 4 | 1 3
s34b | infer | How does Dan help? | ダンは どんな おてつだいを する？ | 📦 fill the boxes=はこに つめる | 🍽️ get the dishes=おさらを はこぶ | 🧹 mop=そうじ | 2
s34b | last | 4 | 1 2
s34c | infer | Which tree is the strongest? | いちばん つよい きは どれ？ | 🏞️ by the lake=みずうみの きの ほう | 🌳 this tree=この き | 🌲 that tree=あの き | 1 2 3
s34c | next 2 | 3 | 1 4
s34d | cause | Why did Sam win? | サムが かったのは なぜ？ | 🐌 he did not stop=やすまなかったから | 💨 he is faster=あしが はやいから | 🎁 Tom let him=トムが ゆずったから | 4 5 6
s34d | next 3 | 4 | 1 6
s35a | feeling | Why is the cat unhappy? | ねこが ごきげんななめなのは なぜ？ | 📦 it was in the box=はこの なかに いたから | 🌧️ it was wet=ぬれたから | 🐶 a dog came=いぬが きたから | 3 4
s35a | first | 1 | 2 4
s35b | cause | Why does Tom replay the game? | トムが もういちど あそぶのは なぜ？ | 😢 he did not win=まけたから | 🏆 he did win=かったから | 🌧️ rain=あめだから | 2 3
s35b | last | 4 | 1 2
s35c | feeling | Why am I happy at the end? | さいごに うれしく なったのは なぜ？ | 🧁 a cupcake=カップケーキが あるから | 🌧️ the rain=あめが すきだから | 🎮 a game=ゲームを したから | 3 4
s35c | next 2 | 3 | 1 4
s35d | cause | Why did they read the plan? | せつめいを よんだのは なぜ？ | 🪁 to fix the kite=たこを くみたてるため | 📚 for school=しゅくだいだから | 🎁 to wrap it=つつむため | 3 4 5
s35d | next 2 | 3 | 1 6
s36a | infer | What do the kids do? | こどもたちは なにを している？ | 👏 clap=てを たたいている | 🏊 swim=およいでいる | 😴 sleep=ねている | 4
s36a | line | 「いぬが していること」が わかる ぶんは？ | 3 | 1 2
s36b | infer | Where do they take the cake? | ケーキを どこへ もっていく？ | 🏞️ the lake=みずうみ | 🏫 school=がっこう | 🏥 the hospital=びょういん | 2 4
s36b | first | 1 | 2 4
s36c | infer | Who is happier than Dan? | ダンより うれしいのは だれ？ | 👧 Meg=メグ | 🐱 a cat=ねこ | 🚫 no one=だれも いない | 1 2
s36c | line | 「いちばん」が わかる ぶんは？ | 3 | 1 2
s36d | feeling | What is Kim like? | キムは どんな こ？ | 💗 kind=やさしい | 😠 mad=おこりんぼう | 😴 lazy=なまけもの | 5 6
s36d | next 3 | 4 | 1 6
s37a | infer | What is in the picture? | えに かいて あるのは？ | 🚂 a train=でんしゃ | 🐶 a dog=いぬ | 🏖️ a beach=うみ | 4
s37a | line | 「えきの おおきさ」が わかる ぶんは？ | 2 | 1 3
s37b | infer | What color is the creature? | いきものは なにいろ？ | 🔴 red=あか | 🟢 green=みどり | ⚫ black=くろ | 3
s37b | last | 4 | 1 2
s37c | infer | How do they go? | なにに のって いく？ | 🚂 by train=でんしゃ | ✈️ by jet=ひこうき | 🚗 by car=くるま | 2
s37c | next 2 | 3 | 1 4
s37d | infer | Who has the picture now? | えは いま だれが もっている？ | 👩 my mother=おかあさん | 🧒 me=わたし | 🧔 my dad=おとうさん | 5
s37d | next 3 | 4 | 1 6
s38a | infer | What is the weather like? | どんな てんき？ | 🌞 sunny=はれ | 🌧️ rainy=あめ | ⛄ snowy=ゆき | 3 5
s38a | line | 「しぜんが みられる ばしょ」が わかる ぶんは？ | 6 | 1 2
s38b | infer | Why does Meg like school? | メグが がっこうを すきなのは なぜ？ | 👩‍🏫 a kind teacher=せんせいが やさしいから | 🍰 cake=ケーキが あるから | 😴 a nap=ひるねが できるから | 1 3
s38b | next 4 | 5 | 1 2
s38c | cause | Why does Dan have a jacket? | ダンが ジャケットを きているのは なぜ？ | 🥶 it is cold=さむいから | 🌧️ rain=あめだから | 🎉 a party=パーティーだから | 1 4
s38c | last | 6 | 1 4
s38d | infer | Who goes on the trip? | たびに いったのは だれ？ | 🤖👧 a robot and a girl=ロボットと おんなのこ | 👦🐶 a boy and a dog=おとこのこと いぬ | 👨‍🚀 a man=おとこの ひと | 2
s38d | next 3 | 4 | 1 6
s38e | cause | Why did they stick the picture on a tree? | えを きに はったのは なぜ？ | 🏠 to find its home=おうちを さがすため | 🎨 to look good=かざりの ため | 🎂 a party=たんじょうびだから | 4 5 6 7
s38e | feeling | How did it end for Meg? | メグは さいごに どうなった？ | 👫 she got a friend=ともだちが できた | 🐱 she kept the kitten=こねこを かった | 😢 she was alone=ひとりぼっちに なった | 8
s38e | next 5 | 6 | 1 2
s38f | infer | Is the moon trip real? | つきへ いったのは ほんとう？ | 🎭 a game=ごっこあそび | 🚀 a real rocket=ほんものの ロケット | 📺 on television=テレビの はなし | 1 4 8
s38f | cause | Why did they run home? | はしって かえったのは なぜ？ | 🍽️ dinner time=ばんごはんだから | 👽 the green man=みどりの ひとが こわいから | 🌧️ rain=あめだから | 7 8
s38f | next 4 | 5 | 1 2
`;

// Japanese shown under the first questions, which are written with the books in stories.mjs.
export const LITERAL_JA = `
s1a すわったのは だれ？
s2a みんなは なにを する？
s2b さいごに なにを する？
s3a ぼうしの なかに すわったのは？
s3b いぬは なにに のった？
s3c サムが なでなかったのは？
s4a にわとりは なにを もらった？
s4b メグが できることは？
s4c あつく なったのは なに？
s5a むしは どこに おちた？
s5b かばんの なかに あるのは？
s5c ビルは どこに いる？
s6a きつねは どこに すわった？
s6b ジップは なに？
s6c ふたりは なにに のった？
s7a ぶたを かっているのは？
s7b むしは どこに いる？
s7c パムが すきなのは？
s8a おさらに いるのは？
s8b チャックは なにに のった？
s8c ジョシュは どこに いる？
s9a ベスは どこに いる？
s9b ほそい ペンは だれの？
s9c みちに すわったのは？
s10a おうさまが もっているのは？
s10b ベスは どこに いる？
s10c チャックは なにに すわった？
s11a ふたりは なにを たてた？
s11b にわとりは どこに すわった？
s11c メグが もっているのは？
s12a ダンが できることは？
s12b ケンが できることは？
s12c トムは なにを もってきた？
s13a ブロックに すわったのは？
s13b ボブは なにを てに いれた？
s13c いわに すわったのは？
s14a いわに すわったのは？
s14b トムが もっているのは？
s14c メグが できることは？
s15a ダンは なにを てに いれた？
s15b トムは なにを している？
s15c メグは なにを とった？
s16a どこで やすんだ？
s16b メグは なにを つかまえた？
s16c ケンは なにに つめた？
s17a はちは どこに すわった？
s17b サムは どこに いる？
s17c メグは なにを もってきた？
s17d リーと サムは どこへ いった？ | プールに いたのは？
s18a あめの なかに いたのは？
s18b ふねに のったのは？
s18c みちに いたのは？
s18d ふねに のったのは？ | やぎの さいごの きもちは？
s19a ダンが もっているのは？
s19b すわりこんだのは？
s19c あぶらに おちたのは？
s19d おとこの ひとが なくしたのは？ | コインを みつけたのは？
s20a ふたりは どこへ いった？
s20b メグは どこに いる？
s20c つよく ふっているのは？
s20d くるまは どこへ？ | さいごに そらに あるのは？
s21a おねえさんが もっているのは？
s21b ダンは どこに すわった？
s21c けがを したのは？
s21d おねえさんが なくしたのは？ | ぼうしは どこに あった？
s22a うれしいのは だれ？
s22b そらを とべるのは？
s22c ふざけんぼうは だれ？
s22d こいぬが もってきたのは？ | こいぬが いなくなった とき、メグの きもちは？
s23a サムは なにを やく？
s23b へびは どこに いる？
s23c ダンが のれるのは？
s23d たこは どこに ひっかかった？ | マイクが つかったのは？
s24a ピートが かくしたのは？
s24b かわいいのは だれ？
s24c トムの ぼうしは なに？
s24d レックスは ほねを どこに かくした？ | レックスは なにで さがした？
s25a メグは なにを する？
s25b はいいろの ものは？
s25c ほしくさに いられるのは？
s25d ふたりは どこで あそんだ？ | ねこは なにいろ？
s26a なにを たべる？
s26b うみで およげるのは？
s26c メグが もっているのは？
s26d ちかくに きたのは？ | みんなは どこへ いった？
s27a つめたいのは なに？
s27b そらに あるのは？
s27c ジョーが もっていたのは？
s27d ふたりは なにを つくった？ | ゆきだるまが かなしく なったのは なにの せい？
s28a あおいのは なに？
s28b あたらしいのは なに？
s28c 1ばんめの ことばは？
s28d とりが みつけたのは？ | とりは さいごに どこへ？
s29a ねずみは どこに いる？
s29b おとこのこが もっているのは？
s29c タカを みたのは だれ？
s29d ロイの おもちゃは なに？ | おもちゃを もっていたのは？
s30a おさらの うえに あるのは？
s30b まちに あるのは？
s30c クリスに みえるのは？
s30d ピエロは なにに おちた？ | はやく はしったのは？
s31a フィルが もっているのは？
s31b まじょは どこに いる？
s31c ひざを けがしたのは？
s31d フィルは どこへ いった？ | フィルは なにを つった？
s32a かごの なかに あるのは？
s32b にわに いるのは？
s32c ゆきだるまが もっているのは？
s32d うさぎは どこに かくれた？ | ロボットが もっていたのは？
s33a むらさきなのは だれ？
s33b あわを みているのは？
s33c パンダが もっているのは？
s33d みずたまりから でてきたのは？ | あわを つくったのは？
s34a はやいのは どっち？
s34b おてつだいを するのは？
s34c いちばん ふるい きは どこ？
s34d さいしょに ついたのは？ | トムは とちゅうで なにを した？
s35a ごきげんななめなのは？
s35b トムは なにを もういちど する？
s35c ダンは なにの つつみを あける？
s35d はこの なかみは？ | メグを てつだったのは？
s36a ほっているのは だれ？
s36b メグは なにを やいている？
s36c いちばん うれしいのは？
s36d ころんだのは だれ？ | キムは なにを した？
s37a みんなは どこに いる？
s37b こうえんに いるのは？
s37c どこで でんしゃに のる？
s37d みんなは どこへ いった？ | わたしは なにを とった？
s38a ジャングルに いるのは？ | ねているのは だれ？
s38b うれしいのは だれ？ | なにの ほんを よんだ？
s38c つめたいのは なに？ | じめんに つもるのは？
s38d じめんに あるのは？ | なにを とった？
s38e メグは こねこを どこで みつけた？ | メグは こねこに なにを あげた？
s38f なにで ロケットを つくった？ | ロケットは どこへ いった？
`;
