export const socketHandler = (io) => {
  io.on('connection', (socket) => {
    socket.on('disconnect', () => {});
  });
};
