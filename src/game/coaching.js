// Corrections are shown only after the first response has been recorded.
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
