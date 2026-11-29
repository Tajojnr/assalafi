import type { AvatarState, GpuSeries, Product, ProductCategory } from '../types';
import { GPU_SERIES_LABELS } from './catalog-filter';
import { CATEGORY_LABELS } from './categories';
import { CONDITION_LABELS, PRICE_ON_REQUEST, canAddToCart, formatNaira } from './format';
import {
  DISCLOSURES,
  PRE_ORDER_TERMS,
  RETURN_DAYS,
  RETURN_TERMS,
  SHOP,
  SWAP_CONDITIONS,
  SWAP_NOTE,
  WARRANTY_DAYS,
  WARRANTY_EXCLUSIONS,
} from './policy';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type UseCase =
  | 'gaming'
  | 'creative'
  | 'programming'
  | 'study'
  | 'business'
  | 'portable';

/** What the assistant remembers between messages. */
export interface AssistantContext {
  useCase: UseCase | null;
  budgetMin: number | null;
  budgetMax: number | null;
  /** Listings already recommended, so "other options" never repeats them. */
  shownIds: string[];
}

export type AssistantActionType = 'OPEN_CUSTOM_ORDER' | 'OPEN_WHATSAPP' | 'OPEN_POLICY';

export interface AssistantAction {
  type: AssistantActionType;
  label: string;
  /** Prefilled text for OPEN_WHATSAPP. */
  message?: string;
}

/** A listing shown as a card in the chat. */
export interface AssistantPick {
  product: Product;
  priceLabel: string;
  details: string[];
  canBuy: boolean;
}

export interface AssistantReply {
  text: string;
  picks: AssistantPick[];
  actions: AssistantAction[];
  suggestions: string[];
  emotion: AvatarState;
}

export interface AssistantResult {
  reply: AssistantReply;
  context: AssistantContext;
}

export const ASSISTANT_NAME = 'As-salafi Assistant';

export const ASSISTANT_GREETING =
  'Assalamu alaykum. I am the As-salafi assistant, an automated guide for this store. I can help you choose a laptop, look up a listing, or explain the warranty, returns and other policies.';

export const STARTER_CHIPS: string[] = [
  'Help me choose a laptop',
  'Gaming laptop under 1.2m',
  'What does the warranty cover?',
  'Where is the shop?',
];

