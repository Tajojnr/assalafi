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

export interface FaqItem {
  question: string;
  answer: string;
}

const [signsOfUse, battery, screens] = DISCLOSURES;

/**
 * Every answer is built from policy.ts, so this page can only say what the
 * signed warranty, the shop's return rule and the disclosures say.
 */
export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'How long is the warranty on a laptop?',
    answer: `Laptops bought from ${SHOP.name} are covered for ${WARRANTY_DAYS} days from the purchase date on the receipt. The cover is against defects in materials and workmanship under normal use. The warranty is non-transferable and is the sole remedy for defects.`,
  },
  {
    question: 'What happens if my laptop has a defect within the warranty period?',
    answer: `At its sole discretion, the shop repairs the laptop or replaces it with a comparable unit. You must return the laptop with proof of purchase, and the claim must be made within the ${WARRANTY_DAYS} days.`,
  },
  {
    question: 'What does the warranty not cover?',
    answer: `The warranty does not cover: ${WARRANTY_EXCLUSIONS.map(
      (item) => item.charAt(0).toLowerCase() + item.slice(1),
    ).join('; ')}.`,
  },
  {
    question: 'Can I return an item and get a refund?',
    answer: `${RETURN_TERMS.join(' ')} This ${RETURN_DAYS}-day return rule is separate from the ${WARRANTY_DAYS}-day warranty, which covers defects in laptops. Message the shop on WhatsApp on ${SHOP.phoneDisplay} if you are unsure whether an item qualifies.`,
  },
  {
    question: 'Are pre-ordered items covered by the warranty?',
    answer: PRE_ORDER_TERMS.join(' '),
  },
  {
    question: 'Will a used laptop show signs of use?',
    answer: signsOfUse,
  },
  {
    question: 'How is the battery on a used gaming laptop?',
    answer: battery,
  },
  {
    question: 'Can a used laptop have screen defects?',
    answer: screens,
  },
  {
    question: 'Can I swap my laptop for a better one?',
    answer: `${SWAP_NOTE} The conditions are: ${SWAP_CONDITIONS.join(' ')}`,
  },
  {
    question: 'How can I check the condition of a specific unit before I buy?',
    answer: `Message ${SHOP.name} on WhatsApp on ${SHOP.phoneDisplay} and ask about the exact unit. Some listings have not been graded yet and show "Not yet graded", so ask for the unit's condition before you pay.`,
  },
  {
    question: 'What does "Price on request" mean?',
    answer:
      'The shop has not published a price for that listing online. Message the shop on WhatsApp and it will confirm the price and availability.',
  },
  {
    question: 'Where is the shop?',
    answer: `${SHOP.name} is at ${SHOP.address}. Phone: ${SHOP.phoneDisplay}. Email: ${SHOP.email}.`,
  },
];