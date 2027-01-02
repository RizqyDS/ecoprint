import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/useAuth";
import {
  FiMessageCircle,
  FiSend,
  FiArrowLeft,
  FiRefreshCw,
  FiPackage,
  FiInbox,
  FiLock,
} from "react-icons/fi";
import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import { useSearchParams } from "react-router-dom";

const API_BASE = "http://localhost:5001/api";

const getToken = () => localStorage.getItem("arkaz-token");

const formatTime = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function CustomerChat() {
  const { user, socket } = useAuth();

  const [searchParams] = useSearchParams();
  const requestedConversationId = searchParams.get("conversationId");
  const processedConversationId = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
    }),
    [],
  );

  // ==========================================
  // FETCH CONVERSATIONS
  // ==========================================

  const fetchConversations = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Your login session has expired. Please log in again.");
      setLoadingConversations(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load conversations.");
      }

      const items = result.conversations || [];

      setConversations(items);

      setSelectedConversation((previous) => {
        if (!previous) return previous;

        return (
          items.find((item) => String(item.id) === String(previous.id)) ||
          previous
        );
      });

      setError("");
    } catch (err) {
      console.error("Customer conversations error:", err);
      setError(err.message || "Unable to load conversations.");
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchConversations();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchConversations]);

  // Refresh list as a fallback for missed socket events
  useEffect(() => {
    const interval = setInterval(fetchConversations, 10000);

    return () => clearInterval(interval);
  }, [fetchConversations]);

  // Listen for a newly created conversation
  useEffect(() => {
    if (!socket) return;

    const handleNewConversation = () => {
      fetchConversations();
    };

    const handleConversationUpdate = () => {
      fetchConversations();
    };

    socket.on("conversation:new", handleNewConversation);
    socket.on("conversation:updated", handleConversationUpdate);

    return () => {
      socket.off("conversation:new", handleNewConversation);
      socket.off("conversation:updated", handleConversationUpdate);
    };
  }, [socket, fetchConversations]);

  // ==========================================
  // FETCH MESSAGES
  // ==========================================

  const fetchMessages = useCallback(async (conversationId) => {
    const token = getToken();

    if (!token) return;

    try {
      setLoadingMessages(true);

      const response = await fetch(
        `${API_BASE}/chat/conversations/${conversationId}/messages`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load messages.");
      }

      setMessages(result.messages || []);
    } catch (err) {
      console.error("Customer messages error:", err);
      setMessages([]);
      setError(err.message || "Unable to load messages.");
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // ==========================================
  // MARK CONVERSATION AS READ
  // ==========================================

  const markAsRead = useCallback(async (conversationId) => {
    const token = getToken();

    if (!token) return;

    try {
      await fetch(`${API_BASE}/chat/conversations/${conversationId}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setConversations((previous) =>
        previous.map((item) =>
          String(item.id) === String(conversationId)
            ? { ...item, unread_count: 0 }
            : item,
        ),
      );
    } catch (err) {
      console.error("Mark chat as read error:", err);
    }
  }, []);

  // ==========================================
  // SELECT CONVERSATION
  // ==========================================

  const handleSelectConversation = useCallback(
    async (conversation) => {
      setSelectedConversation(conversation);
      setMobileShowChat(true);
      setError("");
      setMessages([]);

      await fetchMessages(conversation.id);
      await markAsRead(conversation.id);
    },
    [fetchMessages, markAsRead],
  );

  // ==========================================
  // OPEN CONVERSATION FROM NOTIFICATION
  // ==========================================

  useEffect(() => {
    if (
      !requestedConversationId ||
      loadingConversations ||
      processedConversationId.current === requestedConversationId
    ) {
      return;
    }

    const conversation = conversations.find(
      (item) => String(item.id) === String(requestedConversationId),
    );

    processedConversationId.current = requestedConversationId;

    if (!conversation) {
      const timer = setTimeout(() => {
        setError("Conversation not found or you don't have access to it.");
      }, 0);

      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      handleSelectConversation(conversation);
    }, 0);

    return () => clearTimeout(timer);
  }, [
    requestedConversationId,
    loadingConversations,
    conversations,
    handleSelectConversation,
  ]);

  // ==========================================
  // SOCKET ROOM
  // ==========================================

  useEffect(() => {
    if (!socket || !selectedConversation?.id) return;

    const conversationId = String(selectedConversation.id);

    const handleNewMessage = (newMessage) => {
      if (String(newMessage.conversation_id) !== conversationId) {
        return;
      }

      setMessages((previous) => {
        const exists = previous.some(
          (item) => String(item.id) === String(newMessage.id),
        );

        if (exists) return previous;

        return [...previous, newMessage];
      });

      if (String(newMessage.sender_id) !== String(user?.id)) {
        markAsRead(conversationId);
      }

      fetchConversations();
    };

    const handleConversationClosed = (payload) => {
      if (String(payload.conversation_id) === conversationId) {
        setSelectedConversation((previous) =>
          previous ? { ...previous, status: "closed" } : previous,
        );

        fetchConversations();
      }
    };

    socket.emit("conversation:join", conversationId);
    socket.on("message:new", handleNewMessage);
    socket.on("conversation:closed", handleConversationClosed);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("conversation:closed", handleConversationClosed);
      socket.emit("conversation:leave", conversationId);
    };
  }, [
    socket,
    selectedConversation?.id,
    user?.id,
    markAsRead,
    fetchConversations,
  ]);

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const message = messageInput.trim();

    if (
      !message ||
      !selectedConversation ||
      sending ||
      selectedConversation.status === "closed"
    ) {
      return;
    }

    const token = getToken();

    if (!token) return;

    try {
      setSending(true);

      const response = await fetch(
        `${API_BASE}/chat/conversations/${selectedConversation.id}/messages`,
        {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ message }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to send message.");
      }

      setMessageInput("");

      await fetchMessages(selectedConversation.id);
      await fetchConversations();
    } catch (err) {
      console.error("Send customer message error:", err);
      setError(err.message || "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  // ==========================================
  // MESSAGE LIST
  // ==========================================

  const totalUnread = conversations.reduce(
    (total, item) => total + Number(item.unread_count || 0),
    0,
  );

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="min-h-screen bg-[#fffefa] py-8 lg:py-12">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#858779] mb-3">
              Arkaz Studio
            </p>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="font-primary text-3xl md:text-4xl text-[#284333]">
                  My Conversations
                </h1>

                <p className="text-sm text-[#858779] mt-2">
                  Connect with our team and ask us anything.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchConversations}
                disabled={loadingConversations}
                className="flex items-center gap-2 border border-[#deded3] px-4 py-3 text-sm text-[#284333] hover:bg-[#f4f4ef] disabled:opacity-50"
              >
                <FiRefreshCw
                  className={loadingConversations ? "animate-spin" : ""}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[350px_minmax(0,1fr)] border border-[#deded3] bg-white min-h-[650px]">
            {/* CONVERSATION LIST */}
            <aside
              className={`${
                mobileShowChat ? "hidden lg:block" : "block"
              } border-r border-[#deded3]`}
            >
              <div className="p-5 border-b border-[#deded3]">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-[#284333]">Messages</h2>

                  {totalUnread > 0 && (
                    <span className="min-w-6 h-6 px-2 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
                      {totalUnread > 99 ? "99+" : totalUnread}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#858779] mt-1">
                  {conversations.length} conversation
                  {conversations.length !== 1 ? "s" : ""}
                </p>
              </div>

              {loadingConversations ? (
                <div className="py-16 text-center text-sm text-[#858779]">
                  <FiRefreshCw
                    className="animate-spin mx-auto mb-3"
                    size={22}
                  />
                  Loading conversations...
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <FiInbox size={30} className="mx-auto text-[#a5a79c] mb-4" />

                  <h3 className="text-sm font-semibold text-[#284333]">
                    No conversations yet
                  </h3>

                  <p className="text-xs text-[#858779] mt-2 leading-relaxed">
                    Start a conversation from a product page using the Chat with
                    Us button.
                  </p>
                </div>
              ) : (
                <div>
                  {conversations.map((conversation) => {
                    const active =
                      String(selectedConversation?.id) ===
                      String(conversation.id);

                    const unread = Number(conversation.unread_count || 0);

                    return (
                      <button
                        key={conversation.id}
                        type="button"
                        onClick={() => handleSelectConversation(conversation)}
                        className={`w-full flex items-start gap-3 p-4 text-left border-b border-[#f0f0e9] transition ${
                          active ? "bg-[#edf1eb]" : "hover:bg-[#f8f9f6]"
                        }`}
                      >
                        <div className="w-11 h-11 rounded-full bg-[#e8ede7] text-[#365b47] flex items-center justify-center shrink-0">
                          <FiMessageCircle size={19} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#284333] truncate">
                              Arkaz Support
                            </p>

                            <span className="text-[10px] text-[#999b91] whitespace-nowrap">
                              {formatTime(conversation.last_message_at)}
                            </span>
                          </div>

                          {conversation.product_name && (
                            <p className="flex items-center gap-1 text-[11px] text-[#858779] mt-1 truncate">
                              <FiPackage size={11} />
                              {conversation.product_name}
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-[#777b70] truncate">
                              {conversation.last_message || "No messages yet"}
                            </p>

                            {unread > 0 && (
                              <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center shrink-0">
                                {unread > 99 ? "99+" : unread}
                              </span>
                            )}
                          </div>

                          {conversation.status === "closed" && (
                            <span className="text-[10px] text-[#999b91] mt-2 inline-block">
                              Closed conversation
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* CHAT WINDOW */}
            <section
              className={`${
                mobileShowChat ? "flex" : "hidden lg:flex"
              } flex-col min-w-0 min-h-[650px]`}
            >
              {!selectedConversation ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
                  <div className="w-16 h-16 rounded-full bg-[#f0f2ed] flex items-center justify-center mb-5">
                    <FiMessageCircle size={28} className="text-[#426653]" />
                  </div>

                  <h2 className="text-lg font-semibold text-[#284333]">
                    Your conversations
                  </h2>

                  <p className="text-sm text-[#858779] mt-2 max-w-sm">
                    Select a conversation to view your messages with Arkaz
                    Studio.
                  </p>
                </div>
              ) : (
                <>
                  {/* CHAT HEADER */}
                  <div className="flex items-center gap-3 p-4 lg:p-5 border-b border-[#deded3]">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="lg:hidden text-[#426653]"
                      aria-label="Back to conversations"
                    >
                      <FiArrowLeft size={21} />
                    </button>

                    <div className="w-10 h-10 rounded-full bg-[#365b47] text-white flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold">AS</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm font-semibold text-[#284333]">
                        Arkaz Studio Support
                      </h2>

                      <p className="text-xs text-[#858779] mt-1">
                        {selectedConversation.product_name
                          ? `Regarding: ${selectedConversation.product_name}`
                          : "Customer Support"}
                      </p>
                    </div>

                    {selectedConversation.status === "closed" && (
                      <span className="flex items-center gap-1 text-xs text-[#858779]">
                        <FiLock size={13} />
                        Closed
                      </span>
                    )}
                  </div>

                  {/* MESSAGES */}
                  <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 bg-[#fafbf8]">
                    {loadingMessages ? (
                      <div className="py-16 text-center text-sm text-[#858779]">
                        <FiRefreshCw
                          className="animate-spin mx-auto mb-3"
                          size={22}
                        />
                        Loading messages...
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="py-16 text-center text-sm text-[#858779]">
                        No messages in this conversation yet.
                      </div>
                    ) : (
                      messages.map((item) => {
                        const isMine =
                          String(item.sender_id) === String(user?.id);

                        return (
                          <div
                            key={item.id}
                            className={`flex ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-sm ${
                                isMine
                                  ? "bg-[#284333] text-white"
                                  : "bg-white border border-[#e5e7df] text-[#33382f]"
                              }`}
                            >
                              {!isMine && (
                                <p className="text-[10px] font-semibold mb-1 text-[#426653]">
                                  {item.sender_name || "Arkaz Support"}
                                </p>
                              )}

                              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                {item.message}
                              </p>

                              <p
                                className={`text-[10px] mt-2 text-right ${
                                  isMine ? "text-white/60" : "text-[#999b91]"
                                }`}
                              >
                                {formatTime(item.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* COMPOSER */}
                  {selectedConversation.status === "closed" ? (
                    <div className="p-5 border-t border-[#deded3] text-center text-sm text-[#858779]">
                      <FiLock className="inline mr-2" />
                      This conversation has been closed.
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSendMessage}
                      className="p-4 border-t border-[#deded3] flex items-center gap-3"
                    >
                      <input
                        type="text"
                        value={messageInput}
                        onChange={(event) =>
                          setMessageInput(event.target.value)
                        }
                        placeholder="Write your message..."
                        maxLength={5000}
                        className="flex-1 min-w-0 border border-[#deded3] bg-[#fffefa] px-4 py-3 text-sm text-[#284333] outline-none focus:border-[#426653]"
                      />

                      <button
                        type="submit"
                        disabled={!messageInput.trim() || sending}
                        className="w-11 h-11 flex items-center justify-center bg-[#284333] text-white hover:bg-[#426653] transition disabled:opacity-40"
                        aria-label="Send message"
                      >
                        {sending ? (
                          <FiRefreshCw className="animate-spin" size={17} />
                        ) : (
                          <FiSend size={17} />
                        )}
                      </button>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
