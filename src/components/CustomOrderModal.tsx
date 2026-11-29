import { useEffect, useState, type FormEvent } from 'react';
import type { AvatarState, CustomOrder } from '../types';
import { formatNaira } from '../lib/format';
import { whatsappUrl } from '../lib/policy';
import { getCustomOrders, saveCustomOrders } from '../lib/storage';
import { insertCustomOrderToDB, isSupabaseConfigured } from '../lib/supabase';
import { useTypewriter } from '../lib/use-typewriter';
import { AvatarStage } from './AvatarStage';
import { toWhatsappNumber } from './admin/contact';

const NOT_SPECIFIED = 'Not specified';
const MAX_BUDGET = 1_000_000_000;

/**
 * Added to the closing message, for example 'within 24 hours'. Leave it empty until
 * the shop has agreed a response time it can keep.
 */
const RESPONSE_TIME = '';

const BUDGET_SHORTCUTS = [500_000, 1_000_000, 1_500_000, 2_000_000] as const;

const FIELD =
  'w-full rounded-lg border border-gunmetal-600 bg-gunmetal-800 px-3.5 py-3 text-base text-titanium-100 placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm';
const SECONDARY_BUTTON =
  'rounded-lg border border-gunmetal-600 px-4 py-2.5 text-sm text-titanium-300 transition-colors hover:border-titanium-300 hover:text-titanium-100';
const PRIMARY_BUTTON =
  'rounded-lg bg-amber-glow px-4 py-2.5 text-sm font-bold text-gunmetal-950 transition-colors hover:bg-amber-hover disabled:cursor-not-allowed disabled:opacity-40';

type FieldKey = 'name' | 'device' | 'specs' | 'budget' | 'phone';
type Step = FieldKey | 'review';
type Values = Record<FieldKey, string>;

const STEPS: readonly FieldKey[] = ['name', 'device', 'specs', 'budget', 'phone'];
const EMPTY_VALUES: Values = { name: '', device: '', specs: '', budget: '', phone: '' };

interface FieldConfig {
  label: string;
  placeholder: string;
  type: 'text' | 'tel';
  autoComplete?: string;
  hint?: string;
}

const FIELDS: Record<FieldKey, FieldConfig> = {
  name: { label: 'Your full name', placeholder: 'e.g. Aliyu Abubakar', type: 'text', autoComplete: 'name' },
  device: {
    label: 'Device you want',
    placeholder: 'e.g. Razer Blade 16 or Dell XPS 15 9530',
    type: 'text',
  },
  specs: {
    label: 'Specifications',
    placeholder: 'e.g. 32GB RAM, RTX 4080, 1TB storage',
    type: 'text',
    hint: 'Optional. You can skip this.',
  },
  budget: {
    label: 'Budget in naira',
    placeholder: 'e.g. 850,000',
    type: 'text',
    hint: 'You can type 850,000, 850k or 1.5m.',
  },
  phone: {
    label: 'Phone number',
    placeholder: 'e.g. 08012345678',
    type: 'tel',
    autoComplete: 'tel',
  },
};

const REVIEW_ROWS: ReadonlyArray<{ key: FieldKey; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'device', label: 'Device' },
  { key: 'specs', label: 'Specifications' },
  { key: 'budget', label: 'Budget' },
  { key: 'phone', label: 'Phone' },
];

const NAIRA_PATTERN =
  /^(?:\u20A6|ngn|n)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(million|thousand|k|m)?$/;

/** Understands 850000, 850,000, 850k and 1.5m. Returns null for anything else. */
function parseNaira(input: string): number | null {
  const match = NAIRA_PATTERN.exec(input.trim().toLowerCase());
  if (!match) return null;

  const amount = Number((match[1] ?? '').replace(/,/g, ''));
  const unit = match[2];
  const multiplier =
    unit === 'million' || unit === 'm' ? 1_000_000 : unit === 'thousand' || unit === 'k' ? 1_000 : 1;
  const value = Math.round(amount * multiplier);
  return value > 0 && value <= MAX_BUDGET ? value : null;
}

