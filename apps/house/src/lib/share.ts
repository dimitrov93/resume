type Say = (text: string) => void

export const copyText = (text: string, say: Say) => navigator.clipboard.writeText(text).then(() => say('Копирано.'), () => say('Не се копира.'))

/** Opens the phone's own menu for sending, or copies the link where there is none. */
export const share = (text: string, url: string, say: Say) => (navigator.share ? navigator.share({ text, url }).catch(() => {}) : copyText(url, say))

export const inviteUrl = (code: string) => `${window.location.origin}/p/${code}`