export const EMPTY_CONTEXT: AssistantContext = {
  useCase: null,
  budgetMin: null,
  budgetMax: null,
  shownIds: [],
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_PICKS = 3;
const MIN_BUDGET = 50_000;
const MAX_BUDGET = 50_000_000;
const NOT_ELIGIBLE = -100;

const LAPTOP_CATEGORIES: readonly ProductCategory[] = ['gaming_laptops', 'laptops'];

const GPU_SCORE: Record<GpuSeries, number> = {
  rtx_40: 4,
  rtx_30: 3,
  rtx_20: 2,
  gtx: 1,
};

const USE_CASE_LABELS: Record<UseCase, string> = {
  gaming: 'gaming',
  creative: 'video editing and design',
  programming: 'programming',
  study: 'school or study',
  business: 'office and business work',
  portable: 'portability',
};

const USE_CASE_PATTERNS: ReadonlyArray<readonly [UseCase, RegExp]> = [
  ['gaming', /\b(gam(e|es|ing|er)|fps|fortnite|pubg|gta|call of duty|cod|esports?|rtx|gtx)\b/],
  [
    'creative',
    /\b(video|edit(ing|or)?|premiere|render(ing)?|3d|blender|photoshop|illustrator|design(er|ing)?|animation|creator|autocad|cad|architect(ure)?|engineering)\b/,
  ],
  ['programming', /\b(cod(e|ing)|program(ming|mer)?|develop(er|ment)?|software|python|docker)\b/],
  ['study', /\b(school|student|university|uni|college|study|studies|assignments?|research|lectures?)\b/],
  ['business', /\b(office|business|work|excel|accounting|meetings?|zoom|executive|professional)\b/],
  ['portable', /\b(light|lightweight|portable|travel(ling)?|thin|carry)\b/],
];

const CATEGORY_PATTERNS: ReadonlyArray<readonly [ProductCategory, RegExp]> = [
  ['iphones', /\biphones?\b/],
  ['samsung', /\b(samsung|galaxy)\b/],
  ['gaming_phones', /\b(gaming phones?|redmagic|rog phone|poco|infinix|tecno|iqoo)\b/],
  ['consoles_vr', /\b(steam deck|consoles?|vr|quest|handhelds?)\b/],
  ['mice', /\b(mouse|mice)\b/],
  ['headsets', /\b(headsets?|headphones?)\b/],
  ['earbuds', /\b(earbuds?|airpods|buds)\b/],
  ['laptop_stands', /\bstands?\b/],
  ['coolers', /\b(coolers?|cooling pads?)\b/],
  ['workspace', /\b(monitors?|desks?|chairs?|docking|lamps?)\b/],
  ['power', /\b(power ?banks?|chargers?|starlink|power station|solar)\b/],
  ['setups', /\b(setups?|bundles?)\b/],
];

type FaqTopic =
  | 'refund'
  | 'preorder'
  | 'swap'
  | 'warranty'
  | 'condition'
  | 'delivery'
  | 'payment'
  | 'negotiate'
  | 'authenticity'
  | 'location';

const FAQ_PATTERNS: ReadonlyArray<readonly [FaqTopic, RegExp]> = [
  ['refund', /\b(refunds?|money back|returns?|returned)\b/],
  ['preorder', /\bpre[- ]?orders?\b/],
  ['swap', /\b(swaps?|swapping|trade[- ]?in)\b/],
  ['warranty', /\b(warrant(y|ies)|guarantee|defect(s|ive)?|faulty|repairs?|covered|coverage)\b/],
  ['condition', /\b(condition|battery|screen|scratch(es)?|dead pixels?|grades?)\b/],
  ['delivery', /\b(deliver(y|ies)?|shipping|waybill|dispatch|courier)\b/],
  ['payment', /\b(pay|payments?|paying|instal+ments?|deposit|part payment)\b/],
  ['negotiate', /\b(discounts?|negotiat(e|ion)|last price|bargain)\b/],
  ['authenticity', /\b(original|genuine|authentic|fake|scam|legit)\b/],
  [
    'location',
    /\b(where (are|is) (you|the shop|your shop)|location|address|located|directions?|contact|email|whatsapp|opening hours|working hours|hours|phone number|your number)\b/,
  ],
];

const HUMAN_PATTERN =
  /\b(human|real person|customer (care|service)|staff|(talk|speak) to (the )?(shop|owner|someone|a person))\b/;
const GREETING_PATTERN = /^(hi|hello|hey|salam|assalamu|assalam|good (morning|afternoon|evening))\b/;
const THANKS_PATTERN = /\b(thanks|thank you|jazak\w*|appreciate)\b/;
const IDENTITY_PATTERN = /\b(who are you|what are you|are you (a )?(bot|human|real)|your name)\b/;
const RESET_PATTERN = /\b(start over|reset|new search|begin again)\b/;
const LAPTOP_INTENT = /\b(laptops?|notebooks?|recommend|suggest|which one|best|choose|pick)\b/;
const AVAILABILITY_QUESTION =
  /\b(do you (have|sell|stock|offer)|is there|are there|can you (get|source|find|order)|looking for)\b/;
const MIN_QUALIFIER = /(over|above|at least|minimum|more than|starting from|from)$/;
const UNIT_TOKEN = /^\d+(gb|tb|mb|hz|mah|w|k|m|th|nd|rd|st)$/;

/** Words that never identify a single listing on their own. */
const GENERIC_WORDS = new Set([
  'gaming', 'rtx', 'gtx', 'pro', 'max', 'ultra', 'plus', 'series', 'core', 'intel', 'amd',
  'laptop', 'notebook', 'new', 'used', 'wireless', 'bluetooth', 'hp', 'dell', 'asus', 'acer',
  'lenovo', 'msi', 'alienware', 'apple', 'samsung', 'xiaomi', 'infinix', 'tecno', 'nubia',
  'sony', 'logitech', 'razer', 'anker',
]);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'you', 'with', 'have', 'any', 'what', 'which', 'how', 'much', 'is',
  'are', 'can', 'do', 'does', 'me', 'my', 'want', 'need', 'looking', 'price', 'cost',
  'available', 'stock', 'in', 'under', 'below', 'about', 'please', 'show', 'tell', 'of', 'to',
  'on', 'it', 'this', 'that', 'your', 'got', 'get', 'buy', 'from', 'than', 'less', 'more',
  'over', 'above', 'between', 'budget', 'around', 'best', 'good', 'cheap',
]);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

type BuyableProduct = Product & { price: number };

const isBuyable = (product: Product): product is BuyableProduct =>
  product.price !== null && canAddToCart(product);

