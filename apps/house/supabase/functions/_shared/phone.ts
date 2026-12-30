// What a phone gets, without the libraries for sending, so the tests can read it.
/** From `private.phone`: `home` is the household it is about, `home_name` is there when the person has more than one. */
export type Phone = { endpoint: string; p256dh: string; auth: string; home?: string; home_name?: string | null }
/** `tag`: a newer notification with the same one takes the place of the older. */
export type Push = { title: string; body?: string; url: string; tag: string }

/** The app opens the right household from the link, and the text says which one it is when there are several. */
export const forPhone = ({ home, home_name }: Pick<Phone, 'home' | 'home_name'>, push: Push): Push => ({
  ...push,
  ...(home_name && { body: push.body ? `${home_name}: ${push.body}` : home_name, tag: `${push.tag}-${home}` }),
  url: home ? `${push.url}${push.url.includes('?') ? '&' : '?'}dom=${home}` : push.url,
})
