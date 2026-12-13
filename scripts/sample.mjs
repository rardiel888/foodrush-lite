// An editable menu, without any preconfigured users or orders.
export function samples(currency) {
  return [
    [
      'burger',
      'Dockside double',
      'Two smashed patties, cheddar, pickled onion and house sauce on a toasted bun.',
      1250,
      75000,
    ],
    [
      'pizza',
      'Basil & burrata',
      'Blistered crust, plum tomatoes, fresh burrata and basil oil.',
      1490,
      89000,
    ],
    [
      'tacos',
      'Citrus tacos',
      'Three corn tortillas with grilled chicken, lime slaw and coriander.',
      1050,
      62500,
    ],
    [
      'bowl',
      'Sesame rice bowl',
      'Ginger rice, glazed tofu, cucumber, carrots and toasted sesame.',
      1100,
      65000,
    ],
    [
      'fries',
      'Sea salt fries',
      'Hand-cut potatoes with smoked paprika and roasted garlic mayo.',
      425,
      25000,
    ],
    ['salad', 'Market greens', 'Crisp greens, radish, avocado and lemon vinaigrette.', 795, 47500],
    ['soda', 'Pink lemonade', 'Fresh lemon, crushed berries and sparkling water over ice.', 350, 20000],
    ['cake', 'Chocolate slice', 'Dark chocolate sponge, cocoa cream and a cherry on top.', 550, 32500],
  ].map(([art, name, description, usd, dop]) => ({
    art,
    name,
    description,
    price: currency === 'USD' ? usd : dop,
    active: true,
  }))
}
