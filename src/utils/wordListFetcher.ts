import type { Word } from '@/typings'

type TranslationOverrides = Record<string, Record<string, string[]>>

let overridesPromise: Promise<TranslationOverrides> | null = null

function loadTranslationOverrides(): Promise<TranslationOverrides> {
  if (overridesPromise) return overridesPromise
  const URL_PREFIX: string = REACT_APP_DEPLOY_ENV === 'pages' ? '/qwerty-learner' : ''
  overridesPromise = fetch(`${URL_PREFIX}/dicts/translation-overrides.json`)
    .then((response) => (response.ok ? (response.json() as Promise<TranslationOverrides>) : {}))
    .catch(() => ({}))
  return overridesPromise
}

function overrideKey(url: string): string {
  const path = url.split('?')[0].replace(/^.*\/dicts\//, '/dicts/')
  return path.startsWith('/') ? path : `/${path}`
}

export async function wordListFetcher(url: string): Promise<Word[]> {
  const URL_PREFIX: string = REACT_APP_DEPLOY_ENV === 'pages' ? '/qwerty-learner' : ''
  const [response, overrides] = await Promise.all([fetch(URL_PREFIX + url), loadTranslationOverrides()])
  const words: Word[] = await response.json()
  const translations = overrides[overrideKey(url)]
  if (!translations) return words

  for (const word of words) {
    const current = Array.isArray(word.trans) ? word.trans.filter((item) => typeof item === 'string' && item.trim()) : []
    if (current.length > 0) continue
    const replacement = translations[word.name.trim().toLowerCase()]
    if (replacement && replacement.length > 0) word.trans = replacement
  }
  return words
}
