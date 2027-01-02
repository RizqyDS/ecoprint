import { useEffect } from "react";
import { useAuth } from "../context/useAuth";

export default function ChatSocketTest() {
  const { socket, user } = useAuth();

  useEffect(() => {
    if (!socket) return;

    const handleNewConversation = (data) => {
      console.log("NEW CONVERSATION:", data);
    };

    const handleConversationUpdated = (data) => {
      console.log("CONVERSATION UPDATED:", data);
    };

    const handleNewMessage = (data) => {
      console.log("NEW REAL-TIME CHAT MESSAGE:", data);
    };

    const handleConversationRead = (data) => {
      console.log("CONVERSATION READ:", data);
    };

    const handleChatError = (error) => {
      console.error("CHAT SOCKET ERROR:", error);
    };

    socket.on("conversation:new", handleNewConversation);
    socket.on("conversation:updated", handleConversationUpdated);
    socket.on("message:new", handleNewMessage);
    socket.on("conversation:read", handleConversationRead);
    socket.on("chat:error", handleChatError);

    console.log("Chat global listener active:", user?.role);

    return () => {
      socket.off("conversation:new", handleNewConversation);
      socket.off("conversation:updated", handleConversationUpdated);
      socket.off("message:new", handleNewMessage);
      socket.off("conversation:read", handleConversationRead);
      socket.off("chat:error", handleChatError);
    };
  }, [socket, user?.role]);

  return null;
}
