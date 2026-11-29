// src/components/AvatarDock.tsx
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Check, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import type { AvatarState, Product } from '../types';
import {
  ASSISTANT_GREETING,
  ASSISTANT_NAME,
  EMPTY_CONTEXT,
  STARTER_CHIPS,
  getAssistantReply,
  type AssistantAction,
  type AssistantContext,
  type AssistantPick,
} from '../lib/assistant';
import { whatsappUrl } from '../lib/policy';

const REPLY_DELAY_MS = 2300;
const FALLBACK_IMAGE = '/assets/assalafy-logo.webp';

const POSES: readonly AvatarState[] = [
  'waving',
  'thinking',
  'explaining',
  'excited',
  'concern',
  'approved',
];

const AVATAR_IMAGES: Record<AvatarState, string> = {
  waving: '/assets/waving-welcome.webp',
  thinking: '/assets/thinking.webp',
  explaining: '/assets/explaining.webp',
  excited: '/assets/excited.webp',
  concern: '/assets/concern.webp',
  approved: '/assets/approved-thumbs-up.webp',
};

const MOTION: Record<AvatarState, string> = {
  waving: 'as-wave',
  thinking: 'as-sway',
  explaining: 'as-float',
  excited: 'as-bounce',
  concern: 'as-shake',
  approved: 'as-pop',
};

const MOTION_CSS = `
  @keyframes as-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
  @keyframes as-sway { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg) translateY(-3px); } }
  @keyframes as-bounce { 0% { transform: translateY(0) scale(1); } 25% { transform: translateY(-16px) scale(1.05); } 50% { transform: translateY(0) scale(1); } 75% { transform: translateY(-7px) scale(1.02); } 100% { transform: translateY(0); } }
  @keyframes as-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-6px) rotate(-2deg); } 40% { transform: translateX(6px) rotate(2deg); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
  @keyframes as-wave { 0%, 60%, 100% { transform: rotate(0); } 66% { transform: rotate(-6deg); } 72% { transform: rotate(6deg); } 78% { transform: rotate(-4deg); } 84% { transform: rotate(3deg); } 90% { transform: rotate(0); } }
  @keyframes as-glow { 0%, 100% { opacity: 0.45; transform: scale(1); } 50% { opacity: 0.9; transform: scale(1.2); } }
  @keyframes as-pop { 0% { opacity: 0; transform: scale(0.92) translateY(6px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }
  .as-float { animation: as-float 3.4s ease-in-out infinite; }
  .as-sway { animation: as-sway 1.5s ease-in-out infinite; }
  .as-bounce { animation: as-bounce 0.9s ease-out both; }
  .as-shake { animation: as-shake 0.7s ease-in-out both; }
  .as-wave { animation: as-wave 5.5s ease-in-out 1.5s infinite; transform-origin: 50% 90%; }
  .as-glow { animation: as-glow 3s ease-in-out infinite; }
  .as-pop { animation: as-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; }
  @media (prefers-reduced-motion: reduce) {
    .as-float, .as-sway, .as-bounce, .as-shake, .as-wave, .as-glow, .as-pop { animation: none; }
  }
`;

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  picks: AssistantPick[];
  actions: AssistantAction[];
}

const createGreeting = (): ChatMessage => ({
  id: 0,
  role: 'assistant',
  text: ASSISTANT_GREETING,
  picks: [],
  actions: [],
});

/** Swaps to the fallback image once, so a missing fallback cannot loop. */
function swapToFallbackImage(event: { currentTarget: HTMLImageElement }): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = 'true';
  image.src = FALLBACK_IMAGE;
}

