const roomUsers = new Map();

export function setupSignaling(io) {
  io.on("connection", (socket) => {
    socket.on("join-room", ({ roomId, userName }) => {
      socket.join(roomId);
      socket.roomId = roomId;
      socket.userName = userName;

      if (!roomUsers.has(roomId)) {
        roomUsers.set(roomId, new Set());
      }
      roomUsers.get(roomId).add(socket.id);

      const others = [...roomUsers.get(roomId)].filter((id) => id !== socket.id);
      socket.emit("room-joined", {
        roomId,
        isInitiator: others.length === 0,
        peers: others,
      });
      socket.to(roomId).emit("user-joined", { socketId: socket.id, userName });
      others.forEach((peerId) => {
        socket.emit("user-joined", { socketId: peerId, userName: "Friend" });
      });
    });

    socket.on("offer", ({ roomId, offer, to }) => {
      io.to(to).emit("offer", { offer, from: socket.id });
    });

    socket.on("answer", ({ roomId, answer, to }) => {
      io.to(to).emit("answer", { answer, from: socket.id });
    });

    socket.on("ice-candidate", ({ roomId, candidate, to }) => {
      io.to(to).emit("ice-candidate", { candidate, from: socket.id });
    });

    socket.on("leave-room", ({ roomId }) => {
      handleLeave(socket, roomId, io);
    });

    socket.on("disconnect", () => {
      if (socket.roomId) {
        handleLeave(socket, socket.roomId, io);
      }
    });
  });
}

function handleLeave(socket, roomId, io) {
  const users = roomUsers.get(roomId);
  if (users) {
    users.delete(socket.id);
    if (users.size === 0) {
      roomUsers.delete(roomId);
    }
  }
  socket.to(roomId).emit("user-left", { socketId: socket.id });
  socket.leave(roomId);
}
