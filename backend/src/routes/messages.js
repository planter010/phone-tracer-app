const express = require('express');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/messages/conversations - List user's conversations
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        members: { some: { userId: req.user.id } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true, isOnline: true, lastSeen: true } } },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { sender: { select: { id: true, name: true } } },
        },
        group: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = conversations.map(conv => {
      const otherMembers = conv.members.filter(m => m.userId !== req.user.id);
      const lastMessage = conv.messages[0] || null;
      const myMembership = conv.members.find(m => m.userId === req.user.id);

      return {
        id: conv.id,
        isGroup: conv.isGroup,
        group: conv.group,
        participants: otherMembers.map(m => m.user),
        lastMessage: lastMessage ? {
          id: lastMessage.id,
          content: lastMessage.content,
          mediaType: lastMessage.mediaType,
          sender: lastMessage.sender,
          createdAt: lastMessage.createdAt,
          status: lastMessage.status,
        } : null,
        lastReadAt: myMembership?.lastReadAt,
        isMuted: myMembership?.isMuted || false,
        updatedAt: conv.updatedAt,
      };
    });

    res.json({ conversations: formatted });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// POST /api/messages/conversations - Create or get a 1-on-1 conversation
router.post('/conversations', authenticate, async (req, res) => {
  try {
    const { participantId } = req.body;

    if (!participantId) {
      return res.status(400).json({ error: 'Participant ID is required' });
    }

    // Check if conversation already exists
    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId: req.user.id } } },
          { members: { some: { userId: participantId } } },
        ],
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true, isOnline: true } } },
        },
      },
    });

    if (existing) {
      return res.json({ conversation: existing });
    }

    // Create new conversation
    const conversation = await prisma.conversation.create({
      data: {
        members: {
          create: [
            { userId: req.user.id },
            { userId: participantId },
          ],
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true, isOnline: true } } },
        },
      },
    });

    res.status(201).json({ conversation });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// GET /api/messages/:conversationId - Get messages for a conversation
router.get('/:conversationId', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { cursor, limit = 50 } = req.query;

    // Verify user is member of conversation
    const membership = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: req.user.id } },
    });

    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this conversation' });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
        replyTo: {
          select: { id: true, content: true, sender: { select: { id: true, name: true } } },
        },
      },
    });

    // Update last read
    await prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: req.user.id } },
      data: { lastReadAt: new Date() },
    });

    res.json({
      messages: messages.reverse(),
      hasMore: messages.length === parseInt(limit),
      cursor: messages.length > 0 ? messages[0].id : null,
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST /api/messages/:conversationId - Send a message (REST fallback)
router.post('/:conversationId', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, mediaUrl, mediaType, replyToId } = req.body;

    if (!content && !mediaUrl) {
      return res.status(400).json({ error: 'Message content or media is required' });
    }

    // Verify membership
    const membership = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: req.user.id } },
    });

    if (!membership) {
      return res.status(403).json({ error: 'Not a member of this conversation' });
    }

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: req.user.id,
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

    res.status(201).json({ message });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

module.exports = router;
