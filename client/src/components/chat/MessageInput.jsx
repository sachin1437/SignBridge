import { useState } from 'react';
import { Send } from 'lucide-react';

export function MessageInput({ onSend, onTyping, disabled }) {
  const [value, setValue] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    onSend(text);
    setValue('');
  };
  return (
    <form onSubmit={submit} className="flex items-end gap-2 border-t border-line bg-paper p-3">
      <label htmlFor="message-input" className="sr-only">Write a message</label>
      <textarea
        id="message-input" rows={1} value={value} maxLength={2000} disabled={disabled} placeholder="Write a message"
        onChange={(e) => { setValue(e.target.value); onTyping?.(); }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
        className="input max-h-32 min-h-[44px] flex-1 resize-none py-2.5"
      />
      <button type="submit" className="btn-primary" disabled={disabled || !value.trim()} aria-label="Send message"><Send size={18} aria-hidden="true" /></button>
    </form>
  );
}
