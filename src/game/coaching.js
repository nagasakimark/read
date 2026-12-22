// In practice a learner can ask for a model before answering.
export function canGuide(q,spec,noRecord){
  return !q.independent && !noRecord && !['placement','checkpoint'].includes(spec.kind);
}

// Move an already planned example forward. Preserve the length of the lesson,
// the sequence of word chains and the order of different activity types.
export function nextExample(queue,index){
  const q=queue[index];
  if(q.type==='chain'||q.independent)return false;
  const target=item=>JSON.stringify([item.prompt,item.slots,item.options?.[item.answer]?.word]);
  for(let i=index+1;i<queue.length;i++){
    const candidate=queue[i];
    if(candidate.model || candidate.act!==q.act || candidate.independent)break;
    if(target(candidate)===target(q))continue;
    queue.splice(index+1,0,...queue.splice(i,1));
    return true;
  }
  return false;
}
export function correction(q, picked) {
  const target = q.options[q.answer];
  const chosen = q.options[picked];
  if(chosen && picked!==q.answer){
    const from=chosen.label??chosen.word, to=target.label??target.word;
    switch(q.act){
      case 'same-different':
        return target.same?['ちがう？ ふたつとも おなじだよ。','Listen to both again.']:
          ['おなじかな？ おとが かわるよ。','Listen for the change.'];
      case 'syllable':
        if(q.word && chosen.n>target.n)
          return ['「う」や「お」は いれないよ。'+target.n+'かい たたこう。','No extra beats. Clap '+target.n+'.'];
        return [chosen.n+'かい だったね。'+target.n+'かい たたこう。','Clap '+target.n+' with me.'];
      case 'initial-sound':
      case 'recall-flash': {
        const part=q.prompt.position==='final'?'さいご':q.prompt.position==='inside'?'なか':'はじめ';
        return [chosen.word+' と '+target.word+' の '+part+'を きこう。','Compare the two words.'];
      }
      case 'minimal-pair':
        if(q.hint)return [q.hint,'Yours first, then the answer.'];
        return [chosen.word+' と '+target.word+' を ききくらべよう。','Yours first, then the answer.'];
      case 'vocab-match':
        return [q.prompt.text+' は「'+target.ja+'」だよ。','Look at the meaning again.'];
      case 'read-match':
        return [chosen.word+' と '+target.word+' を ききくらべよう。','Yours first, then the answer.'];
      case 'syllable-chop':
        return [from+' かな？ '+to+' と わけよう。','Watch where the dot goes.'];
      case 'word-chain':
        return [(q.pos+1)+'ばんめの '+from+' を '+to+' に かえよう。','Change just this part.'];
      case 'word-sum':
      case 'tricky-choose':
      case 'blend-choose':
      case 'pseudo': {
        let i=0;
        while(i<from.length && i<to.length && from[i]===to[i])i++;
        if(i===to.length)return [to+' の あとの '+from.slice(i)+' は いらないよ。','Stop at the end of '+to+'.'];
        if(i===from.length || from.slice(i)===to.slice(i+1))
          return [(i+1)+'ばんめに '+to[i]+' を いれよう。','Look at '+to+'.'];
        if(from.slice(i+1)===to.slice(i))
          return [(i+1)+'ばんめの '+from[i]+' を とろう。','Look at '+to+'.'];
        return [(i+1)+'ばんめを みて。'+from[i]+' と '+to[i]+' が ちがうよ。','Look at '+to+'.'];
      }
    }
  }
  switch(q.act) {
    case 'same-different':
      return target.same ? ['ふたつとも おなじ おとだよ。','Both words sound the same.']
        : ['ふたつの おとが ちがうよ。','Listen for the change.'];
    case 'syllable':
      return [target.n+'かい てを たたこう。','Clap '+target.n+' '+(target.n===1?'beat.':'beats.')];
    case 'listen-pick':
      if(!chosen)return [target.label+' の おとを きこう。','Listen to this sound.'];
      return [chosen.label+' と '+target.label+' を ききくらべよう。','First yours, then the target.'];
    case 'initial-sound':
    case 'recall-flash': {
      const pos = q.prompt.position;
      const part = pos==='final'?'さいご':pos==='inside'?'なか':'はじめ';
      return [target.word+' の '+part+'の おとを きこう。',pos==='final'?'Listen to the end.':pos==='inside'?'Listen inside the word.':'Listen to the first sound.'];
    }
    case 'read-match':
      return [q.prompt.text+' の えを さがそう。','Listen and find the picture.'];
    case 'vocab-match':
      return [q.prompt.text+' は「'+target.ja+'」だよ。','Look at the meaning.'];
    case 'vocab-hear':
      return ['もういちど きいて、'+target.label+' を さがそう。','Listen and find '+target.label+'.'];
    case 'vocab-gap':
      return ['にほんごを よんで、'+target.label+' を いれよう。','Read the Japanese. Use '+target.label+'.'];
    case 'reply':
      return ['しつもんに あう こたえは どれかな？','Which answer fits the question?'];
    case 'name-pick':
      return [target.label+' の なまえを きこう。','Listen to the name of '+target.label+'.'];
    case 'case-match':
      return [q.prompt.text+' と '+target.label+' は おなじ もじだよ。',q.prompt.text+' and '+target.label+' are the same letter.'];
    case 'word-chain':
      return [(q.pos+1)+'ばんめを '+target.label+' に かえよう。','Change just this part.'];
    case 'syllable-chop':
      return ['おとの まとまりで わけよう。','One part per beat.'];
    case 'word-sum':
      return ['ひだりから つなげよう。','Join the parts in order.'];
    case 'minimal-pair':
      if(q.hint)return [q.hint,'Listen for the sound that changes.'];
      return ['にている おとを ききくらべよう。','Listen for the sound that changes.'];
    case 'pseudo':
      return ['ひとつずつ おとを たどろう。','Read each sound in order.'];
    case 'tricky-choose':
      return ['とくべつな もじに ちゅうもく！','Look for the tricky letters.'];
    case 'blend-choose':
      return ['ひとつずつ きいて つなげよう。','Blend from left to right.'];
    default:
      return ['おとと もじを くらべよう。','Check each sound.'];
  }
}

