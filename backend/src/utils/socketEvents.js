function emitSessionChannel(io, sessionId, event, payload) {
  if (!io || !sessionId) return;
  io.to(`session:${sessionId}`).emit(event, payload);
}

function emitAdminChannel(io, event, payload) {
  if (!io) return;
  io.to('admins').emit(event, payload);
}

module.exports = {
  emitSessionChannel,
  emitAdminChannel,
};