const isWithinBudget = (price: number, min: number | null, max: number | null): boolean =>
  (min === null || price >= min) && (max === null || price <= max);

const lowerFirst = (value: string): string => value.charAt(0).toLowerCase() + value.slice(1);

const CUSTOM_ORDER_ACTION: AssistantAction = {
  type: 'OPEN_CUSTOM_ORDER',
  label: 'Request a specific device',
};

const POLICY_ACTION: AssistantAction = {
  type: 'OPEN_POLICY',
  label: 'Read the full policy',
};

const DEFAULT_SUGGESTIONS = [
  'Help me choose a laptop',
  'What does the warranty cover?',
  'Talk to the shop',
];

function makeReply(
  text: string,
  overrides: Partial<Omit<AssistantReply, 'text'>> = {},
): AssistantReply {
  return {
    text,
    picks: [],
    actions: [],
    suggestions: DEFAULT_SUGGESTIONS,
    emotion: 'explaining',
    ...overrides,
  };
}

function buildEnquiryMessage(context: AssistantContext): string {
  const details: string[] = [];
  if (context.useCase) details.push(`Main use: ${USE_CASE_LABELS[context.useCase]}.`);
  if (context.budgetMax !== null) {
    details.push(`Budget: up to ${formatNaira(context.budgetMax)}.`);
  } else if (context.budgetMin !== null) {
    details.push(`Budget: from ${formatNaira(context.budgetMin)}.`);
  }
  if (details.length === 0) return 'Hello, I have a question about a listing.';
  return ['Hello, I would like some help choosing a laptop.', ...details].join(' ');
}

const whatsappAction = (context: AssistantContext): AssistantAction => ({
  type: 'OPEN_WHATSAPP',
  label: 'Message the shop on WhatsApp',
  message: buildEnquiryMessage(context),
});

// ---------------------------------------------------------------------------
// Understanding the message
// ---------------------------------------------------------------------------

interface Budget {
  min: number | null;
  max: number | null;
}

interface MoneyMention {
  value: number;
  index: number;
}

/** Finds naira amounts such as 650k, 1.2m, 1 million or 1,350,000. */
function findMoney(text: string): MoneyMention[] {
  const pattern = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(million|thousand|k|m)?\b/g;
  const mentions: MoneyMention[] = [];

  for (const match of text.matchAll(pattern)) {
    const amount = Number((match[1] ?? '').replace(/,/g, ''));
    const unit = match[2];
    const multiplier =
      unit === 'million' || unit === 'm' ? 1_000_000 : unit === 'thousand' || unit === 'k' ? 1_000 : 1;
    const value = amount * multiplier;
    if (value >= MIN_BUDGET && value <= MAX_BUDGET) {
      mentions.push({ value, index: match.index ?? 0 });
    }
  }
  return mentions;
}

function parseBudget(text: string): Budget | null {
  const mentions = findMoney(text);
  const first = mentions[0];
  if (!first) return null;

  if (mentions.length >= 2) {
    const values = mentions.map((mention) => mention.value);
    return { min: Math.min(...values), max: Math.max(...values) };
  }

  const lead = text.slice(Math.max(0, first.index - 24), first.index).replace(/[\s\u20A6]+$/, '');
  return MIN_QUALIFIER.test(lead)
    ? { min: first.value, max: null }
    : { min: null, max: first.value };
}

function detectUseCase(text: string): UseCase | null {
  for (const [useCase, pattern] of USE_CASE_PATTERNS) {
    if (pattern.test(text)) return useCase;
  }
  return null;
}

function detectBrand(text: string, products: Product[]): string | null {
  const words = new Set(text.match(/[a-z0-9]+/g) ?? []);
  const brands = new Set(
    products.filter((product) => LAPTOP_CATEGORIES.includes(product.category)).map((product) => product.brand),
  );
  for (const brand of brands) {
    const lower = brand.toLowerCase();
    if (lower !== 'other' && words.has(lower)) return brand;
  }
  return null;
}

function detectCategory(text: string): ProductCategory | null {
  for (const [category, pattern] of CATEGORY_PATTERNS) {
    if (pattern.test(text)) return category;
  }
  return null;
}

/** A topic question wins, except that condition words next to a budget or use mean a laptop search. */
function matchFaq(text: string, hasSignal: boolean): FaqTopic | null {
  for (const [topic, pattern] of FAQ_PATTERNS) {
    if (topic === 'condition' && hasSignal) continue;
    if (pattern.test(text)) return topic;
  }
  return null;
}

