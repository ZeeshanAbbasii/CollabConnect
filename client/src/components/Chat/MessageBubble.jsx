import './MessageBubble.css';

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function statusText(status) {
  if (status === 'sent') return '✓';
  if (status === 'delivered') return '✓✓';
  if (status === 'read') return '✓✓';
  return '';
}

export default function MessageBubble({ mine, message, searchTerm }) {
  const highlightText = (text, term) => {
    if (!term || !text) return text;
    
    const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? <mark key={index} className="searchHighlight">{part}</mark> : part
    );
  };
  return (
    <div className={mine ? 'bubbleRow mine' : 'bubbleRow'}>
      {!mine && (
        <div className="messageAvatar">
          {message.senderId?.avatar ? (
            <img 
              src={message.senderId.avatar.startsWith('http') ? message.senderId.avatar : `http://localhost:5001${message.senderId.avatar}`}
              alt="Avatar" 
              className="messageAvatarImage"
            />
          ) : (
            <div className="messageAvatarFallback">
              {(message.senderId?.username || 'U')[0]?.toUpperCase()}
            </div>
          )}
        </div>
      )}
      <div className={mine ? 'bubble mine' : 'bubble'}>
        <div className="bubbleText">
          {searchTerm ? highlightText(message.message, searchTerm) : message.message}
        </div>
        <div className="bubbleMeta">
          <span className="bubbleTime">{formatTime(message.timestamp)}</span>
          {mine ? (
            <span className={message.status === 'read' ? 'bubbleStatus read' : 'bubbleStatus'}>
              {statusText(message.status)}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
