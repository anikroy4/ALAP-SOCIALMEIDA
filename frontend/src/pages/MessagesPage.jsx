import { ArrowLeft, CheckCheck, ImagePlus, Plus, Send, Smile, Trash2, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Avatar from '../components/common/Avatar';
import ModalDialog from '../components/common/ModalDialog';
import TimeAgo from '../components/common/TimeAgo';
import { getSocket } from '../services/socket';
import {
  fetchConversations,
  fetchMessages,
  reactToMessage,
  sendChatMessage,
  setActiveConversation,
  startConversation,
  unsendMessage,
} from '../store/slices/chatSlice';
import {
  formatClock,
  formatDayLabel,
  QUICK_EMOJIS,
  resolveMediaUrl,
} from '../utils/format';

const MSG_REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🔥'];

export default function MessagesPage() {
  const dispatch = useDispatch();
  const me = useSelector((state) => state.auth.user);
  const {
    conversations,
    activeConversationId,
    messagesByConvo,
    hasMoreByConvo,
    nextCursorByConvo,
    onlineUsers,
    typingByConvo,
    loadingMessages,
  } = useSelector((state) => state.chat);
  const friends = useSelector((state) => state.friends.friends);

  const [text, setText] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeConversationId));
  const [pickerForMsg, setPickerForMsg] = useState(null);

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  useEffect(() => {
    if (!activeConversationId && conversations.length > 0 && window.innerWidth >= 768) {
      dispatch(setActiveConversation(conversations[0]._id));
    }
  }, [activeConversationId, conversations, dispatch]);

  useEffect(() => {
    if (activeConversationId) {
      dispatch(fetchMessages(activeConversationId));
    }
  }, [activeConversationId, dispatch]);

  const activeConvo = conversations.find((c) => c._id === activeConversationId);
  const messages = messagesByConvo[activeConversationId] || [];

  const getOtherParticipant = (convo) =>
    convo?.participants?.find((p) => p._id !== me?._id) || convo?.participants?.[0];

  const activePeer = getOtherParticipant(activeConvo);
  const peerOnline = activePeer ? onlineUsers.includes(activePeer._id) : false;
  const peerTyping = (typingByConvo[activeConversationId] || []).some((id) => id !== me?._id);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConversationId]);

  const emitTyping = (isTyping) => {
    const socket = getSocket();
    if (!socket || !activePeer || !activeConversationId) return;
    socket.emit('chat:typing', {
      recipientId: activePeer._id,
      conversationId: activeConversationId,
      isTyping,
    });
  };

  const handleTextChange = (val) => {
    setText(val);
    emitTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => emitTyping(false), 1600);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeConversationId || (!text.trim() && !mediaFile)) return;
    emitTyping(false);
    const outgoingText = text.trim();
    const outgoingFile = mediaFile;
    setText('');
    setMediaFile(null);
    setMediaPreview('');
    setEmojiOpen(false);
    await dispatch(
      sendChatMessage({
        conversationId: activeConversationId,
        text: outgoingText,
        mediaFile: outgoingFile,
      })
    );
  };

  const filteredConvos = conversations.filter((c) => {
    if (!searchTerm.trim()) return true;
    return getOtherParticipant(c)?.name?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const selectConversation = (id) => {
    dispatch(setActiveConversation(id));
    setMobileShowThread(true);
    setPickerForMsg(null);
  };

  return (
    <div className="grid h-[calc(100dvh-9.5rem)] w-full overflow-hidden rounded-3xl border border-line bg-card shadow-xs md:h-[calc(100dvh-7.5rem)] md:grid-cols-[310px_1fr]">
      {/* Left Conversation List */}
      <aside
        className={`flex min-h-0 flex-col border-r border-line ${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <h1 className="font-display text-lg font-extrabold text-ink">Messages</h1>
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            aria-label="Start new conversation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle text-ink transition hover:bg-hover"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter conversations..."
            className="w-full rounded-full border border-line bg-subtle px-3.5 py-1.5 text-xs text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {filteredConvos.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs text-muted">
              No conversations yet. Start one with a friend!
            </p>
          ) : (
            filteredConvos.map((convo) => {
              const peer = getOtherParticipant(convo);
              const isSelected = convo._id === activeConversationId;
              const isOnline = peer ? onlineUsers.includes(peer._id) : false;
              const preview = convo.lastMessage?.unsent
                ? 'Message unsent'
                : convo.lastMessage?.text ||
                  (convo.lastMessage?.mediaUrl ? 'Sent an image' : 'Say hello!');
              return (
                <button
                  key={convo._id}
                  type="button"
                  onClick={() => selectConversation(convo._id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                    isSelected ? 'bg-accent-soft' : 'hover:bg-subtle'
                  }`}
                >
                  <Avatar user={peer} size="md" online={isOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">{peer?.name}</p>
                      <TimeAgo date={convo.lastMessageAt} className="shrink-0 text-[10px] text-muted" />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-muted">{preview}</p>
                      {convo.unreadCount > 0 && (
                        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">
                          {convo.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Chat Stream */}
      <section
        className={`min-h-0 flex-col ${mobileShowThread ? 'flex' : 'hidden md:flex'}`}
      >
        {activeConvo && activePeer ? (
          <>
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                aria-label="Back to conversations"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-subtle md:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <Link to={`/profile/${activePeer.username}`} className="flex items-center gap-3">
                <Avatar user={activePeer} size="sm" online={peerOnline} />
                <div>
                  <p className="text-sm font-semibold text-ink hover:underline">
                    {activePeer.name}
                  </p>
                  <p className="text-[11px] text-muted">
                    {peerTyping ? (
                      'Typing…'
                    ) : peerOnline ? (
                      'Active now'
                    ) : (
                      <>
                        Active <TimeAgo date={activePeer.lastActiveAt} />
                      </>
                    )}
                  </p>
                </div>
              </Link>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto bg-canvas/50 p-4">
              {hasMoreByConvo[activeConversationId] && (
                <div className="pb-2 text-center">
                  <button
                    type="button"
                    disabled={loadingMessages}
                    onClick={() =>
                      dispatch(
                        fetchMessages({
                          conversationId: activeConversationId,
                          before: nextCursorByConvo[activeConversationId],
                        })
                      )
                    }
                    className="rounded-full border border-line bg-card px-3.5 py-1 text-xs font-medium text-secondary hover:bg-subtle disabled:opacity-50"
                  >
                    {loadingMessages ? 'Loading…' : 'Load older messages'}
                  </button>
                </div>
              )}
              {messages.map((msg, idx) => {
                const mine = (msg.sender?._id || msg.sender) === me?._id;
                const seen = mine && msg.readBy?.some((id) => id !== me?._id);
                const day = formatDayLabel(msg.createdAt);
                const prevDay = idx > 0 ? formatDayLabel(messages[idx - 1].createdAt) : null;

                return (
                  <Fragment key={msg._id}>
                    {day !== prevDay && (
                      <div className="py-2 text-center">
                        <span className="rounded-full border border-line bg-card px-3 py-0.5 text-[10px] font-medium text-muted">
                          {day}
                        </span>
                      </div>
                    )}

                    <div className={`group flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div className={`flex max-w-[82%] items-center gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
                        {msg.unsent ? (
                          <div className="rounded-2xl border border-dashed border-line px-3.5 py-2 text-xs italic text-muted">
                            {mine ? 'You unsent a message' : 'Message unsent'}
                          </div>
                        ) : (
                          <div
                            className={`relative rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              mine
                                ? 'rounded-br-sm bg-accent text-accent-ink'
                                : 'rounded-bl-sm border border-line bg-card text-ink'
                            }`}
                          >
                            {msg.mediaUrl && (
                              <img
                                src={resolveMediaUrl(msg.mediaUrl)}
                                alt="Attachment"
                                className="mb-1.5 max-h-60 rounded-xl object-cover"
                              />
                            )}
                            {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}

                            {msg.reactions?.length > 0 && (
                              <span
                                className={`absolute -bottom-2.5 inline-flex items-center gap-0.5 rounded-full border border-line bg-card px-1.5 py-0.5 text-[11px] shadow-xs ${
                                  mine ? 'left-2' : 'right-2'
                                }`}
                              >
                                {Array.from(new Set(msg.reactions.map((r) => r.emoji))).map((em) => (
                                  <span key={em}>{em}</span>
                                ))}
                                {msg.reactions.length > 1 && (
                                  <span className="text-[10px] text-muted">
                                    {msg.reactions.length}
                                  </span>
                                )}
                              </span>
                            )}
                          </div>
                        )}

                        {!msg.unsent && (
                          <div className="flex items-center gap-0.5 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
                            <button
                              type="button"
                              aria-label="React to message"
                              onClick={() =>
                                setPickerForMsg((prev) => (prev === msg._id ? null : msg._id))
                              }
                              className="rounded-full p-1 text-muted hover:bg-subtle hover:text-ink"
                            >
                              <Smile className="h-3.5 w-3.5" />
                            </button>
                            {mine && (
                              <button
                                type="button"
                                aria-label="Unsend message"
                                onClick={() => dispatch(unsendMessage(msg._id))}
                                className="rounded-full p-1 text-muted hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {pickerForMsg === msg._id && (
                        <div className="animate-fade-up mt-1.5 flex gap-1 rounded-full border border-line bg-card px-2 py-1 shadow-md">
                          {MSG_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                dispatch(reactToMessage({ messageId: msg._id, emoji }));
                                setPickerForMsg(null);
                              }}
                              className="rounded-full px-1 text-sm transition hover:scale-125"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 px-1 text-[10px] text-muted ${
                          msg.reactions?.length ? 'mt-3' : 'mt-1'
                        }`}
                      >
                        {formatClock(msg.createdAt)}
                        {seen && <CheckCheck className="h-3 w-3 text-accent" />}
                      </span>
                    </div>
                  </Fragment>
                );
              })}

              {peerTyping && (
                <div className="inline-flex items-center gap-1 rounded-2xl border border-line bg-card px-3.5 py-2 text-xs text-muted">
                  {activePeer.name.split(' ')[0]} is typing…
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="border-t border-line bg-card p-3">
              {mediaPreview && (
                <div className="relative mb-2 inline-block">
                  <img
                    src={mediaPreview}
                    alt="Preview"
                    className="h-20 rounded-xl border border-line object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFile(null);
                      setMediaPreview('');
                    }}
                    className="absolute -top-1.5 -right-1.5 rounded-full bg-ink p-0.5 text-card"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              {emojiOpen && (
                <div className="mb-2 flex flex-wrap gap-1">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setText((prev) => `${prev}${em}`)}
                      className="rounded-lg bg-subtle px-2 py-1 text-base hover:bg-hover"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <label
                  title="Attach image"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-secondary transition hover:bg-subtle hover:text-ink"
                >
                  <ImagePlus className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setMediaFile(f);
                      setMediaPreview(URL.createObjectURL(f));
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setEmojiOpen((v) => !v)}
                  aria-label="Insert emoji"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-subtle hover:text-ink"
                >
                  <Smile className="h-4 w-4" />
                </button>

                <input
                  type="text"
                  value={text}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder={`Message ${activePeer.name.split(' ')[0]}…`}
                  className="flex-1 rounded-full border border-line bg-subtle px-4 py-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:bg-card focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!text.trim() && !mediaFile}
                  aria-label="Send message"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-ink transition hover:bg-accent-hover disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
            <p className="font-display text-base font-bold text-ink">Select a conversation</p>
            <p className="text-xs text-muted">
              Choose an existing thread or start a new chat with a friend.
            </p>
          </div>
        )}
      </section>

      <ModalDialog
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="New conversation"
      >
        <div className="space-y-1 p-4">
          {friends.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Add friends first to start messaging.
            </p>
          ) : (
            friends.map((f) => (
              <button
                key={f._id}
                type="button"
                onClick={async () => {
                  const res = await dispatch(startConversation(f._id));
                  if (startConversation.fulfilled.match(res)) setMobileShowThread(true);
                  setNewChatOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-subtle"
              >
                <Avatar user={f} size="sm" online={onlineUsers.includes(f._id)} />
                <div>
                  <p className="text-sm font-semibold text-ink">{f.name}</p>
                  <p className="text-xs text-muted">@{f.username}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
