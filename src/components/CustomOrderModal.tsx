import { useEffect, useState, type FormEvent } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { CustomOrder } from '../types';
import { addCustomOrder } from '../lib/storage';
import { formatNaira } from '../lib/format';
import { whatsappUrl } from '../lib/policy';

const MIN_PHONE_DIGITS = 10;
const NOT_SPECIFIED = 'Not specified';

const INPUT_CLASS =
  'w-full rounded-xl border border-gunmetal-700 bg-gunmetal-800 px-3.5 py-2.5 text-xs text-titanium-100 placeholder:text-titanium-600 focus:border-amber-glow focus:outline-none';

const digitsOnly = (value: string): string => value.replace(/\D/g, '');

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

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: 'text' | 'tel';
  inputMode?: 'numeric';
  required?: boolean;
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  inputMode,
  required = false,
}: TextFieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-titanium-400">
        {label}
        {required ? ' *' : ''}
      </span>
      <input
        type={type}
        inputMode={inputMode}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT_CLASS}
      />
    </label>
  );
}

interface CustomOrderDialogProps {
  onClose: () => void;
}

function CustomOrderDialog({ onClose }: CustomOrderDialogProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [device, setDevice] = useState('');
  const [specs, setSpecs] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<CustomOrder | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!name.trim() || !device.trim()) {
      setError('Please fill in your name and the device you want.');
      return;
    }
    if (digitsOnly(phone).length < MIN_PHONE_DIGITS) {
      setError('Enter a phone number with at least 10 digits.');
      return;
    }
    const budgetNaira = Number(digitsOnly(budget));
    if (budgetNaira <= 0) {
      setError('Enter your budget in naira.');
      return;
    }

    setError(null);
    setSubmitted(
      addCustomOrder({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        deviceRequested: device.trim(),
        targetSpecs: specs.trim() || NOT_SPECIFIED,
        budgetNaira,
      }),
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gunmetal-950/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Request a specific device"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-gunmetal-700 bg-gunmetal-900 p-6 text-titanium-100 shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 rounded-xl bg-gunmetal-800 p-2 text-titanium-400 transition-colors hover:bg-gunmetal-700 hover:text-titanium-100"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="space-y-4 pr-8">
            <h3 className="text-lg font-bold text-titanium-100">Send your request</h3>
            <p className="text-sm leading-relaxed text-titanium-300">
              Your request is saved on this device. The shop only receives it when you send
              it on WhatsApp.
            </p>

            <dl className="space-y-1 rounded-2xl border border-gunmetal-700 bg-gunmetal-800/80 p-4 text-xs text-titanium-400">
              <div className="flex justify-between gap-4">
                <dt>Device</dt>
                <dd className="text-right font-semibold text-titanium-100">
                  {submitted.deviceRequested}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Budget</dt>
                <dd className="font-semibold text-amber-glow">
                  {formatNaira(submitted.budgetNaira)}
                </dd>
              </div>
            </dl>

            <a
              href={whatsappUrl(buildWhatsAppMessage(submitted))}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-glow py-3.5 text-xs font-bold uppercase tracking-wider text-gunmetal-950 transition-colors hover:bg-amber-hover"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl border border-gunmetal-700 py-3 text-xs font-semibold text-titanium-300 transition-colors hover:text-titanium-100"
            >
              Back to store
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="pr-8">
              <h3 className="text-lg font-bold text-titanium-100">
                Request a specific device
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-titanium-400">
                Cannot find it in the listings? Tell us the device and your budget.
              </p>
            </div>

            <TextField
              label="Your full name"
              value={name}
              onChange={setName}
              placeholder="e.g. Aliyu Abubakar"
              required
            />
            <TextField
              label="Phone number"
              type="tel"
              value={phone}
              onChange={setPhone}
              placeholder="e.g. 08012345678"
              required
            />
            <TextField
              label="Device you want"
              value={device}
              onChange={setDevice}
              placeholder="e.g. Razer Blade 16 or Dell XPS 15 9530"
              required
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                label="Specifications"
                value={specs}
                onChange={setSpecs}
                placeholder="e.g. 32GB RAM, RTX 4080"
              />
              <TextField
                label="Budget (naira)"
                inputMode="numeric"
                value={budget}
                onChange={setBudget}
                placeholder="e.g. 850,000"
                required
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-status-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-glow py-3.5 text-xs font-bold uppercase tracking-wider text-gunmetal-950 transition-colors hover:bg-amber-hover"
            >
              <Send className="h-4 w-4" />
              <span>Save request</span>
            </button>
          </form>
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