type RefineKind = 'cheaper' | 'stronger' | 'more';

function detectRefine(text: string): RefineKind | null {
  if (/\b(cheaper|lower price|less expensive|more affordable|affordable)\b/.test(text)) return 'cheaper';
  if (/\b(better|more powerful|stronger|faster|premium|upgrade|higher spec)\b/.test(text)) return 'stronger';
  if (/\b(more|other|another|else|different|alternatives?)\b/.test(text)) return 'more';
  return null;
}

/** Finds listings the customer named, by model words rather than general ones. */
function findListings(text: string, products: Product[]): Product[] {
  const tokens = Array.from(
    new Set(
      (text.match(/[a-z0-9]+/g) ?? []).filter(
        (token) => token.length >= 2 && !STOP_WORDS.has(token) && !UNIT_TOKEN.test(token),
      ),
    ),
  );
  if (tokens.length === 0) return [];

  const scored = products
    .map((product) => {
      const nameTokens = new Set(product.name.toLowerCase().match(/[a-z0-9]+/g) ?? []);
      const matched = tokens.filter((token) => nameTokens.has(token));
      const hasModelToken = matched.some((token) => token.length >= 3 && /\d/.test(token));
      const hasSpecificWord = matched.length >= 2 && matched.some((token) => !GENERIC_WORDS.has(token));
      return { product, count: matched.length, isStrong: hasModelToken || hasSpecificWord };
    })
    .filter((entry) => entry.isStrong);

  if (scored.length === 0) return [];
  const best = Math.max(...scored.map((entry) => entry.count));
  return scored
    .filter((entry) => entry.count === best)
    .slice(0, MAX_PICKS)
    .map((entry) => entry.product);
}

// ---------------------------------------------------------------------------
// Describing and ranking listings
// ---------------------------------------------------------------------------

function ramGb(product: Product): number | null {
  if (!product.specsConfirmed) return null;
  const row = product.specs.find((spec) => spec.label.toLowerCase().includes('ram'));
  const match = row?.value.match(/(\d+)\s*gb/i);
  return match?.[1] ? Number(match[1]) : null;
}

function useCaseScore(product: Product, useCase: UseCase | null): number {
  const isGaming = product.category === 'gaming_laptops';
  const gpu = product.gpuSeries ? GPU_SCORE[product.gpuSeries] : 0;
  const ram = ramGb(product) ?? 0;

  switch (useCase) {
    case 'gaming':
      return isGaming ? 10 + gpu : NOT_ELIGIBLE;
    case 'creative':
      return gpu * 2 + (ram >= 16 ? 2 : 0) + (isGaming ? 0 : 1);
    case 'programming':
      return (isGaming ? 1 : 3) + (ram >= 16 ? 2 : 0);
    case 'study':
    case 'business':
    case 'portable':
      return (isGaming ? 0 : 4) + (ram >= 8 ? 1 : 0);
    default:
      return gpu;
  }
}

const rank = (product: BuyableProduct, useCase: UseCase | null, budgetMax: number | null): number =>
  useCaseScore(product, useCase) + (budgetMax !== null ? (product.price / budgetMax) * 3 : 0);

function fitReason(product: Product, useCase: UseCase | null): string | undefined {
  const isEverydayUse = useCase === 'study' || useCase === 'business' || useCase === 'portable';
  return isEverydayUse && product.category === 'laptops'
    ? 'Standard laptop rather than a gaming model'
    : undefined;
}

function availabilityNote(product: Product): string {
  if (product.stockCount === 0) return 'Sold out';
  if (product.stockCount === null) return 'Check availability with the shop';
  return 'In stock';
}

function describeProduct(product: Product, lead?: string): string[] {
  const details: string[] = [];
  if (lead) details.push(lead);
  if (product.gpuSeries) details.push(`${GPU_SERIES_LABELS[product.gpuSeries]} graphics`);
  if (product.condition !== 'ungraded') details.push(CONDITION_LABELS[product.condition]);
  if (product.specsConfirmed) {
    product.specs.slice(0, 3).forEach((row) => details.push(`${row.label}: ${row.value}`));
  } else if (LAPTOP_CATEGORIES.includes(product.category)) {
    details.push('Full specifications on request');
  }
  if (product.isPreOrder) details.push('Pre-order, not covered by the warranty');
  details.push(availabilityNote(product));
  return details;
}

