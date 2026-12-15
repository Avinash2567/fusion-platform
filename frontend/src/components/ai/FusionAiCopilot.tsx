import { useRef, useState, type FormEvent } from 'react'
import { Bot, Send, Sparkles, X } from 'lucide-react'
import { chatWithAi } from '@/api/ai'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { Toast } from '@/components/ui/Toast'

interface ChatEntry {
  id: number
  role: 'user' | 'assistant'
  text: string
  fallback?: boolean
}

const QUICK_PROMPTS = [
  'How does FUSION escrow work?',
  'Help me choose a service',
  'How do I resolve a booking issue?',
]

export function FusionAiCopilot() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(0)

  const send = async (rawMessage: string) => {
    const text = rawMessage.trim()
    if (!text || loading) return
    setError(null)
    setMessage('')
    setEntries((current) => [...current, { id: nextId.current++, role: 'user', text }])
    setLoading(true)
    try {
      const response = await chatWithAi(text, 'FUSION home-service marketplace customer support')
      const reply = typeof response?.reply === 'string' && response.reply.trim()
        ? response.reply
        : 'I could not prepare a response just now. Please try again.'
      setEntries((current) => [
        ...current,
        { id: nextId.current++, role: 'assistant', text: reply, fallback: response?.fallback === true },
      ])
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'FUSION AI is temporarily unavailable. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(message)
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <section
          aria-label="FUSION AI Copilot"
          className="mb-3 flex h-[min(70vh,34rem)] w-[min(92vw,24rem)] flex-col overflow-hidden rounded-2xl border border-customer-card-border bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-customer-primary px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="size-5" aria-hidden="true" />
              <div>
                <h2 className="font-semibold">FUSION AI</h2>
                <p className="text-xs text-white/75">Marketplace copilot</p>
              </div>
            </div>
            <button type="button" aria-label="Close FUSION AI" onClick={() => setOpen(false)} className="rounded-md p-1 hover:bg-white/15">
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {entries.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">Ask about services, bookings, payments, or support.</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void send(prompt)}
                      disabled={loading}
                      className="rounded-full border border-customer-card-border px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-customer-canvas disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {entries.map((entry) => (
              <div key={entry.id} className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${entry.role === 'user' ? 'ml-auto bg-customer-primary text-white' : 'bg-customer-canvas text-slate-800'}`}>
                <p className="whitespace-pre-wrap">{entry.text}</p>
                {entry.fallback && <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">Fallback response</span>}
              </div>
            ))}
            {loading && (
              <div className="flex w-fit items-center gap-1 rounded-xl bg-customer-canvas px-3 py-3" aria-label="FUSION AI is responding">
                <span className="size-2 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.2s]" />
                <span className="size-2 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.1s]" />
                <span className="size-2 animate-bounce rounded-full bg-slate-500" />
              </div>
            )}
            {error && <Toast message={error} variant="error" />}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t border-customer-card-border p-3">
            <label htmlFor="fusion-ai-message" className="sr-only">Ask FUSION AI</label>
            <input
              id="fusion-ai-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask a question…"
              maxLength={1000}
              disabled={loading}
              className="min-w-0 flex-1 rounded-lg border border-customer-card-border px-3 py-2 text-sm"
            />
            <Button type="submit" size="sm" aria-label="Send message" disabled={loading || !message.trim()}>
              <Send className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </section>
      )}
      <Button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={open ? 'Close FUSION AI Copilot' : 'Open FUSION AI Copilot'}
        className="ml-auto flex size-14 rounded-full bg-customer-primary p-0 text-white shadow-lg hover:bg-customer-primary-hover"
      >
        {open ? <X className="size-5" /> : <Sparkles className="size-5" />}
      </Button>
    </div>
  )
}
