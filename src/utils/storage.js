const USED_WORDS_KEY = 'wic_used_words'

export function getUsedWords() {
  return JSON.parse(localStorage.getItem(USED_WORDS_KEY) || '[]')
}

export function markWordUsed(wordId) {
  const used = getUsedWords()
  used.push(wordId)
  if (used.length > 50) used.shift()
  localStorage.setItem(USED_WORDS_KEY, JSON.stringify(used))
}

export function clearUsedWords() {
  localStorage.removeItem(USED_WORDS_KEY)
}
