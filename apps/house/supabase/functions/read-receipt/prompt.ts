const maybe = (type: string) => ({ type: [type, 'null'] })

/** The app has the same shape as `Reading` in src/lib/receipt.ts. */
export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_receipt', 'store', 'date', 'time', 'currency', 'items', 'total'],
  properties: {
    is_receipt: { type: 'boolean' },
    store: maybe('string'),
    date: { ...maybe('string'), description: 'YYYY-MM-DD' },
    time: { ...maybe('string'), description: 'HH:MM, 24 hours' },
    currency: { type: 'string', enum: ['EUR', 'BGN'] },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'amount', 'unit', 'cost', 'aisle'],
        properties: {
          name: { type: 'string' },
          amount: { type: 'number' },
          unit: { type: 'string', enum: ['pc', 'kg', 'l'] },
          cost: { ...maybe('number'), description: 'What was paid for the whole row' },
          aisle: { type: 'string', enum: ['produce', 'fridge', 'pantry', 'home', 'other'] },
        },
      },
    },
    total: maybe('number'),
  },
}

export const PROMPT = `These are photos of one Bulgarian shop receipt ("касова бележка"). Several photos are parts of the same receipt from top to bottom and may overlap; list a row that is in two photos once.

Copy what is printed. When something can't be read, use null instead of a guess, and never make up a row to match the total. If the photos do not show a receipt, set is_receipt to false and leave items empty.

- store: the short name people use for the shop, such as "Lidl", "Kaufland", "Billa", "dm", not the company or the address.
- date and time: of the purchase. Bulgarian receipts print day, month, year.
- currency: Bulgaria used the lev (BGN) until the end of 2025 and the euro (EUR) since then. Many receipts print both. From 2026 on the rows are in euro, so use EUR for every number and skip the total in leva. Use BGN only when the rows themselves are in leva.
- items: every product in the order of the receipt.
  - name: in Bulgarian, readable, starting with a capital letter. Write out abbreviations when you are sure of them ("КИС.МЛЯКО 3.6% 400Г" is "Кисело мляко 3,6% 400 г"). Loose fruit, vegetables and meat are just the plain name, such as "Домати". Leave out codes and the VAT letter.
  - amount and unit: "2 x 1,29" is 2 pc; "0,734 кг x 2,49" is 0.734 kg. A package is 1 pc whatever its weight. Without a printed amount it is 1 pc.
  - cost: what was paid for the whole row after its own discount. A discount row under a product lowers the cost of that product and is not an item. A discount on the whole receipt is not an item either.
  - Bags and bottle deposits are items.
  - aisle: produce = fruit and vegetables; fridge = milk, eggs, meat, fish, frozen; pantry = bread, drinks, sweets and other food; home = cleaning, cosmetics, things for the house; other = the rest.
- total: the amount that was paid in the end ("ОБЩА СУМА", "ВСИЧКО"), in the same currency, not the cash given or the change.`