/** Round portrait for the header. All poses stay mounted and cross-fade. */
function AvatarFace({ emotion }: { emotion: AvatarState }) {
  const [missing, setMissing] = useState<AvatarState[]>([]);
  const shown = [emotion, ...POSES].find((pose) => !missing.includes(pose));

  return (
    <span className="relative flex h-full w-full items-center justify-center bg-gunmetal-800 text-[11px] font-bold text-amber-glow">
      AS
      {POSES.map((pose) => (
        <img
          key={pose}
          src={AVATAR_IMAGES[pose]}
          alt=""
          onError={() =>
            setMissing((current) => (current.includes(pose) ? current : [...current, pose]))
          }
          className={`absolute inset-0 h-full w-full bg-gunmetal-800 object-cover object-top transition-opacity duration-300 ${
            pose === shown ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </span>
  );
}

/** Full-body figure for the stage and launcher. Poses cross-fade, so a change of mood never flickers. */
function AvatarFigure({ emotion }: { emotion: AvatarState }) {
  const [missing, setMissing] = useState<AvatarState[]>([]);
  const shown = [emotion, ...POSES].find((pose) => !missing.includes(pose));

  return (
    <div className="relative h-full w-full">
      {shown === undefined && (
        <span className="absolute inset-0 flex items-end justify-center pb-3 text-lg font-bold text-amber-glow">
          AS
        </span>
      )}
      {POSES.map((pose) => (
        <img
          key={pose}
          src={AVATAR_IMAGES[pose]}
          alt=""
          onError={() =>
            setMissing((current) => (current.includes(pose) ? current : [...current, pose]))
          }
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)] transition-opacity duration-300 ${
            pose === shown ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
}

interface PickCardProps {
  pick: AssistantPick;
  isAdded: boolean;
  onView: (product: Product) => void;
  onAdd: (product: Product) => void;
}

function PickCard({ pick, isAdded, onView, onAdd }: PickCardProps) {
  const { product, priceLabel, details, canBuy } = pick;

  return (
    <div className="mt-3 rounded-xl border border-gunmetal-700 bg-gunmetal-900 p-2.5 sm:p-3">
      <div className="flex gap-2.5">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-gunmetal-700 bg-gunmetal-800 p-1 sm:h-14 sm:w-14">
          <img
            src={product.images[0] ?? FALLBACK_IMAGE}
            alt={product.name}
            onError={swapToFallbackImage}
            className="max-h-full max-w-full object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold leading-snug text-titanium-100">{product.name}</p>
          <p className="mt-0.5 text-xs font-semibold text-amber-glow">{priceLabel}</p>
        </div>
      </div>

      <ul className="mt-2 space-y-0.5 text-[11px] leading-snug text-titanium-400">
        {details.map((detail, index) => (
          <li key={`${index}-${detail}`}>{detail}</li>
        ))}
      </ul>

      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={() => onView(product)}
          className="flex-1 rounded-lg border border-gunmetal-700 py-2 text-[11px] font-semibold text-titanium-100 transition-colors hover:bg-gunmetal-800"
        >
          View listing
        </button>
        {canBuy && (
          <button
            type="button"
            onClick={() => onAdd(product)}
            disabled={isAdded}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-glow py-2 text-[11px] font-bold text-gunmetal-950 shadow-beveled-gold transition-colors hover:bg-amber-hover disabled:cursor-default disabled:opacity-60"
          >
            {isAdded && <Check className="h-3 w-3" />}
            <span>{isAdded ? 'Added' : 'Add to bag'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

interface ReplyExtrasProps {
  message: ChatMessage;
  addedIds: string[];
  onView: (product: Product) => void;
  onAdd: (product: Product) => void;
  onAction: (action: AssistantAction) => void;
}

/** Recommendation cards and shortcut buttons that belong to one assistant reply. */
function ReplyExtras({ message, addedIds, onView, onAdd, onAction }: ReplyExtrasProps) {
  return (
    <>
      {message.picks.map((pick) => (
        <PickCard
          key={pick.product.id}
          pick={pick}
          isAdded={addedIds.includes(pick.product.id)}
          onView={onView}
          onAdd={onAdd}
        />
      ))}

      {message.actions.length > 0 && (
        <div className="mt-3 space-y-2">
          {message.actions.map((action) => (
            <button
              key={action.type}
              type="button"
              onClick={() => onAction(action)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-glow/30 bg-gunmetal-800 px-3 py-2 text-xs font-bold text-amber-glow shadow-inner transition-colors hover:bg-gunmetal-700"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

interface AvatarDockProps {
  products: Product[];
  onOpenProduct: (product: Product) => void;
  onOpenCustomOrder: () => void;
  onOpenPolicy: () => void;
  onAddToCart: (product: Product) => void;
}

export function AvatarDock({
  products,
  onOpenProduct,
  onOpenCustomOrder,
  onOpenPolicy,
  onAddToCart,
}: AvatarDockProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreeting()]);
  const [context, setContext] = useState<AssistantContext>(EMPTY_CONTEXT);
  const [suggestions, setSuggestions] = useState<string[]>(STARTER_CHIPS);
  const [emotion, setEmotion] = useState<AvatarState>('waving');
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [addedIds, setAddedIds] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const takeId = (): number => {
    lastId.current += 1;
    return lastId.current;
  };

  const lastMessage = messages[messages.length - 1];
  const stageMessage =
    !isTyping && lastMessage !== undefined && lastMessage.role === 'assistant'
      ? lastMessage
      : undefined;
  const history = stageMessage ? messages.slice(0, -1) : messages;

  useEffect(() => () => clearTimeout(replyTimer.current), []);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping]);

  const closePanel = () => setIsOpen(false);

  const sendMessage = (raw: string) => {
    const text = raw.trim();
    if (!text || isTyping) return;

    const userMessage: ChatMessage = { id: takeId(), role: 'user', text, picks: [], actions: [] };
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setIsTyping(true);
    setEmotion('thinking');

    replyTimer.current = setTimeout(() => {
      const { reply, context: nextContext } = getAssistantReply(text, products, context);
      const assistantMessage: ChatMessage = {
        id: takeId(),
        role: 'assistant',
        text: reply.text,
        picks: reply.picks,
        actions: reply.actions,
      };
      setMessages((current) => [...current, assistantMessage]);
      setContext(nextContext);
      setSuggestions(reply.suggestions);
      setEmotion(reply.emotion);
      setIsTyping(false);
    }, REPLY_DELAY_MS);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleRestart = () => {
    clearTimeout(replyTimer.current);
    lastId.current = 0;
    setMessages([createGreeting()]);
    setContext(EMPTY_CONTEXT);
    setSuggestions(STARTER_CHIPS);
    setEmotion('waving');
    setIsTyping(false);
    setInput('');
    setAddedIds([]);
  };

  const handleAction = (action: AssistantAction) => {
    if (action.type === 'OPEN_WHATSAPP') {
      window.open(whatsappUrl(action.message), '_blank', 'noopener');
      return;
    }
    closePanel();
    if (action.type === 'OPEN_CUSTOM_ORDER') onOpenCustomOrder();
    else onOpenPolicy();
  };

  const handleView = (product: Product) => {
    closePanel();
    onOpenProduct(product);
  };

  const handleAdd = (product: Product) => {
    onAddToCart(product);
    setAddedIds((current) => (current.includes(product.id) ? current : [...current, product.id]));
  };

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6 print:hidden">
      <style>{MOTION_CSS}</style>

      {isOpen ? (
        <div
          role="dialog"
          aria-label={ASSISTANT_NAME}
          className="flex h-[min(38rem,calc(100dvh-6rem))] w-[calc(100vw-2rem)] max-w-[420px] flex-col overflow-hidden rounded-3xl border border-amber-glow/40 bg-gunmetal-900 shadow-2xl shadow-black/80 backdrop-blur-xl sm:w-[420px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gunmetal-700/80 bg-gunmetal-950/80 px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full border border-amber-glow/50">
                <AvatarFace emotion={emotion} />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-bold text-titanium-100">{ASSISTANT_NAME}</p>
                <p className="truncate font-mono text-[11px] text-titanium-400">
                  {isTyping ? 'Checking the catalogue...' : 'Automated guide'}
                </p>
              </div>
            </div>
            <div className="flex flex-shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Start a new conversation"
                title="Start over"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gunmetal-800 text-titanium-400 transition-colors hover:bg-gunmetal-700 hover:text-titanium-100"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={closePanel}
                aria-label="Close the assistant"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gunmetal-800 text-titanium-400 transition-colors hover:bg-gunmetal-700 hover:text-titanium-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chat history */}
          <div className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 text-xs leading-relaxed sm:px-4 sm:py-4">
            {history.map((message) => (
              <div
                key={message.id}
                className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-amber-glow px-3.5 py-2.5 font-semibold text-gunmetal-950 shadow-md'
                      : 'max-w-[92%] rounded-2xl rounded-bl-sm border border-gunmetal-700/80 bg-gunmetal-950 px-3.5 py-2.5 text-titanium-200'
                  }
                >
                  <p className="whitespace-pre-line">{message.text}</p>
                  <ReplyExtras
                    message={message}
                    addedIds={addedIds}
                    onView={handleView}
                    onAdd={handleAdd}
                    onAction={handleAction}
                  />
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Suggestion chips: one scrolling row on phones, wrapping on larger screens */}
          {suggestions.length > 0 && !isTyping && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-gunmetal-800/60 bg-gunmetal-950/40 px-3 pb-2 pt-2 sm:flex-wrap sm:overflow-visible">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  className="flex-shrink-0 whitespace-nowrap rounded-full border border-gunmetal-700/80 bg-gunmetal-900/90 px-3 py-1.5 text-[11px] font-medium text-titanium-300 shadow-sm transition-all hover:border-amber-glow hover:text-amber-glow active:scale-95 sm:whitespace-normal"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Character stage: full-body avatar beside the latest reply */}
          <div className="flex items-end gap-1.5 bg-gradient-to-t from-gunmetal-950 to-transparent px-3 pb-1 pt-2 sm:gap-2">
            <div className="relative h-28 w-20 flex-shrink-0 sm:h-40 sm:w-28">
              <div
                aria-hidden
                className="as-glow pointer-events-none absolute bottom-1 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full bg-amber-glow/25 blur-xl sm:h-20 sm:w-20"
              />
              <div key={emotion} className={`relative h-full w-full ${MOTION[emotion]}`}>
                <AvatarFigure emotion={emotion} />
              </div>
            </div>

            <div className="mb-2 min-w-0 flex-1 sm:mb-3" aria-live="polite">
              {isTyping ? (
                                <div className="as-pop relative origin-bottom-left rounded-2xl border border-dashed border-amber-glow/60 bg-gunmetal-950 px-4 py-3 text-xs font-medium text-titanium-100">
                  <span>Checking the catalogue</span>
                  <span className="ml-1.5 inline-flex gap-1 align-middle">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-2 w-2 animate-pulse rounded-full bg-amber-glow"
                        style={{ animationDelay: `${dot * 200}ms` }}
                      />
                    ))}
                  </span>
                  <span
                    aria-hidden
                    className="absolute -left-2.5 bottom-3 h-2 w-2 rounded-full border border-gunmetal-700 bg-gunmetal-950"
                  />
                  <span
                    aria-hidden
                    className="absolute -left-4 bottom-1 h-1 w-1 rounded-full border border-gunmetal-700 bg-gunmetal-950"
                  />
                </div>
              ) : (
                stageMessage && (
                  <div key={stageMessage.id} className="as-pop relative origin-bottom-left">
                    <div className="no-scrollbar max-h-[min(14rem,34dvh)] overflow-y-auto rounded-2xl border border-gunmetal-700/80 bg-gunmetal-950 px-3.5 py-2.5 text-xs leading-relaxed text-titanium-100 shadow-lg">
                      <p className="whitespace-pre-line font-medium">{stageMessage.text}</p>
                      <ReplyExtras
                        message={stageMessage}
                        addedIds={addedIds}
                        onView={handleView}
                        onAdd={handleAdd}
                        onAction={handleAction}
                      />
                    </div>
                    <span
                      aria-hidden
                      className="absolute -left-1.5 bottom-3.5 h-3 w-3 rotate-45 border-b border-l border-gunmetal-700/80 bg-gunmetal-950"
                    />
                  </div>
                )
              )}
            </div>
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="border-t border-gunmetal-800 bg-gunmetal-950 p-2.5">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about a laptop, your budget, or our policies"
                aria-label="Message to the assistant"
                className="min-w-0 flex-1 rounded-full border border-gunmetal-700/80 bg-gunmetal-900 px-4 py-2.5 text-base text-titanium-100 transition-colors placeholder:text-titanium-500 focus:border-amber-glow focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={isTyping || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-amber-glow text-gunmetal-950 shadow-beveled-gold transition-colors hover:bg-amber-hover active:scale-95 disabled:opacity-40 sm:h-10 sm:w-10"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-titanium-500">
              Automated assistant. For anything urgent, message the shop on WhatsApp.
            </p>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open the assistant"
          className="group relative flex cursor-pointer select-none flex-col items-center"
        >
          <div className="relative block h-24 w-20 transition-transform duration-200 group-hover:-translate-y-1.5 sm:h-32 sm:w-28">
            <div
              aria-hidden
              className="as-glow pointer-events-none absolute bottom-2 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full bg-amber-glow/40 blur-2xl sm:h-20 sm:w-20"
            />
            <div className="as-float relative block h-full w-full">
              <div className="as-wave relative block h-full w-full">
                <AvatarFigure emotion="waving" />
              </div>
            </div>
          </div>

          <div className="-mt-1 flex items-center gap-1.5 rounded-full border border-amber-glow/40 bg-gunmetal-900/90 px-3.5 py-1 text-xs font-bold text-titanium-100 shadow-beveled-gold backdrop-blur-md transition-colors group-hover:border-amber-glow">
            <Sparkles className="h-3 w-3 text-amber-glow" />
            <span>Ask the assistant</span>
          </div>
        </button>
      )}
    </div>
  );
}