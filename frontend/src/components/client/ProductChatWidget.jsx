import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiMessageCircle, FiX, FiSend } from "react-icons/fi";
import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

export default function ProductChatWidget({ product }) {
  const navigate = useNavigate();
  const { user, isAuthenticated, socket } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("arkaz-token");

  // ADD MESSAGE WITHOUT DUPLICATES
  const addMessage = (newMessage) => {
    if (!newMessage?.id) return;

    setMessages((prev) => {
      const exists = prev.some(
        (item) => String(item.id) === String(newMessage.id)
      );

      if (exists) return prev;

      return [...prev, newMessage];
    });
  };

  // LOAD EXISTING OPEN CONVERSATION
  useEffect(() => {
    if (!isOpen || !isAuthenticated || user?.role !== "customer") {
      return;
    }

    const controller = new AbortController();

    const loadConversation = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/chat/conversations`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load conversations."
          );
        }

        const existingConversation = (
          data.conversations || []
        ).find(
          (item) =>
            String(item.product_id) === String(product.id) &&
            item.status === "open"
        );

        if (!existingConversation) {
          setConversation(null);
          setMessages([]);
          return;
        }

        setConversation(existingConversation);

        const messageResponse = await fetch(
          `${API_URL}/chat/conversations/${existingConversation.id}/messages`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const messageData = await messageResponse.json();

        if (!messageResponse.ok || !messageData.success) {
          throw new Error(
            messageData.message || "Unable to load messages."
          );
        }

        setMessages(messageData.messages || []);

        // MARK CONVERSATION AS READ
        await fetch(
          `${API_URL}/chat/conversations/${existingConversation.id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Product chat loading error:", err);
          setError(err.message || "Unable to load chat.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadConversation();

    return () => controller.abort();
  }, [
    isOpen,
    isAuthenticated,
    user?.role,
    product.id,
    token,
  ]);

  // SOCKET.IO ROOM AND MESSAGE LISTENER
  useEffect(() => {
    if (!socket || !conversation?.id) return;

    const conversationId = String(conversation.id);

    const joinConversation = () => {
      socket.emit("conversation:join", conversationId);
    };

    const handleNewMessage = (message) => {
      if (
        String(message.conversation_id) === conversationId
      ) {
        addMessage(message);
      }
    };

    const handleChatError = (err) => {
      console.error("Product chat socket error:", err.message);
    };

    socket.on("connect", joinConversation);
    socket.on("message:new", handleNewMessage);
    socket.on("chat:error", handleChatError);

    if (socket.connected) {
      joinConversation();
    }

    return () => {
      socket.off("connect", joinConversation);
      socket.off("message:new", handleNewMessage);
      socket.off("chat:error", handleChatError);

      if (socket.connected) {
        socket.emit("conversation:leave", conversationId);
      }
    };
  }, [socket, conversation?.id]);

  // SEND MESSAGE
  const handleSendMessage = async (event) => {
    event.preventDefault();

    const message = draft.trim();

    if (!message || sending) return;

    if (!isAuthenticated || user?.role !== "customer") {
      navigate("/customer/login");
      return;
    }

    try {
      setSending(true);
      setError("");

      let activeConversation = conversation;

      // CREATE CONVERSATION WITH FIRST MESSAGE
      if (!activeConversation) {
        const response = await fetch(
          `${API_URL}/chat/conversations`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              product_id: product.id,
              message,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to start conversation."
          );
        }

        activeConversation = data.conversation;

        setConversation(activeConversation);

        if (data.first_message) {
          setMessages([data.first_message]);
        }

        setDraft("");
        return;
      }

      // SEND MESSAGE TO EXISTING CONVERSATION
      const response = await fetch(
        `${API_URL}/chat/conversations/${activeConversation.id}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send message."
        );
      }

      if (data.chat_message) {
        addMessage({
          ...data.chat_message,
          sender_name: user?.name,
          sender_role: user?.role,
          sender_avatar: user?.avatar_url || null,
        });
      }

      setDraft("");
    } catch (err) {
      console.error("Send chat message error:", err);
      setError(err.message || "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      {/* CHAT BUTTON */}
      <button
        type="button"
        onClick={() => {
          if (!isAuthenticated || user?.role !== "customer") {
            navigate("/customer/login");
            return;
          }

          setIsOpen(true);
        }}
        className="w-full flex items-center justify-center gap-3 border border-[#284333] text-[#284333] px-4 py-3 mt-3 text-xs hover:bg-[#ebe9df] transition"
      >
        <FiMessageCircle size={17} />
        Chat with Us
      </button>

      {/* CHAT PANEL */}
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-5">
          <button
            type="button"
            aria-label="Close chat backdrop"
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <div className="relative z-10 flex flex-col w-full sm:max-w-md h-[85vh] sm:h-[650px] max-h-[750px] bg-[#fffefa] shadow-2xl sm:rounded-xl overflow-hidden">
            {/* HEADER */}
            <div className="flex items-center justify-between bg-[#284333] text-white px-5 py-4">
              <div>
                <h3 className="font-primary text-lg">
                  Chat with Arkaz
                </h3>

                <p className="text-[10px] text-white/70 mt-1">
                  Product inquiry · {product.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="p-2 hover:bg-white/10 rounded-full"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* PRODUCT CONTEXT */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#deded3]">
              {product.image_url && (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-12 h-12 object-cover"
                />
              )}

              <div className="min-w-0">
                <p className="text-xs text-[#284333] font-medium truncate">
                  {product.name}
                </p>

                <p className="text-[10px] text-[#858779] mt-1">
                  Rp{" "}
                  {Number(product.price || 0).toLocaleString("id-ID")}
                </p>
              </div>
            </div>

            {/* MESSAGES */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <p className="text-center text-xs text-[#858779] py-8">
                  Loading conversation...
                </p>
              ) : (
                <>
                  {messages.length === 0 && (
                    <div className="text-center py-10">
                      <FiMessageCircle
                        size={30}
                        className="mx-auto text-[#426653]"
                      />

                      <p className="text-sm text-[#284333] mt-3">
                        How can we help you?
                      </p>

                      <p className="text-xs text-[#858779] mt-2">
                        Send us a message about this product.
                      </p>
                    </div>
                  )}

                  {messages.map((message) => {
                    const isMine =
                      String(message.sender_id) === String(user?.id);

                    return (
                      <div
                        key={message.id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] px-4 py-3 ${
                            isMine
                              ? "bg-[#284333] text-white rounded-t-xl rounded-bl-xl"
                              : "bg-[#ebe9df] text-[#284333] rounded-t-xl rounded-br-xl"
                          }`}
                        >
                          {!isMine && (
                            <p className="text-[10px] font-medium mb-1 opacity-70">
                              {message.sender_name || "Arkaz Team"}
                            </p>
                          )}

                          <p className="text-xs leading-6 whitespace-pre-wrap break-words">
                            {message.message}
                          </p>

                          <p
                            className={`text-[9px] mt-2 text-right ${
                              isMine
                                ? "text-white/60"
                                : "text-[#858779]"
                            }`}
                          >
                            {formatMessageTime(message.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {error && (
                <p className="text-xs text-red-600 text-center">
                  {error}
                </p>
              )}
            </div>

            {/* MESSAGE INPUT */}
            <form
              onSubmit={handleSendMessage}
              className="border-t border-[#deded3] p-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={5000}
                placeholder="Write your message..."
                disabled={loading || sending}
                className="flex-1 min-w-0 bg-[#f5f3eb] px-4 py-3 text-xs text-[#284333] outline-none focus:ring-1 focus:ring-[#426653] disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!draft.trim() || loading || sending}
                aria-label="Send message"
                className="w-11 h-11 flex items-center justify-center bg-[#284333] text-white hover:bg-[#365b47] disabled:opacity-40 transition"
              >
                <FiSend size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
