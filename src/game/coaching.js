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
    if(candidate.act!==q.act || candidate.independent)break;
    if(target(candidate)===target(q))continue;
    queue.splice(index+1,0,...queue.splice(i,1));
    return true;
  }
  return false;
}
export function correction(q, picked) {
  const target = q.options[q.answer];
  const chosen = q.options[picked];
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
    case 'word-chain':
      return [(q.pos+1)+'ばんめを '+target.label+' に かえよう。','Change just this part.'];
    case 'syllable-chop':
      return ['おとの まとまりで わけよう。','One part per beat.'];
    case 'word-sum':
      return ['ひだりから つなげよう。','Join the parts in order.'];
    case 'minimal-pair':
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

export function buildHint(q,index) {
  const part=q.slots[index];
  const unit=q.type==='sentence'?'ことば':'パーツ';
  return [(index+1)+'ばんめの '+unit+'は '+part+' だよ。','Put “'+part+'” in gap '+(index+1)+'.'];
}
