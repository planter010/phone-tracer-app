const jwt = require('jsonwebtoken');
const prisma = require('../config/database');

function setupSocketHandlers(io) {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user.id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // Update online status
    await prisma.user.update({
      where: { id: socket.userId },
      data: { isOnline: true, lastSeen: new Date() },
    });

    // Join user's conversation rooms
    const memberships = await prisma.conversationMember.findMany({
      where: { userId: socket.userId },
      select: { conversationId: true },
    });

    memberships.forEach(m => {
      socket.join(`conversation:${m.conversationId}`);
    });

    // Also join a personal room for direct notifications
    socket.join(`user:${socket.userId}`);

    // Broadcast online status to contacts
    socket.broadcast.emit('user:online', { userId: socket.userId });

    // Handle sending messages
    socket.on('message:send', async (data, callback) => {
      try {
        const { conversationId, content, mediaUrl, mediaType, replyToId } = data;

        // Verify membership
        const membership = await prisma.conversationMember.findUnique({
          where: { conversationId_userId: { conversationId, userId: socket.userId } },
        });

        if (!membership) {
          return callback?.({ error: 'Not a member of this conversation' });
        }

        // Create message
        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: socket.userId,
            content,
            mediaUrl,
            mediaType,
            replyToId,
          },
          include: {
            sender: { select: { id: true, name: true, avatar: true } },
            replyTo: {
              select: { id: true, content: true, sender: { select: { id: true, name: true } } },
            },
          },
        });

        // Update conversation timestamp
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        // Broadcast to conversation room
        io.to(`conversation:${conversationId}`).emit('message:new', message);

        // Send push notification to offline members
        const members = await prisma.conversationMember.findMany({
          where: { conversationId, userId: { not: socket.userId } },
          include: { user: true },
        });

        members.forEach(member => {
          if (!member.user.isOnline) {
            // In production, send push notification here
          }
        });

        callback?.({ success: true, message });
      } catch (error) {
        console.error('Socket message:send error:', error);
        callback?.({ error: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing:start', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('typing:start', {
        userId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(`conversation:${data.conversationId}`).emit('typing:stop', {
        userId: socket.userId,
        conversationId: data.conversationId,
      });
    });

    // Handle message read receipts
    socket.on('message:read', async (data) => {
      try {
        const { conversationId, messageId } = data;

        await prisma.conversationMember.update({
          where: { conversationId_userId: { conversationId, userId: socket.userId } },
          data: { lastReadAt: new Date() },
        });

        // Update message status
        if (messageId) {
          await prisma.message.updateMany({
            where: {
              conversationId,
              id: messageId,
              senderId: { not: socket.userId },
              status: { not: 'READ' },
            },
            data: { status: 'READ' },
          });
        }

        socket.to(`conversation:${conversationId}`).emit('message:read', {
          userId: socket.userId,
          conversationId,
          messageId,
        });
      } catch (error) {
        console.error('Socket message:read error:', error);
      }
    });

    // Handle message delivered
    socket.on('message:delivered', async (data) => {
      try {
        const { messageId, conversationId } = data;

        await prisma.message.updateMany({
          where: {
            id: messageId,
            senderId: { not: socket.userId },
            status: 'SENT',
          },
          data: { status: 'DELIVERED' },
        });

        socket.to(`conversation:${conversationId}`).emit('message:delivered', {
          userId: socket.userId,
          messageId,
          conversationId,
        });
      } catch (error) {
        console.error('Socket message:delivered error:', error);
      }
    });

    // Handle payment notifications
    socket.on('payment:notify', (data) => {
      const { receiverId, transaction } = data;
      io.to(`user:${receiverId}`).emit('payment:received', transaction);
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.userId}`);

      await prisma.user.update({
        where: { id: socket.userId },
        data: { isOnline: false, lastSeen: new Date() },
      });

      socket.broadcast.emit('user:offline', {
        userId: socket.userId,
        lastSeen: new Date(),
      });
    });
  });
}

module.exports = { setupSocketHandlers };
