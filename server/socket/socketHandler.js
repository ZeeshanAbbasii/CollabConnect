const Message = require('../models/Message');
const User = require('../models/User');
const Document = require('../models/Document');
const Notification = require('../models/Notification');

function registerSocketHandlers(io) {
  io.on('connection', async (socket) => {
    try {
      const { userId } = socket.handshake.query;
      console.log('Socket connected:', socket.id, 'userId:', userId);

      if (userId) {
        socket.data.userId = userId;
        socket.join(userId);
        await User.findByIdAndUpdate(userId, { isOnline: true });
        console.log('User set online:', userId);
      }

      socket.on('joinRoom', (roomId) => {
        if (roomId) {
          socket.join(roomId);
          console.log('Socket joined room:', roomId);
        }
      });

      socket.on('sendMessage', async (payload) => {
        try {
          console.log('Received sendMessage payload:', payload);
          const { senderId, receiverId, roomId, message, type, tempId } = payload || {};

          if (!senderId || !message || !type) {
            console.log('Missing required fields:', { senderId, message, type });
            return;
          }

          const created = await Message.create({
            senderId,
            receiverId: receiverId || null,
            roomId: roomId || '',
            message,
            type,
            status: 'sent',
          });

          const populated = await Message.findById(created._id)
            .populate('senderId', 'username avatar')
            .populate('receiverId', 'username avatar');

          console.log('Message created and populated:', populated);

          // Send to receiver (private chat or group) - NOT to sender
          if (type === 'private' && receiverId) {
            io.to(receiverId).emit('receiveMessage', populated);
            console.log('Emitted receiveMessage to:', receiverId);
          } else if (type === 'group' && roomId) {
            // Send to room but exclude the sender
            socket.to(roomId).emit('receiveMessage', populated);
            console.log('Emitted receiveMessage to room (excluding sender):', roomId);
          }

          // Send confirmation back to sender with tempId for replacement ONLY
          const messageForSender = { ...populated.toObject(), tempId };
          socket.emit('receiveMessage', messageForSender);
          console.log('Emitted receiveMessage back to sender with tempId:', tempId);

          socket.emit('statusUpdated', { messageId: created._id.toString(), status: 'delivered' });
          await Message.findByIdAndUpdate(created._id, { status: 'delivered' });
          console.log('Message status updated to delivered');
        } catch (err) {
          console.error('Error in sendMessage:', err);
          socket.emit('error', { message: 'Failed to send message' });
        }
      });

      socket.on('typing', (payload) => {
        const { roomId, receiverId, username } = payload || {};
        if (roomId) {
          socket.to(roomId).emit('userTyping', { username });
        } else if (receiverId) {
          socket.to(receiverId).emit('userTyping', { username });
        }
      });

      socket.on('stopTyping', (payload) => {
        const { roomId, receiverId, username } = payload || {};
        if (roomId) {
          socket.to(roomId).emit('userStopTyping', { username });
        } else if (receiverId) {
          socket.to(receiverId).emit('userStopTyping', { username });
        }
      });

      socket.on('messageRead', async (payload) => {
        try {
          const { messageId, roomId, receiverId } = payload || {};
          if (!messageId) return;

          await Message.findByIdAndUpdate(messageId, { status: 'read' });

          const eventPayload = { messageId, status: 'read' };
          if (roomId) {
            io.to(roomId).emit('statusUpdated', eventPayload);
          } else if (receiverId) {
            io.to(receiverId).emit('statusUpdated', eventPayload);
          }
        } catch (err) {
          socket.emit('error', { message: 'Failed to update message status' });
        }
      });

      socket.on('joinDoc', (docId) => {
        if (docId) socket.join(docId);
      });

      socket.on('leaveDoc', (docId) => {
        if (docId) socket.leave(docId);
      });

      socket.on('docUpdate', async (payload) => {
        try {
          const { docId, content, title } = payload || {};
          if (!docId) return;

          await Document.findByIdAndUpdate(docId, {
            ...(typeof content === 'string' ? { content } : {}),
            ...(typeof title === 'string' ? { title } : {}),
            lastUpdated: new Date(),
          });

          socket.to(docId).emit('docUpdate', { docId, content, title });
        } catch (err) {
          socket.emit('error', { message: 'Failed to update document' });
        }
      });

      socket.on('disconnect', async () => {
        try {
          const { userId } = socket.data;
          if (userId) {
            await User.findByIdAndUpdate(userId, { isOnline: false });
          }
        } catch (err) {
          // ignore
        }
      });
    } catch (err) {
      // ignore
    }
  });
}

module.exports = registerSocketHandlers;