export function buildHint(q,index,selected) {
  const part=q.slots[index];
  if(selected && selected!==part)
    return [(index+1)+'ばんめは '+selected+' かな？ '+part+' を おこう。','Try '+part+' in gap '+(index+1)+'.'];
  const unit=q.type==='sentence'?'ことば':'パーツ';
  return [(index+1)+'ばんめの '+unit+'は '+part+' だよ。','Put “'+part+'” in gap '+(index+1)+'.'];
}

// One-based evidence pages in authored question order. A child can reread
// the source sentence before choosing a picture.
const evidencePages={
  s1a:[2], s2a:[4], s2b:[4], s3a:[2], s3b:[4], s3c:[3],
  s8a:[2], s8b:[4], s8c:[1], s9a:[1], s9b:[3], s9c:[1],
  s10a:[1], s10b:[1], s10c:[1], s11a:[2], s11b:[1], s11c:[2],
  s12a:[1], s12b:[2], s12c:[4], s13a:[1], s13b:[2], s13c:[1],
  s14a:[1], s14b:[1], s14c:[2], s15a:[1], s15b:[1], s15c:[2],
  s16a:[3], s16b:[2], s16c:[1], s17a:[1], s17b:[1], s17c:[2],
  s18a:[1], s18b:[1], s18c:[1], s19a:[2], s19b:[1], s19c:[1],
  s20a:[1], s20b:[1], s20c:[2], s21a:[2], s21b:[2], s21c:[2],
  s22a:[1], s22b:[3], s22c:[1], s4a:[1], s4b:[1], s4c:[1],
  s5a:[2], s5b:[2], s5c:[2], s6a:[1], s6b:[1], s6c:[1],
  s7a:[2], s7b:[1], s7c:[1], s23a:[1], s23b:[1], s23c:[4],
  s24a:[3], s24b:[1], s24c:[2], s25a:[2], s25b:[1], s25c:[2],
  s26a:[1], s26b:[2], s26c:[1], s27a:[1], s27b:[1], s27c:[1],
  s28a:[2], s28b:[1], s28c:[2], s29a:[1], s29b:[1], s29c:[3],
  s30a:[1], s30b:[2], s30c:[1], s31a:[1], s31b:[1], s31c:[2],
  s32a:[3], s32b:[1], s32c:[3], s33a:[2], s33b:[1], s33c:[2],
  s34a:[1], s34b:[1], s34c:[3], s35a:[4], s35b:[1], s35c:[3],
  s36a:[3], s36b:[1], s36c:[3], s37a:[1], s37b:[2], s37c:[2],
  s17d:[1,3], s18d:[5,6], s19d:[4,5], s20d:[3,6], s21d:[4,5], s22d:[5,4],
  s23d:[4,5], s24d:[2,5], s25d:[2,3], s26d:[5,1], s27d:[2,5], s28d:[3,5],
  s29d:[1,5], s30d:[4,5], s31d:[4,6], s32d:[4,5], s33d:[2,5], s34d:[1,4],
  s35d:[3,4], s36d:[4,5], s37d:[1,4], s38e:[1,3], s38f:[1,4], s38a:[1,4],
  s38b:[1,4], s38c:[1,3], s38d:[1,5]
};
export function storyClue(book,index){
  const own=book.questions[index]?.pages;
  if(own){const pages=own.slice(book.long?-2:-3);return {page:pages[0],pages,lines:pages.map(n=>book.pages[n-1].text)};}
  const page=evidencePages[book.id]?.[index];
  if(!book.pages[page-1])return null;
  const pages=book.id==='s9b'?[1,3]:[page];
  // Include the referent or reply when the evidence crosses a page break.
  if(['s19c','s7c','s6c'].includes(book.id))pages.push(page+1);
  return {page,pages,lines:pages.map(n=>book.pages[n-1].text)};
}
