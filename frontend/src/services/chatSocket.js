import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5001";

export const createChatSocket = (token) => {
  if (!token) {
    throw new Error("Authentication token is required.");
  }

  return io(SOCKET_URL, {
    auth: { token },
    autoConnect: false,
    transports: ["websocket", "polling"],
  });
};