function validate(field: FieldKey, values: Values): string {
  switch (field) {
    case 'name':
      return values.name.trim().length < 2 ? 'Please enter your full name.' : '';
    case 'device':
      return values.device.trim().length < 2 ? 'Please tell me which device you are looking for.' : '';
    case 'specs':
      return '';
    case 'budget':
      return parseNaira(values.budget) === null
        ? 'Please enter your budget in naira, for example 850,000 or 850k.'
        : '';
    case 'phone':
      return toWhatsappNumber(values.phone.trim()) === null
        ? 'Please enter a valid phone number, for example 08012345678.'
        : '';
  }
}

const firstName = (fullName: string): string => fullName.trim().split(/\s+/)[0] ?? '';

function questionFor(step: Step, name: string): string {
  switch (step) {
    case 'name':
      return 'Assalamu alaykum. I will take your request for a specific device. What is your full name?';
    case 'device':
      return `Thank you, ${firstName(name)}. Which device are you looking for?`;
    case 'specs':
      return 'Do any specifications matter to you, such as RAM, graphics card or storage? You can skip this.';
    case 'budget':
      return 'What is your budget in naira?';
    case 'phone':
      return 'Last question. Which phone number should the shop reach you on?';
    case 'review':
      return 'Please check your request. If everything is correct, I will send it to the shop.';
  }
}