function toPick(product: Product, lead?: string): AssistantPick {
  return {
    product,
    priceLabel: product.price === null ? PRICE_ON_REQUEST : formatNaira(product.price),
    details: describeProduct(product, lead),
    canBuy: canAddToCart(product),
  };
}

/** Lowest, middle and highest price, used when no budget has been given. */
function spreadPicks(candidates: BuyableProduct[]): AssistantPick[] {
  const sorted = [...candidates].sort((a, b) => a.price - b.price);

  if (sorted.length <= 2) {
    return sorted.map((product, index) =>
      toPick(product, sorted.length === 2 ? (index === 0 ? 'Lowest price' : 'Highest price') : undefined),
    );
  }

  const entries: Array<[BuyableProduct | undefined, string]> = [
    [sorted[0], 'Lowest price'],
    [sorted[Math.floor((sorted.length - 1) / 2)], 'Mid-range option'],
    [sorted[sorted.length - 1], 'Highest price'],
  ];
  return entries.flatMap(([product, lead]) => (product ? [toPick(product, lead)] : []));
}

function bestPicks(candidates: BuyableProduct[], context: AssistantContext): AssistantPick[] {
  const { useCase, budgetMax } = context;
  return [...candidates]
    .sort(
      (a, b) =>
        rank(b, useCase, budgetMax) - rank(a, useCase, budgetMax) || b.price - a.price,
    )
    .slice(0, MAX_PICKS)
    .map((product) => toPick(product, fitReason(product, useCase)));
}

function describeCriteria(context: AssistantContext, brand: string | null): string {
  const parts: string[] = [];
  if (context.useCase) parts.push(`for ${USE_CASE_LABELS[context.useCase]}`);
  if (brand) parts.push(`${brand} only`);
  if (context.budgetMin !== null && context.budgetMax !== null) {
    parts.push(`between ${formatNaira(context.budgetMin)} and ${formatNaira(context.budgetMax)}`);
  } else if (context.budgetMax !== null) {
    parts.push(`up to ${formatNaira(context.budgetMax)}`);
  } else if (context.budgetMin !== null) {
    parts.push(`above ${formatNaira(context.budgetMin)}`);
  }
  return parts.join(', ');
}

// ---------------------------------------------------------------------------
// Replies
// ---------------------------------------------------------------------------

const greetingReply = (): AssistantReply =>
  makeReply(ASSISTANT_GREETING, { emotion: 'waving', suggestions: STARTER_CHIPS });

const thanksReply = (): AssistantReply =>
  makeReply('You are welcome. Let me know if you need anything else.', { emotion: 'approved' });

const identityReply = (): AssistantReply =>
  makeReply(
    'I am the As-salafi assistant, an automated guide built into this store. I can recommend laptops by budget and use, look up listings, and explain the warranty, return, pre-order and swap terms. I do not take orders or payments myself, and I am not a member of the shop staff. For anything I cannot answer, I can open WhatsApp with your details filled in.',
    { suggestions: STARTER_CHIPS },
  );

const clarifyReply = (): AssistantReply =>
  makeReply(
    'I can recommend a laptop once I know two things: what you will mainly use it for, and your budget. For example, "gaming, up to 1.2m" or "school work under 500k".',
    {
      suggestions: [
        'Gaming laptop under 1.2m',
        'Laptop for school under 500k',
        'Laptop for video editing',
        'Laptop for programming',
      ],
    },
  );

const fallbackReply = (): AssistantReply =>
  makeReply(
    [
      'I may have misunderstood. Here is what I can help with:',
      '- Recommend a laptop for your budget and use',
      '- Look up a specific model, for example "Alienware m15" or "iPhone 13 Pro Max"',
      '- Explain the warranty, return, pre-order and swap terms',
      '- Open WhatsApp with the shop',
    ].join('\n'),
    { suggestions: STARTER_CHIPS },
  );

function humanReply(context: AssistantContext): AssistantReply {
  return makeReply(
    'For anything beyond what I can answer, the shop is best reached on WhatsApp. I will include what you have told me so far, so you do not need to repeat it.',
    { actions: [whatsappAction(context)], suggestions: ['Help me choose a laptop', 'What does the warranty cover?'] },
  );
}

function notFoundReply(context: AssistantContext): AssistantReply {
  return makeReply(
    'I could not find that in the current listings. If it is not on the site, you can send a request and the shop will reply to you.',
    {
      actions: [CUSTOM_ORDER_ACTION, whatsappAction(context)],
      emotion: 'concern',
      suggestions: ['Help me choose a laptop', 'Talk to the shop'],
    },
  );
}

