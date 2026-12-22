// Units 39-46: everyday words, questions and longer books (A1_PLAN.md).
// Topics follow Let's Try 1-2 and New Horizon Elementary 5-6. The sentences and stories are our own.
// words: three lessons, each a list of  word|にほんご|picture  (no picture when a picture would not settle the meaning)
// lines: three per lesson:  sentence|picture|にほんご|word to leave out
// talk:  two per lesson:  question|にほんご|answer|wrong|wrong|にほんご of the answer
// books: title, topic, pages [text, picture], questions in the format of questions.mjs without the book id.
//   Questions about a line use the first sentence of each page.
export const TOPICS = [
{ id:39, name:'about me', ja:'わたしの こと', title:'About me: family, likes, can and can’t', words:[
  `I'm|わたしは 〜です| ; don't|〜しない| ; can't|〜できない| ; it's|それは 〜です| ; want|ほしい| ; favorite|いちばん すきな|💖 ; birthday|たんじょうび|🎂 ; color|いろ|🎨 ; music|おんがく|🎵 ; our|わたしたちの|`,
  `family|かぞく|👨‍👩‍👧‍👦 ; father|おとうさん|👨 ; grandfather|おじいさん|👴 ; grandmother|おばあさん|👵 ; soccer|サッカー|⚽ ; baseball|やきゅう|⚾ ; basketball|バスケットボール|🏀 ; tennis|テニス|🎾 ; ball|ボール| `,
  `because|〜だから| ; very|とても| ; great|すばらしい| ; bad|わるい・へたな| ; small|ちいさい| ; tall|せが たかい| ; young|わかい| ; friendly|ひとなつっこい| ; brave|ゆうかんな|🦸`],
  lines:[
  `My favorite color is blue.|🔵|いちばん すきな いろは あおです。|favorite`,`I don't like milk.|🥛|ぎゅうにゅうは すきじゃない。|don't`,`My birthday is in May.|🎂|たんじょうびは 5がつです。|birthday`,
  `My father is a teacher.|👨‍🏫|おとうさんは せんせいです。|father`,`I play soccer with my friend.|⚽|ともだちと サッカーを する。|soccer`,`This is my family.|👨‍👩‍👧‍👦|これは わたしの かぞくです。|family`,
  `I am happy because it is sunny.|☀️|はれているから うれしい。|because`,`My brother is very tall.|📏|おにいさんは とても せが たかい。|tall`,`The brave girl can climb the tree.|🌳|ゆうかんな おんなのこは きに のぼれる。|brave`],
  talk:[
  `What color do you like?|なにいろが すき？|I like red.|I'm ten.|It's sunny.|あかが すき。`,`Can you swim?|およげる？|No, I can't.|I like blue.|It's a fish.|ううん、およげない。`,
  `Who is this?|この ひとは だれ？|This is my grandmother.|It's my birthday.|I play tennis.|わたしの おばあさんです。`,`Do you play baseball?|やきゅうを する？|Yes, I do.|It's a ball.|He is tall.|うん、するよ。`,
  `Why do you like May?|なぜ 5がつが すきなの？|Because my birthday is in May.|It's my father.|I can't swim.|たんじょうびが あるから。`,`How old are you?|なんさい？|I'm ten.|I'm very happy.|It's small.|10さいです。`],
  books:[
  { id:'s39a', title:'My Name Is Meg', topic:'family', pages:[
    [`Hi! I'm Meg. I live in a small town by the sea.`,'👧🌊'],[`My birthday is in May. I like May because it is sunny.`,'🎂☀️'],[`This is my family. My father is tall, and my mother is very kind.`,'👨‍👩‍👧‍👦'],
    [`I have one brother. His name is Dan. He is six.`,'👦'],[`Dan likes baseball, but he can't catch the ball yet.`,'⚾'],[`I don't play baseball. I like music. I can sing.`,'🎵'],
    [`My favorite color is blue. It's the color of the sea.`,'🔵🌊'],[`My grandmother sings with me. She is great!`,'👵🎶'],[`We are a happy family. Do you like music too?`,'😊🎵']],
    qs:`literal | Who is six? | 6さいなのは だれ？ | 👦 Dan=ダン | 👧 Meg=メグ | 👵 grandmother=おばあさん | 4
literal | What does Meg like? | メグが すきなのは？ | 🎵 music=おんがく | ⚾ baseball=やきゅう | 🎾 tennis=テニス | 6
cause | Why does Meg like May? | なぜ 5がつが すきなの？ | ☀️ It is sunny.=はれるから | 🎵 She can sing.=うたえるから | ⚾ Dan plays baseball.=やきゅうが あるから | 2
line | メグの すきな いろが わかるのは？ | 7 | 2 6
order next 3 | 4 | 8 6` },
  { id:'s39b', title:'The New Boy', topic:'school', pages:[
    [`A new boy is in my class. His name is Sam.`,'👦🏫'],[`Sam is from a big city. He is tall, but he is very shy.`,'🏙️'],[`He sits alone at lunch. He looks sad.`,'😔🍱'],
    [`"Hi, I'm Ken," I say. "Do you like soccer?"`,'👋⚽'],[`"Yes, I do," says Sam. "It's my favorite game!"`,'⚽💖'],[`We run out and play soccer. Sam is fast. He is great!`,'🏃⚽'],
    [`"Can you play basketball too?" I ask. "No, I can't," he says.`,'🏀'],[`"Don't be sad. I'm bad at basketball too," I say. We laugh.`,'😄🏀'],[`Now Sam is not shy. He is my friend.`,'🤝']],
    qs:`literal | What is Sam's favorite game? | サムの いちばん すきな あそびは？ | ⚽ soccer=サッカー | 🏀 basketball=バスケットボール | ⚾ baseball=やきゅう | 4 5
literal | Where is Sam from? | サムは どこから きた？ | 🏙️ a big city=おおきな まち | 🌊 the sea=うみ | 🏫 my class=わたしの クラス | 2
feeling | How does Sam feel at the end? | さいごに サムは どんな きもち？ | 😊 happy with a friend=ともだちが できて うれしい | 😔 sad and alone=ひとりで かなしい | 😡 mad at Ken=ケンに おこっている | 9
line | ひとりぼっちだと わかるのは？ | 3 | 1 6
order last | 9 | 3 5` },
  { id:'s39c', title:'My Grandfather Is Great', topic:'family', pages:[
    [`My grandfather is old, but he is very strong.`,'👴💪'],[`He gets up with the sun and feeds his hens.`,'🌅🐔'],[`When he was young, he was a tennis player.`,'🎾'],
    [`He was small, but he was brave and fast.`,'🏃'],[`He has a big gold cup at home.`,'🏆'],[`Now he can't run fast because his leg is bad.`,'🦵'],
    [`So he helps me. He throws the ball, and I hit it back.`,'🎾👦'],[`"Don't stop!" he shouts. "You are getting better!"`,'📣'],[`He is my favorite teacher.`,'👴💖']],
    qs:`literal | What was he when he was young? | わかい とき なにを していた？ | 🎾 a tennis player=テニスの せんしゅ | 👨‍🏫 a teacher=せんせい | 🎤 a singer=かしゅ | 3
literal | What does he have at home? | いえに あるものは？ | 🏆 a big gold cup=おおきな きんの カップ | 🎸 a guitar=ギター | 🚲 a new bike=あたらしい じてんしゃ | 5
cause | Why can't he run fast now? | いま はやく はしれないのは なぜ？ | 🦵 His leg is bad.=あしが わるいから | 😴 He is sleepy.=ねむいから | 🐔 He feeds his hens.=にわとりが いるから | 6
line | おじいさんが まごに おしえているのは？ | 7 | 2 5
order next 7 | 8 | 1 5` }] },
{ id:40, name:'my day', ja:'わたしの いちにち', title:'My day: time, how often, daily routine', words:[
  `breakfast|あさごはん|🥣 ; always|いつも| ; usually|たいてい| ; sometimes|ときどき| ; never|ぜったい〜しない| ; every|まい〜・ぜんぶの| ; today|きょう| ; walk|あるく|🚶 ; egg|たまご|🥚`,
  `seven|7|7️⃣ ; eight|8|8️⃣ ; eleven|11| ; twelve|12| ; thirteen|13| ; thirty|30| ; twenty|20| ; o'clock|〜じ|🕐 ; study|べんきょうする|📖 ; watch|みる・うでどけい|⌚ ; TV|テレビ|📺`,
  `homework|しゅくだい|📝 ; before|〜の まえに| ; practice|れんしゅうする| ; talk|はなす|💬 ; listen|きく|👂 ; busy|いそがしい| ; tired|つかれた|😩 ; hungry|おなかが すいた|🤤 ; let's|〜しよう| ; doesn't|〜しない|`],
  lines:[
  `I eat breakfast at seven.|🥣|7じに あさごはんを たべる。|breakfast`,`He never drinks milk.|🥛|かれは ぜったい ぎゅうにゅうを のまない。|never`,`I walk to school every day.|🚶|まいにち あるいて がっこうへ いく。|walk`,
  `It is eight o'clock.|🕗|8じです。|o'clock`,`We study at eleven.|📖|11じに べんきょうする。|study`,`She likes to watch TV.|📺|かのじょは テレビを みるのが すき。|watch`,
  `I do my homework before dinner.|📝|ばんごはんの まえに しゅくだいを する。|before`,`The dog is hungry.|🐶|いぬは おなかが すいている。|hungry`,`I was tired after the game.|😩|しあいの あと つかれていた。|tired`],
  talk:[
  `What do you eat for breakfast?|あさごはんに なにを たべる？|I usually eat eggs.|I walk to school.|It's twenty.|たいてい たまごを たべる。`,`Do you walk to school?|がっこうへ あるいて いく？|Yes, every day.|It's breakfast.|I like eggs.|うん、まいにち。`,
  `What time is it?|いま なんじ？|It's eight o'clock.|I'm eight.|I watch TV.|8じです。`,`What time do you get up?|なんじに おきる？|I get up at seven.|It's seven books.|I study with Ken.|7じに おきる。`,
  `How are you?|げんき？|I'm tired.|I'm Ken.|I'm from the city.|つかれているよ。`,`Let's play soccer!|サッカーを しよう！|Yes, let's!|I'm twelve.|It's homework.|うん、しよう！`],
  books:[
  { id:'s40a', title:"Ken's Busy Day", topic:'home', pages:[
    [`Ken always gets up at seven. He is sleepy.`,'⏰😪'],[`He eats breakfast. Today it is eggs and toast.`,'🍳🍞'],[`He walks to school with Dan. They talk about soccer.`,'🚶💬'],
    [`After school, Ken has soccer practice. He runs and runs.`,'⚽🏃'],[`When he gets home at six, he is tired and hungry.`,'🏠😩'],[`"Do your homework before dinner," says his mother.`,'👩📝'],
    [`Ken sits at his desk. He opens his book and reads one page.`,'📖'],[`Then the room is silent. His mother looks in.`,'🚪👀'],[`Ken is asleep on his book! It was a very busy day.`,'😴📚']],
    qs:`literal | What does Ken eat for breakfast? | あさごはんは なに？ | 🍳 eggs and toast=たまごと トースト | 🍚 rice and fish=ごはんと さかな | 🍜 soup=スープ | 2
literal | Who walks to school with Ken? | ケンと がっこうへ いくのは？ | 👦 Dan=ダン | 👩 his mother=おかあさん | 👧 Meg=メグ | 3
cause | Why is the room silent? | へやが しずかなのは なぜ？ | 😴 Ken is asleep.=ケンが ねているから | ⚽ Ken is playing soccer.=サッカーを しているから | 🍽️ Ken is eating.=たべているから | 8 9
line | つかれて かえってきたのは？ | 5 | 3 7
order next 4 | 5 | 2 8` },
  { id:'s40b', title:'Grandmother Never Sleeps Late', topic:'family', pages:[
    [`My grandmother never sleeps late. She gets up at five every day.`,'👵⏰'],[`First she walks in the park. It is still dark.`,'🚶🌙'],[`At six she makes rice and fish for breakfast.`,'🍚🐟'],
    [`Sometimes I help her, but I usually drop the eggs!`,'🥚💥'],[`She doesn't get mad. She just smiles.`,'😊'],[`Before lunch, she works in her garden. She talks to her flowers.`,'🌷💬'],
    [`"Do they listen to you?" I ask. "Yes, always," she says.`,'👂🌷'],[`When she watches TV after lunch, she never sees the end.`,'📺'],[`Why? Because she is asleep by two o'clock!`,'😴🕑']],
    qs:`literal | Who talks to flowers? | おはなに はなしかけるのは？ | 👵 grandmother=おばあさん | 👨 father=おとうさん | 👦 Ken=ケン | 1 6
literal | What do I usually drop? | わたしが よく おとすのは？ | 🥚 eggs=たまご | 🍚 rice=ごはん | 🌷 flowers=はな | 4
cause | Why does she never see the end? | テレビを さいごまで みないのは なぜ？ | 😴 She is asleep.=ねてしまうから | 🌷 She works in the garden.=にわしごとを するから | 🐟 She makes fish.=さかなを やくから | 8 9
line | おこらないと わかるのは？ | 5 | 2 8
order first | 1 | 3 6` },
  { id:'s40c', title:'The Clock That Stopped', topic:'school', pages:[
    [`There is a big old clock in our school. It is always right.`,'🕰️🏫'],[`Today it says eleven o'clock. We have lunch at twelve. We are hungry.`,'🕚🤤'],[`We study math. We wait. The clock still says eleven.`,'➕🕚'],
    [`"Is it lunch time?" asks Meg. "Not yet," says our teacher.`,'🙋👨‍🏫'],[`We read. We sing. I look again. It still says eleven!`,'📖🎶'],[`"The clock doesn't work!" I shout. "It stopped!"`,'😲🕰️'],
    [`Our teacher looks at his watch. It's twelve twenty!`,'⌚'],[`"Let's run!" he says. "Lunch ends at twelve thirty!"`,'🏃🍱'],[`We eat very fast. Now we always check the time.`,'🍱⏱️']],
    qs:`literal | What does the teacher look at? | せんせいが みたものは？ | ⌚ his watch=うでどけい | 📺 the TV=テレビ | 📱 his phone=でんわ | 7
literal | What do we study? | なにを べんきょうした？ | ➕ math=さんすう | 🎨 art=ずこう | 🎵 music=おんがく | 3
infer | What was wrong? | なにが おかしかった？ | 🕰️ The clock stopped.=とけいが とまっていた | 👨‍🏫 The teacher was sick.=せんせいが びょうきだった | 🍱 There was no lunch.=おべんとうが なかった | 6
line | とけいが こわれたと きづいたのは？ | 6 | 1 8
order last | 9 | 1 5` }] },
{ id:41, name:'my school', ja:'わたしの がっこう', title:'School: days, subjects, places', words:[
  `Monday|げつようび| ; Tuesday|かようび| ; Wednesday|すいようび| ; Thursday|もくようび| ; Friday|きんようび| ; Saturday|どようび| ; or|または| ; English|えいご| ; science|りか|🔬`,
  `classroom|きょうしつ|🏫 ; library|としょかん|📚 ; playground|こうてい|🛝 ; notebook|ノート|📓 ; eraser|けしゴム| ; ruler|じょうぎ|📏 ; sorry|ごめんね|🙇 ; isn't|〜ではない| ; where|どこ|`,
  `easy|かんたんな| ; difficult|むずかしい| ; interesting|おもしろい| ; different|ちがう| ; question|しつもん|❓ ; orange|オレンジ|🍊 ; children|こどもたち|🧒👧 ; computer|コンピューター|💻 ; answer|こたえ|✅`],
  lines:[
  `We have English on Friday.|🔤|きんようびに えいごが ある。|English`,`I like science.|🔬|りかが すき。|science`,`Is it Monday or Tuesday?|📅|げつようび？ それとも かようび？|or`,
  `The library is big.|📚|としょかんは おおきい。|library`,`I have a new notebook.|📓|あたらしい ノートを もっている。|notebook`,`We run in the playground.|🛝|こうていで はしる。|playground`,
  `This question is easy.|❓|この しつもんは かんたんだ。|easy`,`The children look at the moon.|🌕|こどもたちが つきを みている。|children`,`Math is difficult for me.|➕|さんすうは わたしには むずかしい。|difficult`],
  talk:[
  `What day is it today?|きょうは なんようび？|It's Friday.|It's a ruler.|It's difficult.|きんようびです。`,`What do you have on Monday?|げつようびに なにが ある？|I have English and math.|I have a dog.|I'm in the library.|えいごと さんすうが ある。`,
  `Where is your notebook?|ノートは どこ？|It's in the classroom.|It's Thursday.|It's interesting.|きょうしつに あるよ。`,`Do you have a ruler?|じょうぎを もってる？|Yes. Here you are.|I like science.|It isn't Friday.|うん。はい、どうぞ。`,
  `Is this question easy?|この しつもんは かんたん？|No, it's difficult.|It's a computer.|Yes, on Tuesday.|ううん、むずかしい。`,`Why do you like science?|なぜ りかが すき？|Because it's interesting.|It's in the library.|I'm sorry.|おもしろいから。`],
  books:[
  { id:'s41a', title:'A Week at School', topic:'school', pages:[
    [`On Monday we have English. We sing a song. It's fun.`,'🔤🎶'],[`On Tuesday we have science. We look at plants in the playground.`,'🔬🌱'],[`Wednesday is my favorite day because we have music.`,'🎵💖'],
    [`On Thursday we go to the library. I always get two books.`,'📚'],[`Friday is difficult for me. We have a long math test.`,'➕😓'],[`On Saturday I don't go to school. I sleep late!`,'😴'],
    [`But on Sunday I look out of the window and think.`,'🪟🤔'],[`I want to see my friends. I want to play.`,'👫⚽'],[`Home is nice, but our school isn't bad!`,'🏫😊']],
    qs:`literal | What do we have on Tuesday? | かようびに あるのは？ | 🔬 science=りか | 🎵 music=おんがく | 🔤 English=えいご | 2
literal | Where do I get books? | ほんを かりるのは どこ？ | 📚 the library=としょかん | 🛝 the playground=こうてい | 🪟 the window=まど | 4
cause | Why is Friday difficult? | きんようびが たいへんなのは なぜ？ | ➕ a long math test=さんすうの テストが あるから | 😴 I sleep late.=ねぼうするから | 🎶 I sing a song.=うたを うたうから | 5
line | いちばん すきな ひが わかるのは？ | 3 | 1 6
order next 5 | 6 | 2 9` },
  { id:'s41b', title:'The Lost Eraser', topic:'school', pages:[
    [`Beth has a new eraser. It is small and looks like a cake.`,'🍰👧'],[`After lunch she opens her bag. The eraser isn't there!`,'🎒😲'],[`She looks under her desk. She looks in her notebook.`,'📓👀'],
    [`"Is it in the library?" asks Tom. They run to the library.`,'📚🏃'],[`It isn't there. They look in the playground. No eraser!`,'🛝❌'],[`Beth is sad because it was her favorite eraser.`,'😢'],
    [`Then Dan comes back to the classroom. His face is red.`,'😳🏫'],[`"I'm sorry," he says. "I was hungry, and it looked like a cake."`,'🙇🍰'],[`There are teeth marks on the eraser! Beth laughs and laughs.`,'🦷😂']],
    qs:`literal | What does the eraser look like? | けしゴムは なにに にている？ | 🍰 a cake=ケーキ | 📓 a notebook=ノート | 🍎 an apple=りんご | 1
literal | Who comes back to the classroom? | きょうしつに もどってきたのは？ | 👦 Dan=ダン | 👧 Beth=ベス | 👨‍🏫 a teacher=せんせい | 7
cause | Why did Dan take the eraser? | ダンは なぜ けしゴムを とった？ | 🤤 He was hungry.=おなかが すいていたから | 😡 He was mad.=おこっていたから | ✏️ He had no eraser.=けしゴムが なかったから | 8
line | ダンが あやまっているのは？ | 8 | 4 6
order next 3 | 4 | 7 9` },
  { id:'s41c', title:'Why Is the Sky Blue?', topic:'nature', pages:[
    [`Look up. What color is the sky? On a sunny day it is blue.`,'🌤️🔵'],[`But why? This is an interesting question.`,'🤔❓'],[`The sun's light looks white, but it has many colors in it.`,'☀️'],
    [`You can see the colors in a rainbow: red, orange, yellow, green and blue.`,'🌈'],[`The light comes down from the sun and hits the air.`,'☀️⬇️'],[`The air sends the blue light all around. So the sky looks blue.`,'🔵🌍'],
    [`When the sun is low, the light has a long way to go.`,'🌇'],[`The blue light is lost on the way. We see red and orange.`,'🔴🟠'],[`Look at the sky before dinner today. What colors can you see?`,'🌆👀']],
    qs:`literal | Where can you see many colors? | いろいろな いろが みえるのは？ | 🌈 in a rainbow=にじ | 🌙 in the moon=つき | 🌳 in a tree=き | 4
literal | What hits the air? | くうきに ぶつかるのは？ | ☀️ the light=ひかり | 🌧️ the rain=あめ | 🐦 a bird=とり | 5
cause | Why does the sky look blue? | そらが あおく みえるのは なぜ？ | 🔵 The air sends blue light around.=あおい ひかりが ひろがるから | 🌊 The sea is blue.=うみが あおいから | 🎨 The sun is blue.=たいようが あおいから | 6
line | たいようの ひかりに いろいろな いろが あると わかるのは？ | 3 | 1 7
order last | 9 | 2 5` }] },
{ id:42, name:'food and shopping', ja:'たべものと かいもの', title:'Food and shopping: want, how much, taste', words:[
  `chicken|とりにく・にわとり|🍗 ; salad|サラダ|🥗 ; soup|スープ|🍲 ; sandwich|サンドイッチ|🥪 ; hamburger|ハンバーガー|🍔 ; juice|ジュース|🧃 ; tomato|トマト|🍅 ; potato|じゃがいも|🥔 ; carrot|にんじん|🥕 ; onion|たまねぎ|🧅`,
  `buy|かう|🛒 ; please|おねがいします|🙏 ; yen|えん|💴 ; hundred|100|💯 ; expensive|ねだんが たかい| ; delicious|とても おいしい|😋 ; sweet|あまい| ; salty|しょっぱい| ; spicy|からい|🌶️ ; I'd|わたしは 〜したい| `,
  `fruit|くだもの|🍇 ; strawberry|いちご|🍓 ; cherry|さくらんぼ|🍒 ; lemon|レモン|🍋 ; chocolate|チョコレート|🍫 ; sugar|さとう| ; taste|あじが する|👅 ; put|おく・いれる| ; inside|なかに| ; into|〜の なかへ| ; over|〜の うえを|`],
  lines:[
  `I want a hamburger and juice.|🍔🧃|ハンバーガーと ジュースが ほしい。|hamburger`,`The soup is hot.|🍲|スープは あつい。|soup`,`Rabbits like carrots.|🐰🥕|うさぎは にんじんが すき。|carrots`,
  `This pizza is delicious.|🍕|この ピザは とても おいしい。|delicious`,`The bag is five hundred yen.|👜|かばんは 500えんです。|hundred`,`I want to buy a cap.|🧢|ぼうしを かいたい。|buy`,
  `Lemons taste sour.|🍋|レモンは すっぱい あじが する。|taste`,`Put the cherry on the cake.|🍒🍰|ケーキに さくらんぼを のせて。|Put`,`There is chocolate inside.|🍫|なかに チョコレートが ある。|inside`],
  talk:[
  `What do you want?|なにが ほしい？|I want a sandwich.|I can swim.|It's Monday.|サンドイッチが ほしい。`,`Do you like onions?|たまねぎは すき？|No, I don't.|Yes, I can.|It's a carrot.|ううん、すきじゃない。`,
  `How much is it?|いくら？|It's three hundred yen.|It's delicious.|I'm eleven.|300えんです。`,`How is the soup?|スープの あじは どう？|It's spicy.|It's a spoon.|It's eight o'clock.|からいよ。`,
  `What would you like?|なにに なさいますか？|I'd like a salad, please.|I'm in the shop.|It's over the hill.|サラダを ください。`,`What is inside?|なかに なにが あるの？|It's a strawberry.|It's expensive.|I buy it.|いちごだよ。`],
  books:[
  { id:'s42a', title:'Too Many Tomatoes', topic:'food', pages:[
    [`My father wants to make soup. "Please buy three tomatoes," he says.`,'👨🍅'],[`I go to the shop. The tomatoes are small and red.`,'🛒🍅'],[`"How much are they?" I ask. "Ten yen each," says the man.`,'💴'],
    [`That isn't expensive. I have five hundred yen.`,'💰😊'],[`I say, "Thirty, please!" The man looks at me and smiles.`,'3️⃣0️⃣'],[`He gives me a big bag. It is heavy. I walk home slowly.`,'🛍️🚶'],
    [`"Thirty tomatoes!" says my father. "I said three!"`,'👨😲'],[`We make soup, salad and pizza. We eat tomatoes every day.`,'🍲🥗🍕'],[`They are delicious, but now I don't want to see a tomato!`,'😋🍅']],
    qs:`literal | What does my father want to make? | おとうさんが つくりたいものは？ | 🍲 soup=スープ | 🍰 cake=ケーキ | 🍞 bread=パン | 1
literal | How much is one tomato? | トマト 1つは いくら？ | 🔟 ten yen=10えん | 💯 one hundred yen=100えん | 💴 five hundred yen=500えん | 3
infer | What went wrong? | なにを まちがえた？ | 3️⃣ I got thirty, not three.=3こなのに 30こ かった | 🥔 I got potatoes.=じゃがいもを かった | 💸 I lost the bag.=ふくろを なくした | 5 7
line | おとうさんが びっくりしたのは？ | 7 | 2 4
order next 5 | 6 | 1 9` },
  { id:'s42b', title:'The Rainbow Lunch', topic:'food', pages:[
    [`Kim makes lunch for her mother. She wants it to be a rainbow.`,'👧🌈'],[`First she puts in rice. Then she puts a red tomato on top.`,'🍚🍅'],[`The carrot is orange. The egg is yellow. The beans are green.`,'🥕🥚'],
    [`"I need blue food," says Kim. That is difficult!`,'🔵🤔'],[`She looks in the kitchen. There is no blue food.`,'🍽️👀'],[`She sees her blue cup. But you can't eat a cup!`,'🥤❌'],
    [`Then she gets a blue napkin. She wraps the lunch box in it.`,'🟦🍱'],[`"Here you are," says Kim. "It's a rainbow lunch!"`,'🌈🍱'],[`Her mother eats it all. "Delicious! But I can't eat the blue part!"`,'👩😋']],
    qs:`literal | What is orange? | オレンジいろの ものは？ | 🥕 the carrot=にんじん | 🥚 the egg=たまご | 🍚 the rice=ごはん | 3
literal | Who is the lunch for? | おべんとうは だれの？ | 👩 her mother=おかあさん | 👨 her father=おとうさん | 👧 Kim=キム | 1
infer | How does Kim make the lunch blue? | どうやって あおを いれた？ | 🟦 She wraps it in a napkin.=あおい ナプキンで つつんだ | 🥤 She puts in a cup.=コップを いれた | 🫐 She finds blue food.=あおい たべものを みつけた | 7
line | あおい たべものを さがしているのは？ | 4 | 2 8
order last | 9 | 4 7` },
  { id:'s42c', title:'Chocolate Comes from a Tree', topic:'food', pages:[
    [`Do you like chocolate? It is sweet and delicious.`,'🍫😋'],[`But chocolate comes from a tree! The tree grows in hot places.`,'🌳☀️'],[`The tree has big hard fruit. There are white beans inside.`,'🌳⚪'],
    [`People dry the beans in the sun. They turn brown.`,'☀️🟤'],[`The beans don't taste sweet. They taste bad!`,'👅😖'],[`Then people bake the beans and crush them.`,'🔥🟤'],
    [`They mix in sugar and milk. Now it is soft and sweet.`,'🥛'],[`When it gets cold, it is hard. Then it goes to the shops.`,'🧊🛒'],[`So your chocolate was fruit on a tree. Isn't that interesting?`,'🍫🌳']],
    qs:`literal | Where does chocolate come from? | チョコレートは なにから できる？ | 🌳 a tree=き | 🐄 a cow=うし | 🌊 the sea=うみ | 2
literal | What color are the beans at first? | はじめの まめは なにいろ？ | ⚪ white=しろ | 🟤 brown=ちゃいろ | 🔵 blue=あお | 3
cause | Why do people mix in sugar? | さとうを いれるのは なぜ？ | 😖 The beans taste bad.=まめが まずいから | 🧊 The beans are cold.=まめが つめたいから | ⚪ The beans are white.=まめが しろいから | 5 7
line | まめが あまくないと わかるのは？ | 5 | 2 4
order next 4 | 5 | 1 9` }] },
{ id:43, name:'our town', ja:'わたしたちの まち', title:'Our town: places, directions, jobs', words:[
  `hospital|びょういん|🏥 ; museum|はくぶつかん・びじゅつかん|🏛️ ; restaurant|レストラン|🍴 ; supermarket|スーパー|🛒 ; bookstore|ほんやさん| ; castle|おしろ|🏯 ; temple|おてら| ; shrine|じんじゃ|⛩️ ; tram|ろめんでんしゃ|🚋 ; street|とおり|🛣️ ; Nagasaki|ながさき| `,
  `straight|まっすぐ|⬆️ ; next|つぎの・となりの| ; stairs|かいだん| ; mountain|やま|⛰️ ; river|かわ|🏞️ ; wall|かべ|🧱 ; heart|ハート・しんぞう|❤️ ; glasses|めがね|👓 ; beautiful|うつくしい| ; famous|ゆうめいな| ; welcome|ようこそ| ; together|いっしょに| `,
  `police|けいさつ|🚓 ; officer|おまわりさん|👮 ; firefighter|しょうぼうし|🧑‍🚒 ; doctor|いしゃ|🧑‍⚕️ ; nurse|かんごし| ; baker|パンやさん| ; driver|うんてんしゅ| ; artist|がか・アーティスト|🧑‍🎨 ; story|おはなし| ; tell|つたえる・はなす| ; noodles|めん|🍜`],
  lines:[
  `Where is the hospital?|🏥|びょういんは どこですか。|hospital`,`We eat at a restaurant.|🍴|レストランで たべる。|restaurant`,`The old castle is on a hill.|🏯|ふるい おしろは おかの うえに ある。|castle`,
  `Go straight and turn left.|⬆️⬅️|まっすぐ いって ひだりに まがって。|straight`,`The river is beautiful.|🏞️|かわは うつくしい。|beautiful`,`My house is next to the park.|🏠🌳|わたしの いえは こうえんの となり。|next`,
  `The police officer helps us.|👮|おまわりさんが たすけてくれる。|officer`,`The doctor looks at my foot.|🧑‍⚕️|おいしゃさんが あしを みる。|doctor`,`Dad tells me a story.|📖|おとうさんが おはなしを してくれる。|story`],
  talk:[
  `Where is the museum?|はくぶつかんは どこ？|It's by the shrine.|It's thirty yen.|I'm hungry.|じんじゃの そばです。`,`Where do you want to go?|どこへ いきたい？|I want to go to the castle.|I want a tomato.|It's a tram.|おしろへ いきたい。`,
  `Where is the station?|えきは どこですか？|Go straight and turn right.|I go on Sunday.|It's delicious.|まっすぐ いって みぎに まがって。`,`What is your town famous for?|あなたの まちは なにで ゆうめい？|It has a beautiful river.|I have glasses.|It's next Monday.|うつくしい かわが あるよ。`,
  `What do you want to be?|なにに なりたい？|I want to be a nurse.|I want some noodles.|He is an officer.|かんごしに なりたい。`,`Who drives the tram?|ろめんでんしゃを うんてんするのは？|The driver does.|It's on the wall.|The baker is tall.|うんてんしゅさんだよ。`],
  books:[
  { id:'s43a', title:'Where Is the Museum?', topic:'places', pages:[
    [`Phil is in a new town. He wants to go to the museum.`,'🧑🏛️'],[`"Where is the museum?" he asks a police officer.`,'👮❓'],[`"Go straight and turn left at the hospital," she says.`,'⬅️🏥'],
    [`Phil goes straight. He turns right at the hospital. That is wrong!`,'➡️🏥'],[`He sees a temple, a castle and a bookstore, but no museum.`,'🏯📚'],[`When he stops, he is hot and tired. "Where am I?" he thinks.`,'😓❓'],
    [`An old man stops. "Can I help you? Let's go together," he says.`,'👴🤝'],[`They walk over a beautiful bridge. The museum is next to it.`,'🌉🏛️'],[`The old man opens the door. "Welcome!" he says. "I work here!"`,'🚪😄']],
    qs:`literal | Who does Phil ask first? | フィルが さいしょに きいたのは？ | 👮 a police officer=おまわりさん | 👴 an old man=おじいさん | 🧑‍⚕️ a doctor=いしゃ | 2
literal | What is next to the bridge? | はしの となりに あるのは？ | 🏛️ the museum=はくぶつかん | 🏥 the hospital=びょういん | 🏯 the castle=おしろ | 8
cause | Why did Phil get lost? | フィルが まよったのは なぜ？ | ➡️ He turned right.=みぎに まがったから | 😴 He was asleep.=ねていたから | 🌉 The bridge was shut.=はしが とおれなかったから | 3 4
line | おじいさんが てつだってくれたのは？ | 7 | 5 6
order next 6 | 7 | 2 9` },
  { id:'s43b', title:'The Night Workers', topic:'people', pages:[
    [`It is night. You are asleep, but many people are at work.`,'🌙💤'],[`A nurse walks from bed to bed. She helps the sick people.`,'🏥🛏️'],[`A firefighter sits by the phone. He is ready to go.`,'🧑‍🚒☎️'],
    [`A police officer drives up and down the street.`,'👮🚓'],[`A baker makes bread for your breakfast. His hands are white.`,'🍞👐'],[`A driver takes fish to the supermarket. The fish is very fresh.`,'🚚🐟'],
    [`An artist can't sleep. She paints the moon.`,'🧑‍🎨🌕'],[`When the sun comes up, they go home. "Good night," they say.`,'🌅🏠'],[`Then you get up and say, "Good morning!"`,'👋☀️']],
    qs:`literal | Who makes bread? | パンを つくるのは？ | 🧑‍🍳 a baker=パンやさん | 🧑‍🚒 a firefighter=しょうぼうし | 👮 an officer=おまわりさん | 5
literal | What does the driver take? | うんてんしゅが はこぶのは？ | 🐟 fish=さかな | 🍞 bread=パン | 🌕 the moon=つき | 6
infer | Why do they say "Good night" in the morning? | あさなのに 「おやすみ」と いうのは なぜ？ | 🛏️ Now they can sleep.=これから ねるから | 🌙 It is still dark.=まだ くらいから | ☀️ You are asleep.=あなたが ねているから | 1 8
line | でんわを まっているのは？ | 3 | 2 7
order first | 1 | 4 8` },
  { id:'s43c', title:'Our Town, Nagasaki', topic:'places', pages:[
    [`This is Nagasaki. It is a famous town by the sea.`,'🌊🏘️'],[`There are many hills. People walk up long, long stairs.`,'⛰️🚶'],[`You can ride a small tram down the street.`,'🚋'],
    [`There is an old stone bridge over the river. It looks like glasses!`,'🌉👓'],[`Children look for a heart stone in the wall by the river.`,'❤️🧱'],[`At a restaurant you can eat hot noodles with shrimp.`,'🍜🦐'],
    [`At night, people go up the mountain because the lights are beautiful.`,'🌃⛰️'],[`People come from many places to see them.`,'👫🧳'],[`Where do you live? Do you have a famous place in your town?`,'🏠❓']],
    qs:`literal | What looks like glasses? | めがねに みえるのは？ | 🌉 the stone bridge=いしの はし | 🚋 the tram=ろめんでんしゃ | ⛰️ the mountain=やま | 4
literal | What do children look for? | こどもたちが さがすのは？ | ❤️ a heart stone=ハートの いし | 🦐 a shrimp=えび | 👓 glasses=めがね | 5
cause | Why do people go up the mountain at night? | よる やまに のぼるのは なぜ？ | 🌃 The lights are beautiful.=あかりが きれいだから | 🍜 The noodles are hot.=めんが あついから | 🚋 The tram is small.=でんしゃが ちいさいから | 7
line | おかや かいだんが おおいと わかるのは？ | 2 | 3 6
order next 6 | 7 | 1 4` }] },
{ id:44, name:'the year in Japan', ja:'にほんの いちねん', title:'The year in Japan: months, seasons, festivals', words:[
  `January|1がつ| ; February|2がつ| ; April|4がつ| ; July|7がつ| ; August|8がつ| ; September|9がつ| ; October|10がつ| ; November|11がつ| ; December|12がつ| ; month|つき・〜かげつ|📅`,
  `spring|はる|🌸 ; fall|あき・おちる|🍂 ; cloudy|くもり|☁️ ; snowy|ゆきの ふる| ; warm|あたたかい| ; Japan|にほん|🗾 ; island|しま|🏝️ ; didn't|〜しなかった| ; season|きせつ|`,
  `festival|おまつり|🎊 ; fireworks|はなび|🎆 ; dragon|りゅう|🐉 ; Halloween|ハロウィン|🎃 ; nervous|きんちょうした| ; job|しごと・やくめ| ; Christmas|クリスマス|🎄 ; held|もった・おさえた|`],
  lines:[
  `My birthday is in July.|🎂|たんじょうびは 7がつです。|July`,`School starts in April.|🏫|がっこうは 4がつに はじまる。|April`,`It is cold in January.|🥶|1がつは さむい。|January`,
  `Spring is warm.|🌸|はるは あたたかい。|warm`,`It is cloudy today.|☁️|きょうは くもり。|cloudy`,`Japan has many islands.|🏝️|にほんには しまが たくさん ある。|islands`,
  `We saw the fireworks.|🎆|はなびを みた。|fireworks`,`I was nervous before the test.|😬|テストの まえ きんちょうした。|nervous`,`The festival is in summer.|🎊|おまつりは なつに ある。|festival`],
  talk:[
  `When is your birthday?|たんじょうびは いつ？|It's in October.|It's cloudy.|I'm tired.|10がつです。`,`What month is it?|なんがつ？|It's February.|It's Tuesday.|It's a festival.|2がつです。`,
  `How is the weather?|てんきは どう？|It's cloudy and warm.|It's in April.|I'm nervous.|くもりで あたたかい。`,`What season do you like?|どの きせつが すき？|I like spring.|I like November snacks.|It's an island.|はるが すき。`,
  `What do you do at Christmas?|クリスマスに なにを する？|I eat cake with my family.|It's in July.|I like dragons.|かぞくと ケーキを たべる。`,`Did you see the fireworks?|はなびを みた？|Yes, they were beautiful.|Yes, I do.|No, it's a drum.|うん、きれいだった。`],
  books:[
  { id:'s44a', title:'Twelve Months', topic:'nature', pages:[
    [`In January we eat rice cakes. It is cold, but we are happy.`,'🍡🥶'],[`In February it is snowy. We throw beans and shout!`,'❄️📣'],[`In April the cherry trees are pink. We start a new school year.`,'🌸🏫'],
    [`In July we write wishes to the stars. We hang them up.`,'🎋⭐'],[`I like August because there are fireworks in the night sky. Bang!`,'🎆'],[`In October the trees turn red. The days are warm, but the nights are cool.`,'🍁'],
    [`In November we bake sweet potatoes. They are delicious.`,'🍠😋'],[`In December it is Christmas. Then the year ends.`,'🎄🎁'],[`A year goes by fast. What month is your favorite?`,'📅💖']],
    qs:`literal | When do we throw beans? | まめを まくのは いつ？ | 2️⃣ in February=2がつ | 4️⃣ in April=4がつ | 8️⃣ in August=8がつ | 2
literal | What do we bake in November? | 11がつに やくものは？ | 🍠 sweet potatoes=さつまいも | 🍡 rice cakes=おもち | 🍪 cookies=クッキー | 7
infer | What season is it when the trees turn red? | きが あかくなるのは どの きせつ？ | 🍂 fall=あき | 🌸 spring=はる | ⛄ winter=ふゆ | 6
line | あたらしい がくねんが はじまるのは？ | 3 | 1 5
order next 4 | 5 | 2 8` },
  { id:'s44b', title:'The Dragon Dance', topic:'places', pages:[
    [`It was October in Nagasaki. The big festival was here.`,'🎊🍂'],[`Ken had a job in the festival. He was in the dragon dance.`,'👦🐉'],[`The dragon was long and green. Ten people held it up.`,'🐉🔟'],
    [`It wanted to catch a gold ball. It ran after it, round and round.`,'🟡🐉'],[`Ken practiced every day in summer. His arms were so tired!`,'☀️💪'],[`Now the drums started. Ken was very nervous.`,'🥁😬'],
    [`The dragon jumped. It turned. "Again! Again!" the people shouted.`,'📣🐉'],[`So the dragon came back, and it danced again.`,'🐉🎊'],[`His grandfather smiled. "When I was young, I was in the dragon too."`,'👴😊']],
    qs:`literal | What did the dragon want to catch? | りゅうが つかまえたいのは？ | 🟡 a gold ball=きんの たま | 🥁 a drum=たいこ | 🐟 a fish=さかな | 4
literal | When was the festival? | おまつりは いつ？ | 🔟 in October=10がつ | 4️⃣ in April=4がつ | 8️⃣ in August=8がつ | 1
cause | Why did the dragon dance again? | もういちど おどったのは なぜ？ | 📣 The people shouted.=みんなが よんだから | 😬 Ken was nervous.=きんちょうしたから | 🟡 It lost the ball.=たまを なくしたから | 7 8
line | なつに がんばったと わかるのは？ | 5 | 3 8
order next 5 | 6 | 1 8` },
  { id:'s44c', title:'Snow in a Box', topic:'nature', pages:[
    [`Sue lived on a warm island in Japan. It never snowed there.`,'🏝️👧'],[`"What is snow like?" she asked. "It's cold and soft," said her father.`,'❄️❓'],[`In January they took a long trip north. Sue looked out of the train window.`,'🚆👀'],
    [`The sky was cloudy. Then she saw it. The mountains were white!`,'☁️🏔️'],[`Sue jumped off the train. She put snow on her hand.`,'🧤❄️'],[`"Look, it went away!" she shouted. "My hand is just wet!"`,'💧😲'],
    [`They made a snowman. Sue put her hat on him.`,'⛄🎩'],[`Before they went home, she put some snow in a box for her friend.`,'📦❄️'],[`At home she opened the box. There was no snow, just water. Sue laughed.`,'📦💧']],
    qs:`literal | Where did Sue live? | スーは どこに すんでいた？ | 🏝️ on a warm island=あたたかい しま | 🏔️ on a mountain=やま | 🏙️ in a big city=おおきな まち | 1
literal | What did they make? | みんなで つくったのは？ | ⛄ a snowman=ゆきだるま | 📦 a box=はこ | 🎂 a cake=ケーキ | 7
cause | Why was there water in the box? | はこに みずが あったのは なぜ？ | ☀️ The snow melted.=ゆきが とけたから | 🌧️ It rained.=あめが ふったから | 🥤 Her friend spilled it.=ともだちが こぼしたから | 8 9
line | ゆきを ともだちに あげようと したのは？ | 8 | 2 5
order last | 9 | 3 7` }] },
{ id:45, name:'the world and animals', ja:'せかいと どうぶつ', title:'The world: animals, countries, the earth', words:[
  `lion|ライオン|🦁 ; bear|くま|🐻 ; monkey|さる|🐵 ; gorilla|ゴリラ|🦍 ; kangaroo|カンガルー|🦘 ; koala|コアラ|🐨 ; penguin|ペンギン|🐧 ; octopus|たこ|🐙 ; butterfly|ちょう|🦋 ; animal|どうぶつ| ; its|それの|`,
  `Kenya|ケニア|🇰🇪 ; America|アメリカ|🇺🇸 ; Australia|オーストラリア|🇦🇺 ; China|ちゅうごく|🇨🇳 ; India|インド|🇮🇳 ; Italy|イタリア|🇮🇹 ; Brazil|ブラジル|🇧🇷 ; country|くに| ; fifty|50| ; visit|おとずれる| ; language|ことば・げんご|`,
  `ocean|うみ・たいよう|🌊 ; earth|ちきゅう|🌏 ; plastic|プラスチック| ; love|だいすき|💕 ; dangerous|きけんな|⚠️ ; amazing|びっくりするほど すごい| ; hour|〜じかん|⏳ ; their|かれらの| ; recycle|リサイクルする|♻️`],
  lines:[
  `The penguin can't fly.|🐧|ペンギンは とべない。|penguin`,`A butterfly is on the flower.|🦋🌷|ちょうが はなに とまっている。|butterfly`,`The bear looks for its baby.|🐻|くまが あかちゃんを さがしている。|its`,
  `I want to visit Italy.|🇮🇹|イタリアを おとずれたい。|visit`,`India is a big country.|🇮🇳|インドは おおきな くにです。|country`,`Kangaroos live in Australia.|🦘|カンガルーは オーストラリアに すんでいる。|Australia`,
  `Whales live in the ocean.|🐋|くじらは うみに すんでいる。|ocean`,`We recycle plastic.|♻️|プラスチックを リサイクルする。|recycle`,`The children love their dog.|🐶|こどもたちは じぶんたちの いぬが だいすき。|their`],
  talk:[
  `What animal do you like?|どの どうぶつが すき？|I like koalas.|I like Monday.|It's in the ocean.|コアラが すき。`,`Can penguins fly?|ペンギンは とべる？|No, but they can swim.|Yes, it's a bird.|They are monkeys.|ううん、でも およげるよ。`,
  `Where do you want to go?|どこへ いきたい？|I want to visit Brazil.|I want fifty eggs.|It's a language.|ブラジルへ いきたい。`,`Why do you want to go to Italy?|なぜ イタリアへ いきたいの？|Because I want to eat pizza.|Because it's Friday.|It's my bag.|ピザを たべたいから。`,
  `What can we do for the earth?|ちきゅうの ために なにが できる？|We can recycle plastic.|We can see the moon.|It's one hour.|プラスチックを リサイクルできる。`,`Is it dangerous?|それは きけん？|Yes. Don't go near it!|Yes, it's an hour.|No, I'm a street.|うん。ちかづかないで！`],
  books:[
  { id:'s45a', title:'Amazing Animals', topic:'animals', pages:[
    [`Animals are amazing. Let's look at some of them.`,'🐾👀'],[`The blue whale is the biggest animal in the ocean. Its heart is huge.`,'🐋❤️'],[`A kangaroo has strong legs. It can jump very far.`,'🦘'],
    [`An octopus has eight arms and three hearts.`,'🐙❤️'],[`A butterfly can taste with its feet.`,'🦋🦶'],[`A panda is big, but a new baby panda is pink and very small.`,'🐼👶'],
    [`A koala is asleep for about twenty hours a day.`,'🐨😴'],[`Penguins can't fly, but when they swim, they are very fast.`,'🐧🏊'],[`What animal is the most amazing? Tell your friend why.`,'🐾💬']],
    qs:`literal | Who has three hearts? | しんぞうが 3つ あるのは？ | 🐙 an octopus=たこ | 🐼 a panda=パンダ | 🐧 a penguin=ペンギン | 4
literal | What is pink? | ピンクいろなのは？ | 🐼 a baby panda=パンダの あかちゃん | 🐨 a koala=コアラ | 🐋 a whale=くじら | 6
infer | What does a koala do most of the day? | コアラは いちにちの ほとんど なにを している？ | 😴 It sleeps.=ねている | 🏊 It swims.=およいでいる | 🏃 It runs.=はしっている | 7
line | あしで あじが わかるのは？ | 5 | 2 8
order next 2 | 3 | 6 9` },
  { id:'s45b', title:'A Letter from Kenya', topic:'places', pages:[
    [`Hi! I'm Rose. I live in Kenya. It is a beautiful country.`,'👋🇰🇪'],[`I have a sister. We get up at six and walk to school.`,'🚶🏫'],[`There are fifty children in my class. We sing every morning.`,'🎶🧒'],
    [`I speak English at school, but I speak a different language at home.`,'💬🏠'],[`I like Sunday because my mother makes beans and rice. It's my favorite food.`,'🍛'],[`Near my town there is a big park. You can see lions, and sometimes a giraffe!`,'🦁🦒'],
    [`But don't get out of the car. Lions are dangerous!`,'🚙⚠️'],[`I want to visit Japan because I want to see snow.`,'🗾❄️'],[`What animals can you see in your town? Please write back soon.`,'✉️']],
    qs:`literal | Who walks to school with Rose? | ローズと がっこうへ いくのは？ | 👧 a sister=しまい | 👩 her mother=おかあさん | 👨‍🏫 her teacher=せんせい | 2
literal | What is Rose's favorite food? | ローズの いちばん すきな たべものは？ | 🍛 beans and rice=まめと ごはん | 🍜 noodles=めん | 🍞 bread=パン | 5
cause | Why does Rose want to visit Japan? | にほんに いきたいのは なぜ？ | ❄️ She wants to see snow.=ゆきが みたいから | 🦁 She wants to see lions.=ライオンが みたいから | 🍣 She wants to eat fish.=さかなが たべたいから | 8
line | くるまから おりては いけないのは？ | 7 | 3 5
order first | 1 | 4 6` },
  { id:'s45c', title:'One Plastic Bag', topic:'nature', pages:[
    [`A boy got a drink in a plastic bag. He didn't need the bag.`,'👦🛍️'],[`He dropped it in the street.`,'🛣️🛍️'],[`The wind took the bag. It went down the river to the ocean.`,'🌬️🌊'],
    [`A turtle was hungry. It saw the bag and took a big bite.`,'🐢🛍️'],[`The bag was bad for the turtle. It was very sick.`,'🐢🤒'],[`A girl found the turtle on the beach. A vet helped it.`,'👧🏖️'],
    [`"Many bags go into the ocean every year," said the vet.`,'🧑‍⚕️🌊'],[`The girl told her friends. Now they use their own bags.`,'👫👜'],[`They pick up plastic every Saturday. Can you help the earth too?`,'♻️🌏']],
    qs:`literal | Who helped the turtle? | カメを たすけたのは？ | 🧑‍⚕️ a vet=じゅうい | 👦 the boy=おとこのこ | 👮 an officer=おまわりさん | 6
literal | What took the bag? | ふくろを はこんだのは？ | 🌬️ the wind=かぜ | 🐢 the turtle=カメ | 🚚 a truck=トラック | 3
cause | Why was the turtle sick? | カメが びょうきに なったのは なぜ？ | 🛍️ It ate the bag.=ふくろを たべたから | 🥶 It was cold.=さむかったから | 🏖️ It lost the beach.=すなはまを なくしたから | 4 5
line | ともだちに つたえたのは？ | 8 | 1 6
order next 2 | 3 | 5 7` }] },
{ id:46, name:'memories and dreams', ja:'おもいでと ゆめ', title:'Memories and dreams: past tense and the future', words:[
  `ate|たべた| ; bought|かった| ; thought|おもった| ; heard|きいた| ; won|かった（しょうり）|🏆 ; yesterday|きのう| ; memory|おもいで|📷 ; angry|おこった|😠 ; piano|ピアノ|🎹 ; something|なにか| ; deer|しか|🦌 ; woman|おんなの ひと|👩`,
  `everyone|みんな| ; past|〜の よこを とおって| ; other|ほかの| ; finish|おわる・ゴール|🏁 ; wonderful|すばらしい| ; exciting|わくわくする| ; popular|にんきの ある| ; enjoyed|たのしんだ| ; learn|まなぶ・おぼえる| `,
  `student|せいと|🧑‍🎓 ; junior|ちゅうがっこうの| ; future|しょうらい| ; scientist|かがくしゃ|🧑‍🔬 ; energy|エネルギー|⚡ ; tomorrow|あした| ; someday|いつか| ; astronaut|うちゅうひこうし|🧑‍🚀 ; special|とくべつな| ; programmer|プログラマー|`],
  lines:[
  `I ate two apples.|🍎🍎|りんごを ふたつ たべた。|ate`,`We bought a new ball.|🏀|あたらしい ボールを かった。|bought`,`She won the race.|🏆|かのじょは レースに かった。|won`,
  `Everyone enjoyed the game.|🎮|みんな ゲームを たのしんだ。|enjoyed`,`The other team was very fast.|⚽|ほかの チームは とても はやかった。|other`,`The game was exciting.|🤩|しあいは わくわくした。|exciting`,
  `I want to be an astronaut.|🧑‍🚀|うちゅうひこうしに なりたい。|astronaut`,`I will join the tennis team.|🎾|テニスぶに はいる。|tennis`,`Let's meet tomorrow.|👋|あした あおう。|tomorrow`],
  talk:[
  `What did you do yesterday?|きのう なにを した？|I went to the park.|I go tomorrow.|It's a deer.|こうえんに いった。`,`What did you eat?|なにを たべた？|I ate a hamburger.|I eat every day.|It was sunny.|ハンバーガーを たべた。`,
  `How was the trip?|りょこうは どうだった？|It was wonderful.|I want a map.|I'm a student.|すばらしかった。`,`What is your best memory?|いちばんの おもいでは？|It's our school trip.|It's tomorrow.|It's a big map.|がっこうの りょこうだよ。`,
  `What do you want to do in junior high school?|ちゅうがっこうで なにを したい？|I want to join the soccer team.|I was six.|I ate lunch.|サッカーぶに はいりたい。`,`What do you want to be?|なにに なりたい？|I want to be a scientist.|I thought about it.|It was exciting.|かがくしゃに なりたい。`],
  books:[
  { id:'s46a', title:'The Deer and the Map', topic:'animals', pages:[
    [`Yesterday our teacher asked, "What is your best memory?"`,'👩‍🏫❓'],[`I thought about our school trip. We went to a famous old town.`,'🚌🏯'],[`We visited a big temple and saw a very old tree.`,'🌳👀'],
    [`Then we went to a park with many deer.`,'🦌🌳'],[`When I opened my lunch, a deer looked at me.`,'🍱🦌'],[`It didn't want my lunch. It ate my map! Everyone laughed.`,'🗺️😂'],
    [`We had no map, so we asked a woman for help.`,'👩❓'],[`She walked to the bus with us. She was wonderful.`,'🚶🚌'],[`I didn't have a map, but I had a great memory.`,'📷😊']],
    qs:`literal | What did the deer eat? | しかが たべたのは？ | 🗺️ my map=ちず | 🍱 my lunch=おべんとう | 🍃 a tree=き | 6
literal | Who walked to the bus with us? | バスまで いっしょに あるいてくれたのは？ | 👩 a woman=おんなの ひと | 👩‍🏫 our teacher=せんせい | 🦌 a deer=しか | 7 8
cause | Why did we ask for help? | なぜ たすけを たのんだ？ | 🗺️ We had no map.=ちずが なかったから | 🤤 We were hungry.=おなかが すいたから | 🌧️ It was raining.=あめが ふっていたから | 7
line | りょこうの ことを おもいだしたのは？ | 2 | 5 8
order next 3 | 4 | 1 7` },
  { id:'s46b', title:'The Last Race', topic:'school', pages:[
    [`It was sports day. I was nervous because I was in the last race.`,'🏃😬'],[`"Don't think about winning," said my friend. "Just run!"`,'👦💬'],[`Bang! I ran as fast as I could. I was first!`,'🏃🥇'],
    [`Then I heard a cry. A boy was down. He held his leg.`,'😣🦵'],[`I stopped. The other runners ran past me.`,'✋🏃'],[`I helped him up. "Let's go together," I said.`,'🤝'],
    [`We walked to the finish. We were last.`,'🚶🏁'],[`But everyone stood up and clapped for us!`,'👏😊'],[`I didn't win the race, but it was a wonderful day.`,'🌟']],
    qs:`literal | Who was down? | たおれていたのは？ | 👦 a boy=おとこのこ | 👨‍🏫 a teacher=せんせい | 👧 my sister=いもうと | 4
literal | What did he hold? | かれが おさえていたのは？ | 🦵 his leg=あし | ✋ his hand=て | 🧢 his cap=ぼうし | 4
cause | Why did everyone clap? | みんなが はくしゅしたのは なぜ？ | 🤝 I helped the boy.=おとこのこを たすけたから | 🥇 I was first.=1いだったから | 🏃 I ran past him.=おいぬいたから | 6 8
line | レースに かてなかったけど うれしいのは？ | 9 | 3 5
order next 4 | 5 | 1 8` },
  { id:'s46c', title:'When I Grow Up', topic:'people', pages:[
    [`Next year we will be junior high school students.`,'🧑‍🎓🏫'],[`Kate wants to join the brass band. She practices hard every day.`,'🎺'],[`Ben wants to be a scientist because he wants to make clean energy.`,'🧑‍🔬⚡'],
    [`Sue will be a doctor on a small island. They need one there.`,'🧑‍⚕️🏝️'],[`"What about you?" they asked me. I didn't know what to say.`,'🤔'],[`I like drawing. I like cooking. I like many things!`,'🎨🍳'],
    [`"That's fine," said our teacher. "You have time. Try them all."`,'👩‍🏫😊'],[`So tomorrow I will learn something new. When I find my dream, I will know!`,'🌅'],[`The future is like a book. I can read it one page at a time.`,'📖✨']],
    qs:`literal | Who wants to be a scientist? | かがくしゃに なりたいのは？ | 👦 Ben=ベン | 👧 Kate=ケイト | 👧🏻 Sue=スー | 3
literal | What will Kate join? | ケイトが はいりたいのは？ | 🎺 the brass band=ブラスバンド | ⚽ the soccer team=サッカーぶ | 🎨 the art club=びじゅつぶ | 2
cause | Why will Sue go to an island? | スーが しまへ いくのは なぜ？ | 🧑‍⚕️ They need a doctor.=いしゃが ひつようだから | 🏊 She wants to swim.=およぎたいから | 🎺 She plays in a band.=バンドを するから | 4
line | ほんの ように すこしずつ すすむと わかるのは？ | 9 | 1 6
order next 6 | 7 | 2 4` }] },
];