function buildWhatsAppMessage(order: CustomOrder): string {
  return [
    'Hello, I would like to request a specific device.',
    '',
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Device: ${order.deviceRequested}`,
    `Specifications: ${order.targetSpecs}`,
    `Budget: ${formatNaira(order.budgetNaira)}`,
    '',
    'Please let me know if you can source it.',
  ].join('\n');
}

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-amber-glow"
    />
  );
}

interface CustomOrderDialogProps {
  onClose: () => void;
}

function CustomOrderDialog({ onClose }: CustomOrderDialogProps) {
  const [step, setStep] = useState<Step>('name');
  const [values, setValues] = useState<Values>(EMPTY_VALUES);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [failureUrl, setFailureUrl] = useState<string | null>(null);
  const [savedOrder, setSavedOrder] = useState<CustomOrder | null>(null);

  const activeField: FieldKey | null = step === 'review' ? null : step;
  const budgetNaira = parseNaira(values.budget);

  const speech = savedOrder
    ? `Your request has been placed, ${firstName(savedOrder.customerName)}. ${
        RESPONSE_TIME
          ? `The shop will contact you ${RESPONSE_TIME} on ${savedOrder.customerPhone}.`
          : `The shop will contact you on ${savedOrder.customerPhone}.`
      } Thank you for your patience.`
    : failureUrl !== null
      ? 'I could not record your request online. Please try again, or send it to the shop on WhatsApp.'
      : isSaving
        ? 'One moment while I send your request to the shop.'
        : questionFor(step, values.name);

  const { shown, isDone } = useTypewriter(speech);

  const emotion: AvatarState = savedOrder
    ? 'approved'
    : failureUrl !== null || error !== ''
      ? 'concern'
      : isSaving
        ? 'thinking'
        : step === 'name' && !isDone
          ? 'waving'
          : 'explaining';

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onClose]);

  const updateValue = (key: FieldKey, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setError('');
  };

  const returnToReview = () => {
    setIsEditing(false);
    setStep('review');
  };

  const goNext = () => {
    if (isEditing) {
      returnToReview();
      return;
    }
    const index = activeField === null ? -1 : STEPS.indexOf(activeField);
    setStep(STEPS[index + 1] ?? 'review');
  };

  const handleStepSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (activeField === null) return;
    const message = validate(activeField, values);
    if (message) {
      setError(message);
      return;
    }
    setError('');
    goNext();
  };

  const goBack = () => {
    setError('');
    if (activeField === null) {
      setStep('phone');
      return;
    }
    if (isEditing) {
      const message = validate(activeField, values);
      if (message) {
        setError(message);
        return;
      }
      returnToReview();
      return;
    }
    const previous = STEPS[STEPS.indexOf(activeField) - 1];
    if (previous) setStep(previous);
  };

  const skipSpecs = () => {
    updateValue('specs', '');
    goNext();
  };

  const editField = (key: FieldKey) => {
    setError('');
    setIsEditing(true);
    setStep(key);
  };

  const handleSend = async () => {
    if (isSaving) return;
    if (budgetNaira === null) {
      editField('budget');
      return;
    }

    const order: CustomOrder = {
      id: crypto.randomUUID(),
      customerName: values.name.trim(),
      customerPhone: values.phone.trim(),
      deviceRequested: values.device.trim(),
      targetSpecs: values.specs.trim() || NOT_SPECIFIED,
      budgetNaira,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    setIsSaving(true);
    setFailureUrl(null);

    if (isSupabaseConfigured) {
      const saved = await insertCustomOrderToDB(order).catch(() => false);
      if (!saved) {
        setFailureUrl(whatsappUrl(buildWhatsAppMessage(order)));
        setIsSaving(false);
        return;
      }
    }

    saveCustomOrders([order, ...getCustomOrders()]);
    setSavedOrder(order);
    setIsSaving(false);
  };

  const reviewValue = (key: FieldKey): string => {
    if (key === 'specs') return values.specs.trim() || NOT_SPECIFIED;
    if (key === 'budget') return budgetNaira === null ? values.budget : formatNaira(budgetNaira);
    return values[key].trim();
  };

  const showProgress = savedOrder === null && failureUrl === null && activeField !== null;
  const progressIndex = activeField === null ? -1 : STEPS.indexOf(activeField);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gunmetal-950/85 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-order-title"
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gunmetal-700 bg-gunmetal-900 p-5 text-titanium-100 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg border border-gunmetal-600 px-3 py-1.5 text-sm text-titanium-300 transition-colors hover:border-titanium-300 hover:text-titanium-100 disabled:opacity-40"
        >
          Close
        </button>

        <h2 id="custom-order-title" className="pr-20 text-lg font-semibold text-titanium-100">
          Request a specific device
        </h2>
        <p className="mt-1 text-xs text-titanium-400">
          Cannot find it in the listings? Tell the assistant what you need.
        </p>

        <div className="mt-4 flex items-end gap-3">
          <div className="relative h-32 w-24 flex-shrink-0 sm:h-40 sm:w-28">
            <AvatarStage emotion={emotion} />
          </div>

          <div className="relative mb-3 min-w-0 flex-1">
            {/* Screen readers get the whole message once, not letter by letter. */}
            <p className="sr-only" aria-live="polite">
              {speech}
            </p>
            <div
              aria-hidden
              className="min-h-[5rem] rounded-2xl rounded-bl-sm border border-gunmetal-700 bg-gunmetal-800 px-4 py-3 text-sm leading-relaxed text-titanium-100"
            >
              {shown}
              {!isDone && <Caret />}
            </div>
            <span
              aria-hidden
              className="absolute -left-1.5 bottom-4 h-3 w-3 rotate-45 border-b border-l border-gunmetal-700 bg-gunmetal-800"
            />
          </div>
        </div>

        {showProgress && (
          <div className="mt-4">
            <div aria-hidden className="flex gap-1.5">
              {STEPS.map((field, index) => (
                <span
                  key={field}
                  className={`h-1 flex-1 rounded-full ${
                    index <= progressIndex ? 'bg-amber-glow' : 'bg-gunmetal-700'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-titanium-500">
              Question {progressIndex + 1} of {STEPS.length}
            </p>
          </div>
        )}

        {savedOrder ? (
          <div className="mt-4">
            <ul className="divide-y divide-gunmetal-800 rounded-lg border border-gunmetal-700 bg-gunmetal-950/40 px-3.5 text-sm">
              <li className="flex justify-between gap-3 py-2.5">
                <span className="text-titanium-400">Device</span>
                <span className="text-right font-medium text-titanium-100">
                  {savedOrder.deviceRequested}
                </span>
              </li>
              <li className="flex justify-between gap-3 py-2.5">
                <span className="text-titanium-400">Budget</span>
                <span className="text-right font-medium text-amber-glow">
                  {formatNaira(savedOrder.budgetNaira)}
                </span>
              </li>
              <li className="flex justify-between gap-3 py-2.5">
                <span className="text-titanium-400">Status</span>
                <span className="text-right font-medium text-titanium-100">Request placed</span>
              </li>
            </ul>

            <div className="mt-5 flex flex-col gap-2.5">
              <button type="button" onClick={onClose} className={PRIMARY_BUTTON}>
                Back to the store
              </button>
              <a
                href={whatsappUrl(buildWhatsAppMessage(savedOrder))}
                target="_blank"
                rel="noopener noreferrer"
                className={`${SECONDARY_BUTTON} text-center`}
              >
                Also message the shop on WhatsApp
              </a>
            </div>
          </div>
        ) : failureUrl !== null ? (
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isSaving}
              className={PRIMARY_BUTTON}
            >
              {isSaving ? 'Sending...' : 'Try again'}
            </button>
            <a
              href={failureUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${SECONDARY_BUTTON} text-center`}
            >
              Send it on WhatsApp instead
            </a>
            <button type="button" onClick={() => setFailureUrl(null)} className={SECONDARY_BUTTON}>
              Back to my request
            </button>
          </div>
        ) : step === 'review' ? (
          <div className="mt-4">
            <ul className="divide-y divide-gunmetal-800 rounded-lg border border-gunmetal-700 bg-gunmetal-950/40 px-3.5 text-sm">
              {REVIEW_ROWS.map(({ key, label }) => (
                <li key={key} className="flex items-start gap-3 py-2.5">
                  <span className="w-28 flex-shrink-0 text-titanium-400">{label}</span>
                  <span className="min-w-0 flex-1 break-words text-right font-medium text-titanium-100">
                    {reviewValue(key)}
                  </span>
                  <button
                    type="button"
                    onClick={() => editField(key)}
                    disabled={isSaving}
                    aria-label={`Change ${label.toLowerCase()}`}
                    className="flex-shrink-0 text-xs text-amber-glow underline-offset-2 hover:underline disabled:opacity-40"
                  >
                    Change
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex gap-2.5">
              <button type="button" onClick={goBack} disabled={isSaving} className={SECONDARY_BUTTON}>
                Back
              </button>
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={isSaving}
                className={`${PRIMARY_BUTTON} flex-1`}
              >
                {isSaving ? 'Sending...' : 'Send request'}
              </button>
            </div>
          </div>
        ) : (
          activeField !== null && (
            <form key={activeField} onSubmit={handleStepSubmit} noValidate className="mt-4">
              <label htmlFor="custom-order-field" className="sr-only">
                {FIELDS[activeField].label}
              </label>
              <input
                id="custom-order-field"
                type={FIELDS[activeField].type}
                autoComplete={FIELDS[activeField].autoComplete}
                autoFocus
                placeholder={FIELDS[activeField].placeholder}
                value={values[activeField]}
                onChange={(event) => updateValue(activeField, event.target.value)}
                className={FIELD}
              />

              {FIELDS[activeField].hint && (
                <p className="mt-1.5 text-xs text-titanium-500">{FIELDS[activeField].hint}</p>
              )}

              {activeField === 'budget' && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {BUDGET_SHORTCUTS.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => updateValue('budget', String(amount))}
                      className="rounded-full border border-gunmetal-600 px-3 py-1.5 text-xs text-titanium-300 transition-colors hover:border-amber-glow hover:text-amber-glow"
                    >
                      {formatNaira(amount)}
                    </button>
                  ))}
                </div>
              )}

              <div role="alert" aria-live="polite" className="min-h-5 pt-2 text-sm text-status-danger">
                {error}
              </div>

              <div className="mt-2 flex gap-2.5">
                {(isEditing || activeField !== 'name') && (
                  <button type="button" onClick={goBack} className={SECONDARY_BUTTON}>
                    {isEditing ? 'Back to review' : 'Back'}
                  </button>
                )}
                {activeField === 'specs' && !isEditing && (
                  <button type="button" onClick={skipSpecs} className={SECONDARY_BUTTON}>
                    Skip
                  </button>
                )}
                <button type="submit" className={`${PRIMARY_BUTTON} flex-1`}>
                  {isEditing ? 'Save change' : activeField === 'phone' ? 'Review request' : 'Next'}
                </button>
              </div>
            </form>
          )
        )}
      </div>
    </div>
  );
}

interface CustomOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CustomOrderModal({ isOpen, onClose }: CustomOrderModalProps) {
  if (!isOpen) return null;
  return <CustomOrderDialog onClose={onClose} />;
}