function faqReply(topic: FaqTopic, text: string, context: AssistantContext): AssistantReply {
  const shop = whatsappAction(context);

  switch (topic) {
    case 'warranty':
      return makeReply(
        [
          `Every laptop is covered by a ${WARRANTY_DAYS}-day warranty from the purchase date on the receipt. It covers defects in materials and workmanship under normal use. The shop repairs the unit or replaces it with a comparable one at its discretion, and the laptop must be returned with proof of purchase.`,
          `Not covered: ${WARRANTY_EXCLUSIONS.map(lowerFirst).join('; ')}.`,
          'Pre-ordered items are handled differently. Ask me about pre-orders for the details.',
        ].join('\n\n'),
        {
          actions: [POLICY_ACTION],
          suggestions: ['Tell me about pre-orders', 'How do swaps work?', 'Help me choose a laptop'],
        },
      );

    case 'preorder':
      return makeReply(PRE_ORDER_TERMS.join(' '), {
        actions: [POLICY_ACTION],
        suggestions: ['What does the warranty cover?', 'Request a specific device'],
      });

    case 'swap':
      return makeReply(
        [SWAP_NOTE, ...SWAP_CONDITIONS.map((condition, index) => `${index + 1}. ${condition}`)].join('\n'),
        { actions: [POLICY_ACTION, shop], suggestions: ['What does the warranty cover?', 'Help me choose a laptop'] },
      );

    case 'condition':
      return makeReply(
        [
          'Used laptops are not perfect, and the shop asks buyers to keep three things in mind:',
          ...DISCLOSURES.map((item) => `- ${item}`),
          'Each listing shows its condition, and this information is repeated on every product page.',
        ].join('\n'),
        { actions: [POLICY_ACTION], suggestions: ['What does the warranty cover?', 'Help me choose a laptop'] },
      );

    case 'refund':
      return makeReply(
        `${RETURN_TERMS.join(' ')} This ${RETURN_DAYS}-day return rule is separate from the ${WARRANTY_DAYS}-day warranty, which covers defects in laptops. If you are unsure whether an item qualifies, please ask the shop.`,
        { actions: [POLICY_ACTION, shop], suggestions: ['What does the warranty cover?', 'How do swaps work?'] },
      );

    case 'delivery':
      return makeReply(
        'I do not have confirmed delivery terms, so I will not promise any. Please ask the shop on WhatsApp about delivery to your location.',
        { actions: [shop], suggestions: ['Where is the shop?', 'Help me choose a laptop'] },
      );

    case 'payment':
      return makeReply(
        'Payment arrangements are confirmed by the shop when you place an order. I cannot confirm instalments or deposits here.',
        { actions: [shop], suggestions: ['Where is the shop?', 'Help me choose a laptop'] },
      );

    case 'negotiate':
      return makeReply(
        'Prices on the site are set by the shop, and I cannot change them. If you would like to discuss a price, message the shop on WhatsApp.',
        { actions: [shop], suggestions: ['Help me choose a laptop', 'What does the warranty cover?'] },
      );

    case 'authenticity':
      return makeReply(
        'I cannot certify a unit myself. What the shop has put in writing is the warranty, the return rule and the condition notes on each listing. For anything beyond that, please ask the shop directly.',
        { actions: [POLICY_ACTION, shop], suggestions: ['What does the warranty cover?', 'Where is the shop?'] },
      );

    case 'location': {
      const lines = [
        `${SHOP.name}, ${SHOP.address}.`,
        `Phone: ${SHOP.phoneDisplay}. Email: ${SHOP.email}.`,
        'You can also message the shop on WhatsApp.',
      ];
      if (/\b(hours|open)\b/.test(text)) {
        lines.push('I do not have the opening hours on record, so please ask the shop.');
      }
      return makeReply(lines.join('\n'), {
        actions: [shop],
        suggestions: ['Help me choose a laptop', 'What does the warranty cover?'],
      });
    }
  }
}

function listingReply(listings: Product[], context: AssistantContext): AssistantReply {
  const lines = [
    listings.length === 1 ? 'This listing matches your question:' : 'These listings match your question:',
  ];
  const hasUnpriced = listings.some((product) => product.price === null);
  if (hasUnpriced) lines.push('Listings without a price are quoted by the shop on request.');

  return makeReply(lines.join('\n\n'), {
    picks: listings.map((product) => toPick(product)),
    actions: hasUnpriced ? [whatsappAction(context)] : [],
    emotion: 'approved',
  });
}

