const express = require('express');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/groups - Create a group
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, memberIds } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    if (!memberIds || memberIds.length === 0) {
      return res.status(400).json({ error: 'At least one member is required' });
    }

    // Create group with conversation
    const group = await prisma.group.create({
      data: {
        name,
        description,
        ownerId: req.user.id,
        members: {
          create: [
            { userId: req.user.id, role: 'ADMIN' },
            ...memberIds.map(id => ({ userId: id, role: 'MEMBER' })),
          ],
        },
        conversation: {
          create: {
            isGroup: true,
            members: {
              create: [
                { userId: req.user.id },
                ...memberIds.map(id => ({ userId: id })),
              ],
            },
          },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
        conversation: true,
      },
    });

    res.status(201).json({ group });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// GET /api/groups - List user's groups
router.get('/', authenticate, async (req, res) => {
  try {
    const groups = await prisma.group.findMany({
      where: { members: { some: { userId: req.user.id } } },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
        conversation: true,
        owner: { select: { id: true, name: true, phone: true } },
      },
    });

    res.json({ groups });
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// PUT /api/groups/:id - Update group info
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { name, description, avatar } = req.body;

    // Verify user is admin
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: req.params.id, userId: req.user.id } },
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can update group info' });
    }

    const group = await prisma.group.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(avatar && { avatar }),
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
      },
    });

    res.json({ group });
  } catch (error) {
    console.error('Update group error:', error);
    res.status(500).json({ error: 'Failed to update group' });
  }
});

// POST /api/groups/:id/members - Add members to group
router.post('/:id/members', authenticate, async (req, res) => {
  try {
    const { memberIds } = req.body;

    // Verify user is admin
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: req.params.id, userId: req.user.id } },
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only admins can add members' });
    }

    const group = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: { conversation: true },
    });

    // Add to group and conversation
    for (const userId of memberIds) {
      await prisma.groupMember.upsert({
        where: { groupId_userId: { groupId: req.params.id, userId } },
        update: {},
        create: { groupId: req.params.id, userId, role: 'MEMBER' },
      });

      if (group.conversation) {
        await prisma.conversationMember.upsert({
          where: { conversationId_userId: { conversationId: group.conversation.id, userId } },
          update: {},
          create: { conversationId: group.conversation.id, userId },
        });
      }
    }

    const updatedGroup = await prisma.group.findUnique({
      where: { id: req.params.id },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
      },
    });

    res.json({ group: updatedGroup });
  } catch (error) {
    console.error('Add members error:', error);
    res.status(500).json({ error: 'Failed to add members' });
  }
});

// DELETE /api/groups/:id/members/:userId - Remove member from group
router.delete('/:id/members/:userId', authenticate, async (req, res) => {
  try {
    const { id, userId } = req.params;

    // Verify user is admin or removing self
    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: id, userId: req.user.id } },
    });

    if (userId !== req.user.id && (!membership || membership.role !== 'ADMIN')) {
      return res.status(403).json({ error: 'Only admins can remove members' });
    }

    await prisma.groupMember.deleteMany({
      where: { groupId: id, userId },
    });

    const group = await prisma.group.findUnique({
      where: { id },
      include: { conversation: true },
    });

    if (group?.conversation) {
      await prisma.conversationMember.deleteMany({
        where: { conversationId: group.conversation.id, userId },
      });
    }

    res.json({ message: 'Member removed' });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

module.exports = router;
