import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiMessageCircle,
  FiSearch,
  FiSend,
  FiPackage,
  FiRefreshCw,
  FiInbox,
  FiArrowLeft,
  FiLock,
  FiCheck,
  FiAlertCircle,
} from "react-icons/fi";

import { useSearchParams } from "react-router-dom";

import AdminLayout from "../../components/admin/AdminLayout";
import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMessageDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getInitials = (name) => {
  if (!name) return "C";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

const getErrorMessage = (data, fallback) => {
  return data?.message || fallback;
};

export default function AdminChat() {
  const { socket, user } = useAuth();
  const [searchParams] = useSearchParams();

  const requestedConversationId = searchParams.get("conversationId");

  const processedConversationId = useRef(null);

  const token = localStorage.getItem("arkaz-token");

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const [messageInput, setMessageInput] = useState("");

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [closingConversation, setClosingConversation] = useState(false);

  const [error, setError] = useState("");
  const [messageError, setMessageError] = useState("");

  const [mobileShowChat, setMobileShowChat] = useState(false);

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    }),
    [token],
  );

  // ==========================================
  // FETCH CONVERSATIONS
  // ==========================================

  const fetchConversations = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/chat/conversations`, {
        method: "GET",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(getErrorMessage(data, "Failed to load conversations."));
      }

      const conversationList = data.conversations || [];

      setConversations(conversationList);

      setSelectedConversation((current) => {
        if (!current) return current;

        const updatedConversation = conversationList.find(
          (item) => String(item.id) === String(current.id),
        );

        return updatedConversation || current;
      });

      setError("");
    } catch (err) {
      console.error("Fetch conversations error:", err);
      setError(err.message || "Failed to load conversations.");
    } finally {
      setLoadingConversations(false);
    }
  }, [authHeaders]);

  // ==========================================
  // FETCH MESSAGES
  // ==========================================

  const fetchMessages = useCallback(
    async (conversationId) => {
      if (!conversationId) return;

      try {
        setLoadingMessages(true);
        setMessageError("");

        const response = await fetch(
          `${API_URL}/chat/conversations/${conversationId}/messages`,
          {
            method: "GET",
            headers: authHeaders,
          },
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(getErrorMessage(data, "Failed to load messages."));
        }

        setMessages(data.messages || []);
      } catch (err) {
        console.error("Fetch messages error:", err);
        setMessageError(err.message || "Failed to load messages.");
      } finally {
        setLoadingMessages(false);
      }
    },
    [authHeaders],
  );

  // ==========================================
  // INITIAL FETCH
  // ==========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchConversations();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchConversations]);

  // ==========================================
  // SELECT CONVERSATION
  // ==========================================

  const handleSelectConversation = useCallback(
    async (conversation) => {
      setSelectedConversation(conversation);
      setMessages([]);
      setMessageError("");
      setMobileShowChat(true);

      const conversationId = String(conversation.id);

      if (socket) {
        socket.emit("conversation:join", {
          conversation_id: conversationId,
        });
      }

      await fetchMessages(conversationId);

      try {
        const response = await fetch(
          `${API_URL}/chat/conversations/${conversationId}/read`,
          {
            method: "PATCH",
            headers: authHeaders,
          },
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            getErrorMessage(data, "Failed to mark conversation as read."),
          );
        }

        setConversations((current) =>
          current.map((item) =>
            String(item.id) === conversationId
              ? { ...item, unread_count: 0 }
              : item,
          ),
        );
      } catch (err) {
        console.error("Mark conversation as read error:", err);
      }
    },
    [socket, fetchMessages, authHeaders],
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

    if (!conversation) {
      const timer = setTimeout(() => {
        processedConversationId.current = requestedConversationId;

        setError("Conversation not found or you don't have access to it.");
      }, 0);

      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      processedConversationId.current = requestedConversationId;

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
  // SOCKET.IO EVENTS
  // ==========================================

  useEffect(() => {
    if (!socket) return;

    const handleConversationNew = () => {
      fetchConversations();
    };

    const handleConversationUpdated = (payload) => {
      fetchConversations();

      const conversationId = payload?.conversation_id;

      if (
        conversationId &&
        selectedConversation &&
        String(conversationId) === String(selectedConversation.id) &&
        payload?.message
      ) {
        const incomingMessage = payload.message;

        setMessages((current) => {
          const exists = current.some(
            (item) => String(item.id) === String(incomingMessage.id),
          );

          if (exists) return current;

          return [...current, incomingMessage];
        });
      }
    };

    const handleNewMessage = (incomingMessage) => {
      if (
        !selectedConversation ||
        String(incomingMessage.conversation_id) !==
          String(selectedConversation.id)
      ) {
        fetchConversations();
        return;
      }

      setMessages((current) => {
        const exists = current.some(
          (item) => String(item.id) === String(incomingMessage.id),
        );

        if (exists) return current;

        return [...current, incomingMessage];
      });

      if (String(incomingMessage.sender_id) !== String(user?.id)) {
        fetch(`${API_URL}/chat/conversations/${selectedConversation.id}/read`, {
          method: "PATCH",
          headers: authHeaders,
        })
          .then(() => fetchConversations())
          .catch((err) => console.error("Auto mark read error:", err));
      }
    };

    const handleConversationRead = (payload) => {
      if (!payload?.conversation_id) return;

      fetchConversations();
    };

    const handleConversationClosed = (payload) => {
      if (!payload?.conversation_id) return;

      fetchConversations();

      if (
        selectedConversation &&
        String(payload.conversation_id) === String(selectedConversation.id)
      ) {
        setSelectedConversation((current) =>
          current ? { ...current, status: "closed" } : current,
        );
      }
    };

    socket.on("conversation:new", handleConversationNew);
    socket.on("conversation:updated", handleConversationUpdated);
    socket.on("message:new", handleNewMessage);
    socket.on("conversation:read", handleConversationRead);
    socket.on("conversation:closed", handleConversationClosed);

    return () => {
      socket.off("conversation:new", handleConversationNew);
      socket.off("conversation:updated", handleConversationUpdated);
      socket.off("message:new", handleNewMessage);
      socket.off("conversation:read", handleConversationRead);
      socket.off("conversation:closed", handleConversationClosed);

      if (selectedConversation) {
        socket.emit("conversation:leave", {
          conversation_id: String(selectedConversation.id),
        });
      }
    };
  }, [socket, user?.id, selectedConversation, authHeaders, fetchConversations]);

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const message = messageInput.trim();

    if (!message || !selectedConversation || sendingMessage) return;

    if (selectedConversation.status === "closed") return;

    try {
      setSendingMessage(true);
      setMessageError("");

      const conversationId = selectedConversation.id;

      const response = await fetch(
        `${API_URL}/chat/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ message }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(getErrorMessage(data, "Failed to send message."));
      }

      setMessageInput("");

      // Reload to get sender_name, sender_role and sender_avatar.
      await fetchMessages(conversationId);

      await fetchConversations();
    } catch (err) {
      console.error("Send message error:", err);
      setMessageError(err.message || "Failed to send message.");
    } finally {
      setSendingMessage(false);
    }
  };

  // ==========================================
  // CLOSE CONVERSATION
  // ==========================================

  const handleCloseConversation = async () => {
    if (!selectedConversation || closingConversation) return;

    const confirmed = window.confirm(
      "Are you sure you want to close this conversation?",
    );

    if (!confirmed) return;

    try {
      setClosingConversation(true);
      setMessageError("");

      const response = await fetch(
        `${API_URL}/chat/conversations/${selectedConversation.id}/close`,
        {
          method: "PATCH",
          headers: authHeaders,
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(getErrorMessage(data, "Failed to close conversation."));
      }

      setSelectedConversation((current) =>
        current ? { ...current, status: "closed" } : current,
      );

      await fetchConversations();
    } catch (err) {
      console.error("Close conversation error:", err);
      setMessageError(err.message || "Failed to close conversation.");
    } finally {
      setClosingConversation(false);
    }
  };

  // ==========================================
  // FILTER CONVERSATIONS
  // ==========================================

  const filteredConversations = useMemo(() => {
    return conversations.filter((conversation) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        (conversation.customer_name || "").toLowerCase().includes(keyword) ||
        (conversation.customer_email || "").toLowerCase().includes(keyword) ||
        (conversation.product_name || "").toLowerCase().includes(keyword) ||
        String(conversation.id).includes(keyword);

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "open" && conversation.status === "open") ||
        (activeTab === "closed" && conversation.status === "closed");

      return matchesSearch && matchesTab;
    });
  }, [conversations, search, activeTab]);

  const openCount = conversations.filter(
    (item) => item.status === "open",
  ).length;

  const closedCount = conversations.filter(
    (item) => item.status === "closed",
  ).length;

  const unreadTotal = conversations.reduce(
    (total, item) => total + Number(item.unread_count || 0),
    0,
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* PAGE HEADER */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-[#858779]">
              <FiMessageCircle size={16} />
              <span>Customer Support</span>
            </div>

            <h1 className="mt-2 text-2xl font-semibold text-[#284333]">
              Live Chat
            </h1>

            <p className="mt-1 text-sm text-[#858779]">
              Manage conversations and communicate with your customers.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchConversations}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#deded3] bg-[#fffefa] px-4 py-2.5 text-sm font-medium text-[#426653] transition hover:bg-[#f5f5ee]"
          >
            <FiRefreshCw size={15} />
            Refresh
          </button>
        </div>

        {/* SUMMARY */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#858779]">Total Conversations</p>

              <div className="rounded-xl bg-[#eef1e9] p-2.5 text-[#426653]">
                <FiMessageCircle size={18} />
              </div>
            </div>

            <h2 className="mt-3 text-2xl font-semibold text-[#284333]">
              {conversations.length}
            </h2>

            <p className="mt-1 text-xs text-[#858779]">
              All customer conversations
            </p>
          </div>

          <div className="rounded-2xl border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#858779]">Open Conversations</p>

              <div className="rounded-xl bg-[#eef1e9] p-2.5 text-[#426653]">
                <FiInbox size={18} />
              </div>
            </div>

            <h2 className="mt-3 text-2xl font-semibold text-[#284333]">
              {openCount}
            </h2>

            <p className="mt-1 text-xs text-[#858779]">
              Conversations waiting for support
            </p>
          </div>

          <div className="rounded-2xl border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#858779]">Unread Messages</p>

              <div className="rounded-xl bg-[#f5eee4] p-2.5 text-[#9a7140]">
                <FiAlertCircle size={18} />
              </div>
            </div>

            <h2 className="mt-3 text-2xl font-semibold text-[#284333]">
              {unreadTotal}
            </h2>

            <p className="mt-1 text-xs text-[#858779]">
              Messages requiring attention
            </p>
          </div>
        </div>

        {/* MAIN CHAT AREA */}

        <div className="grid min-h-[650px] grid-cols-1 overflow-hidden rounded-2xl border border-[#deded3] bg-[#fffefa] shadow-sm lg:grid-cols-[350px_minmax(0,1fr)]">
          {/* CONVERSATION SIDEBAR */}

          <div
            className={`${
              mobileShowChat ? "hidden lg:flex" : "flex"
            } min-w-0 flex-col border-r border-[#deded3]`}
          >
            {/* SIDEBAR HEADER */}

            <div className="border-b border-[#deded3] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#284333]">Conversations</h2>

                <span className="rounded-full bg-[#eef1e9] px-2.5 py-1 text-xs font-medium text-[#426653]">
                  {conversations.length}
                </span>
              </div>

              {/* SEARCH */}

              <div className="relative mt-4">
                <FiSearch
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858779]"
                  size={16}
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer or product..."
                  className="w-full rounded-xl border border-[#deded3] bg-[#fafaf6] py-2.5 pl-10 pr-3 text-sm text-[#284333] outline-none transition placeholder:text-[#aaa99e] focus:border-[#426653]"
                />
              </div>

              {/* FILTER TABS */}

              <div className="mt-4 flex gap-2">
                {[
                  { id: "all", label: "All" },
                  { id: "open", label: "Open" },
                  { id: "closed", label: "Closed" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                      activeTab === tab.id
                        ? "bg-[#284333] text-white"
                        : "bg-[#f4f4ed] text-[#858779] hover:bg-[#eaece3]"
                    }`}
                  >
                    {tab.label}
                    {tab.id === "closed" && (
                      <span className="ml-1">{closedCount}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* CONVERSATION LIST */}

            <div className="flex-1 overflow-y-auto">
              {loadingConversations ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#858779]">
                  <FiRefreshCw className="animate-spin" size={22} />
                  <p className="text-sm">Loading conversations...</p>
                </div>
              ) : error ? (
                <div className="px-5 py-12 text-center">
                  <FiAlertCircle size={24} className="mx-auto text-red-400" />

                  <p className="mt-3 text-sm text-red-500">{error}</p>

                  <button
                    type="button"
                    onClick={fetchConversations}
                    className="mt-4 text-sm font-medium text-[#426653] underline"
                  >
                    Try again
                  </button>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <FiInbox size={28} className="mx-auto text-[#b7b7a9]" />

                  <p className="mt-3 text-sm font-medium text-[#284333]">
                    No conversations found
                  </p>

                  <p className="mt-1 text-xs text-[#858779]">
                    Customer conversations will appear here.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const isSelected =
                    String(selectedConversation?.id) ===
                    String(conversation.id);

                  const unreadCount = Number(conversation.unread_count || 0);

                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => handleSelectConversation(conversation)}
                      className={`flex w-full gap-3 border-b border-[#efefe8] p-4 text-left transition ${
                        isSelected ? "bg-[#eef1e9]" : "hover:bg-[#fafaf6]"
                      }`}
                    >
                      {/* AVATAR */}

                      <div className="relative h-11 w-11 shrink-0">
                        {conversation.customer_avatar ? (
                          <img
                            src={conversation.customer_avatar}
                            alt={conversation.customer_name || "Customer"}
                            className="h-11 w-11 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8ebe2] text-sm font-semibold text-[#426653]">
                            {getInitials(conversation.customer_name)}
                          </div>
                        )}

                        {conversation.status === "open" && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#fffefa] bg-[#6b9b72]" />
                        )}
                      </div>

                      {/* CONVERSATION INFO */}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[#284333]">
                            {conversation.customer_name || "Customer"}
                          </p>

                          <span className="shrink-0 text-[10px] text-[#99998e]">
                            {formatTime(conversation.last_message_at)}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-xs text-[#858779]">
                          {conversation.last_message || "No messages yet"}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1 truncate text-[10px] text-[#99998e]">
                            {conversation.product_name && (
                              <>
                                <FiPackage size={11} />
                                <span className="truncate">
                                  {conversation.product_name}
                                </span>
                              </>
                            )}

                            {!conversation.product_name && (
                              <span>Conversation #{conversation.id}</span>
                            )}
                          </span>

                          {unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#426653] px-1.5 text-[10px] font-semibold text-white">
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* CHAT CONTENT */}

          <div
            className={`${
              mobileShowChat ? "flex" : "hidden lg:flex"
            } min-w-0 flex-col bg-[#fafaf6]`}
          >
            {!selectedConversation ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#eef1e9] text-[#426653]">
                  <FiMessageCircle size={34} />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-[#284333]">
                  Welcome to Arkaz Live Chat
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-[#858779]">
                  Select a conversation from the sidebar to view messages and
                  respond to your customers.
                </p>
              </div>
            ) : (
              <>
                {/* CHAT HEADER */}

                <div className="flex items-center justify-between gap-3 border-b border-[#deded3] bg-[#fffefa] px-4 py-4 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="rounded-lg p-2 text-[#426653] hover:bg-[#eef1e9] lg:hidden"
                    >
                      <FiArrowLeft size={19} />
                    </button>

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8ebe2] text-sm font-semibold text-[#426653]">
                      {selectedConversation.customer_avatar ? (
                        <img
                          src={selectedConversation.customer_avatar}
                          alt={selectedConversation.customer_name || "Customer"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(selectedConversation.customer_name)
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#284333]">
                        {selectedConversation.customer_name || "Customer"}
                      </h3>

                      <p className="truncate text-xs text-[#858779]">
                        {selectedConversation.customer_email ||
                          `Conversation #${selectedConversation.id}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {selectedConversation.status === "open" ? (
                      <>
                        <span className="hidden rounded-full bg-[#edf3e9] px-3 py-1.5 text-xs font-medium text-[#527b56] sm:inline-flex">
                          Open
                        </span>

                        <button
                          type="button"
                          onClick={handleCloseConversation}
                          disabled={closingConversation}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#deded3] px-3 py-2 text-xs font-medium text-[#858779] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          <FiLock size={14} />
                          <span className="hidden sm:inline">
                            {closingConversation ? "Closing..." : "Close"}
                          </span>
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f1eee8] px-3 py-1.5 text-xs font-medium text-[#858779]">
                        <FiLock size={12} />
                        Closed
                      </span>
                    )}
                  </div>
                </div>

                {/* PRODUCT CONTEXT */}

                {selectedConversation.product_name && (
                  <div className="border-b border-[#deded3] bg-[#f5f5ef] px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e8ebe2] text-[#426653]">
                        {selectedConversation.product_image ? (
                          <img
                            src={selectedConversation.product_image}
                            alt={selectedConversation.product_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FiPackage size={18} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-[#99998e]">
                          Product Inquiry
                        </p>

                        <p className="truncate text-sm font-medium text-[#284333]">
                          {selectedConversation.product_name}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* MESSAGE AREA */}

                <div className="flex-1 space-y-5 overflow-y-auto px-4 py-6 sm:px-6">
                  {loadingMessages ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-[#858779]">
                      <FiRefreshCw className="animate-spin" size={22} />
                      <p className="text-sm">Loading messages...</p>
                    </div>
                  ) : messageError && messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <FiAlertCircle size={24} className="text-red-400" />

                      <p className="mt-3 text-sm text-red-500">
                        {messageError}
                      </p>

                      <button
                        type="button"
                        onClick={() => fetchMessages(selectedConversation.id)}
                        className="mt-3 text-sm font-medium text-[#426653] underline"
                      >
                        Try again
                      </button>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <FiMessageCircle size={28} className="text-[#b7b7a9]" />

                      <p className="mt-3 text-sm font-medium text-[#284333]">
                        No messages yet
                      </p>

                      <p className="mt-1 text-xs text-[#858779]">
                        Start the conversation with your customer.
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      const isMine =
                        String(message.sender_id) === String(user?.id);

                      const currentDate = formatMessageDate(message.created_at);

                      const previousDate =
                        index > 0
                          ? formatMessageDate(messages[index - 1].created_at)
                          : null;

                      const showDate = currentDate !== previousDate;

                      return (
                        <div key={message.id}>
                          {showDate && (
                            <div className="my-5 flex justify-center">
                              <span className="rounded-full border border-[#e7e7df] bg-[#fffefa] px-3 py-1 text-[10px] text-[#99998e]">
                                {currentDate}
                              </span>
                            </div>
                          )}

                          <div
                            className={`flex ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`flex max-w-[85%] gap-2 sm:max-w-[75%] ${
                                isMine ? "flex-row-reverse" : "flex-row"
                              }`}
                            >
                              {!isMine && (
                                <div className="mt-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8ebe2] text-[10px] font-semibold text-[#426653]">
                                  {getInitials(message.sender_name)}
                                </div>
                              )}

                              <div>
                                <div
                                  className={`rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                                    isMine
                                      ? "rounded-br-sm bg-[#284333] text-white"
                                      : "rounded-bl-sm border border-[#e8e8df] bg-[#fffefa] text-[#284333]"
                                  }`}
                                >
                                  <p className="whitespace-pre-wrap break-words">
                                    {message.message}
                                  </p>
                                </div>

                                <div
                                  className={`mt-1 flex items-center gap-1 text-[10px] text-[#99998e] ${
                                    isMine ? "justify-end" : "justify-start"
                                  }`}
                                >
                                  <span>{formatTime(message.created_at)}</span>

                                  {isMine && <FiCheck size={12} />}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* MESSAGE ERROR */}

                {messageError && messages.length > 0 && (
                  <div className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 sm:mx-6">
                    {messageError}
                  </div>
                )}

                {/* MESSAGE INPUT */}

                <div className="border-t border-[#deded3] bg-[#fffefa] p-4 sm:px-6">
                  {selectedConversation.status === "closed" ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-[#f3f1eb] px-4 py-4 text-sm text-[#858779]">
                      <FiLock size={15} />
                      This conversation has been closed.
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSendMessage}
                      className="flex items-end gap-3"
                    >
                      <textarea
                        value={messageInput}
                        onChange={(event) =>
                          setMessageInput(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && !event.shiftKey) {
                            event.preventDefault();
                            event.currentTarget.form?.requestSubmit();
                          }
                        }}
                        placeholder="Write a message..."
                        rows={2}
                        maxLength={5000}
                        className="max-h-32 min-h-[48px] flex-1 resize-none rounded-xl border border-[#deded3] bg-[#fafaf6] px-4 py-3 text-sm text-[#284333] outline-none transition placeholder:text-[#aaa99e] focus:border-[#426653]"
                      />

                      <button
                        type="submit"
                        disabled={!messageInput.trim() || sendingMessage}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#284333] text-white transition hover:bg-[#426653] disabled:cursor-not-allowed disabled:opacity-40"
                        title="Send message"
                      >
                        {sendingMessage ? (
                          <FiRefreshCw className="animate-spin" size={18} />
                        ) : (
                          <FiSend size={18} />
                        )}
                      </button>
                    </form>
                  )}

                  {selectedConversation.status === "open" && (
                    <p className="mt-2 text-[10px] text-[#aaa99e]">
                      Press Enter to send. Shift + Enter for a new line.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