function categoryReply(
  category: ProductCategory,
  products: Product[],
  budget: Budget | null,
  context: AssistantContext,
): AssistantReply {
  const label = CATEGORY_LABELS[category];
  const inCategory = products.filter((product) => product.category === category);
  const onRequest = inCategory.filter((product) => product.price === null).length;
  const buyable = inCategory
    .filter(isBuyable)
    .filter((product) => budget === null || isWithinBudget(product.price, budget.min, budget.max));
  const requestNote = `${onRequest} more ${onRequest === 1 ? 'listing is' : 'listings are'} price on request.`;

  if (buyable.length === 0) {
    const lines = [
      `I do not have any ${label} listed with a price${budget ? ' in that range' : ''} at the moment.`,
    ];
    if (onRequest > 0) lines.push(requestNote);
    return makeReply(lines.join('\n\n'), {
      actions: [CUSTOM_ORDER_ACTION, whatsappAction(context)],
      emotion: 'concern',
      suggestions: ['Help me choose a laptop', 'Talk to the shop'],
    });
  }

  const highestFirst = budget !== null && budget.max !== null;
  const ordered = [...buyable].sort((a, b) => (highestFirst ? b.price - a.price : a.price - b.price));

  const lines = [
    `${label}: ${buyable.length} listed with a price${budget ? ' in your range' : ''}. ${
      highestFirst ? 'Showing the highest within your budget first.' : 'Showing the lowest prices first.'
    }`,
  ];
  if (buyable.length > MAX_PICKS && budget === null) {
    lines.push('Tell me your budget and I will narrow it down.');
  }
  if (onRequest > 0) lines.push(requestNote);

  return makeReply(lines.join('\n\n'), {
    picks: ordered.slice(0, MAX_PICKS).map((product) => toPick(product)),
    emotion: 'approved',
    suggestions: ['Help me choose a laptop', 'Talk to the shop'],
  });
}

// ---------------------------------------------------------------------------
// Recommending laptops
// ---------------------------------------------------------------------------

function recommend(
  products: Product[],
  context: AssistantContext,
  brand: string | null,
): AssistantResult {
  const { useCase, budgetMin, budgetMax, shownIds } = context;
  const criteria = describeCriteria(context, brand);
  const hasBudget = budgetMin !== null || budgetMax !== null;
  const enquiry = whatsappAction(context);

  const pool = products
    .filter(isBuyable)
    .filter(
      (product) =>
        LAPTOP_CATEGORIES.includes(product.category) &&
        (brand === null || product.brand === brand) &&
        useCaseScore(product, useCase) > NOT_ELIGIBLE,
    );
  const withinBudget = pool.filter((product) => isWithinBudget(product.price, budgetMin, budgetMax));
  const fresh = withinBudget.filter((product) => !shownIds.includes(product.id));

  if (fresh.length === 0) {
    if (withinBudget.length > 0) {
      return {
        reply: makeReply(
          `That is everything I currently have listed (${criteria}). If you would like something different, you can send the shop a request.`,
          { actions: [CUSTOM_ORDER_ACTION, enquiry] },
        ),
        context,
      };
    }

    const nearest =
      budgetMax === null
        ? undefined
        : pool.filter((product) => product.price > budgetMax).sort((a, b) => a.price - b.price)[0];

    if (nearest) {
      return {
        reply: makeReply(
          `I do not have a matching laptop listed (${criteria}). The closest option is shown below.`,
          {
            picks: [toPick(nearest, 'Closest option above your budget')],
            actions: [CUSTOM_ORDER_ACTION, enquiry],
            emotion: 'concern',
            suggestions: ['Show cheaper options', 'Talk to the shop'],
          },
        ),
        context: { ...context, shownIds: [nearest.id] },
      };
    }

    return {
      reply: makeReply(
        `I do not have a matching laptop listed with a price (${criteria}). You can send the shop a request, or tell me a different budget.`,
        {
          actions: [CUSTOM_ORDER_ACTION, enquiry],
          emotion: 'concern',
          suggestions: ['Help me choose a laptop', 'Start over'],
        },
      ),
      context,
    };
  }

  const picks = hasBudget ? bestPicks(fresh, context) : spreadPicks(fresh);

  const paragraphs = [
    hasBudget
      ? `Best matches (${criteria}), currently listed with a price:`
      : `Here is the range available (${criteria}), from the lowest price to the highest. Tell me your budget and I will narrow it down.`,
  ];
  if (useCase === 'study' || useCase === 'business' || useCase === 'portable') {
    paragraphs.push(
      'I have favoured standard laptops, because the shop notes that gaming laptops have shorter battery life due to their power demand.',
    );
  }
  if (picks.some((pick) => !pick.product.specsConfirmed)) {
    paragraphs.push('Specifications marked "on request" are confirmed by the shop when you ask.');
  }

  return {
    reply: makeReply(paragraphs.join('\n\n'), {
      picks,
      actions: [enquiry],
      emotion: 'approved',
      suggestions: hasBudget
        ? ['Show cheaper options', 'Show more powerful options', 'Show other options', 'Talk to the shop']
        : ['My budget is 500k', 'My budget is 1 million', 'My budget is 1.5 million'],
    }),
    context: { ...context, shownIds: [...shownIds, ...picks.map((pick) => pick.product.id)] },
  };
}

