let open = () => {}
/** Settled once there is something to show under the opening screen: the data, or a message that it did not come. */
export const opened = new Promise<void>((resolve) => (open = resolve))
export const setOpened = () => open()