function refineRecommendation(
  products: Product[],
  context: AssistantContext,
  kind: RefineKind,
  brand: string | null,
): AssistantResult {
  const shownPrices = context.shownIds
    .map((id) => products.find((product) => product.id === id)?.price)
    .filter((price): price is number => typeof price === 'number');

  let next = context;
  if (kind === 'cheaper') {
    if (shownPrices.length > 0) {
      next = { ...context, budgetMin: null, budgetMax: Math.min(...shownPrices) - 1, shownIds: [] };
    } else if (context.budgetMax !== null) {
      next = { ...context, budgetMin: null, budgetMax: Math.round(context.budgetMax * 0.8), shownIds: [] };
    }
  } else if (kind === 'stronger') {
    if (shownPrices.length > 0) {
      next = { ...context, budgetMin: Math.max(...shownPrices) + 1, budgetMax: null, shownIds: [] };
    } else if (context.budgetMax !== null) {
      next = { ...context, budgetMin: context.budgetMax + 1, budgetMax: null, shownIds: [] };
    }
  }

  return recommend(products, next, brand);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

/**
 * Pure function: the same message, catalogue and context always give the same
 * reply, and the new context is returned for the caller to keep.
 */
export function getAssistantReply(
  message: string,
  products: Product[],
  context: AssistantContext,
): AssistantResult {
  const text = message.toLowerCase().replace(/\s+/g, ' ').trim();
  const unchanged = (reply: AssistantReply): AssistantResult => ({ reply, context });

  if (!text) return unchanged(fallbackReply());

  const wordCount = text.split(' ').length;

  if (RESET_PATTERN.test(text)) {
    return {
      reply: makeReply('Starting fresh. What will you mainly use the laptop for, and what is your budget?', {
        suggestions: clarifyReply().suggestions,
      }),
      context: EMPTY_CONTEXT,
    };
  }
  if (HUMAN_PATTERN.test(text)) return unchanged(humanReply(context));
  if (wordCount <= 5 && GREETING_PATTERN.test(text)) return unchanged(greetingReply());
  if (wordCount <= 8 && THANKS_PATTERN.test(text)) return unchanged(thanksReply());
  if (IDENTITY_PATTERN.test(text)) return unchanged(identityReply());

  const budget = parseBudget(text);
  const useCase = detectUseCase(text);
  const brand = detectBrand(text, products);
  const hasSignal = budget !== null || useCase !== null;

  const faq = matchFaq(text, hasSignal);
  if (faq) return unchanged(faqReply(faq, text, context));

  const refine =
    context.shownIds.length > 0 && wordCount <= 8 && !hasSignal ? detectRefine(text) : null;
  if (refine) return refineRecommendation(products, context, refine, brand);

  const listings = findListings(text, products);
  if (listings.length > 0) return unchanged(listingReply(listings, context));

  const category = detectCategory(text);
  if (category) return unchanged(categoryReply(category, products, budget, context));

  if (hasSignal || brand !== null || LAPTOP_INTENT.test(text)) {
    const next: AssistantContext = {
      useCase: useCase ?? context.useCase,
      budgetMin: budget ? budget.min : context.budgetMin,
      budgetMax: budget ? budget.max : context.budgetMax,
      shownIds: [],
    };
    const hasCriteria = next.useCase !== null || next.budgetMin !== null || next.budgetMax !== null;
    if (!hasCriteria && brand === null) return { reply: clarifyReply(), context: next };
    return recommend(products, next, brand);
  }

  if (AVAILABILITY_QUESTION.test(text)) return unchanged(notFoundReply(context));

  return unchanged(fallbackReply());
}