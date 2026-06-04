const express = require('express');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/users/search - Search users by phone
router.get('/search', authenticate, async (req, res) => {
  try {
    const { phone } = req.query;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const normalizedPhone = phone.startsWith('+255')
      ? phone
      : phone.startsWith('0')
        ? `+255${phone.slice(1)}`
        : `+255${phone}`;

    const user = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
      select: { id: true, name: true, phone: true, avatar: true, about: true, isOnline: true, lastSeen: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Search user error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /api/users/contacts - Get user's contacts
router.get('/contacts', authenticate, async (req, res) => {
  try {
    const contacts = await prisma.contact.findMany({
      where: { userId: req.user.id },
      include: {
        contact: {
          select: { id: true, name: true, phone: true, avatar: true, about: true, isOnline: true, lastSeen: true },
        },
      },
      orderBy: { contact: { name: 'asc' } },
    });

    res.json({
      contacts: contacts.map(c => ({
        id: c.id,
        nickname: c.nickname,
        ...c.contact,
      })),
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// POST /api/users/contacts - Add a contact
router.post('/contacts', authenticate, async (req, res) => {
  try {
    const { phone, nickname } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const normalizedPhone = phone.startsWith('+255')
      ? phone
      : phone.startsWith('0')
        ? `+255${phone.slice(1)}`
        : `+255${phone}`;

    const contactUser = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (!contactUser) {
      return res.status(404).json({ error: 'User not found on PesaChat' });
    }

    if (contactUser.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot add yourself as a contact' });
    }

    const contact = await prisma.contact.upsert({
      where: { userId_contactId: { userId: req.user.id, contactId: contactUser.id } },
      update: { nickname },
      create: { userId: req.user.id, contactId: contactUser.id, nickname },
      include: {
        contact: {
          select: { id: true, name: true, phone: true, avatar: true, about: true, isOnline: true },
        },
      },
    });

    res.status(201).json({ contact: { id: contact.id, nickname: contact.nickname, ...contact.contact } });
  } catch (error) {
    console.error('Add contact error:', error);
    res.status(500).json({ error: 'Failed to add contact' });
  }
});

// DELETE /api/users/contacts/:id - Remove a contact
router.delete('/contacts/:id', authenticate, async (req, res) => {
  try {
    await prisma.contact.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });

    res.json({ message: 'Contact removed' });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Failed to remove contact' });
  }
});

// POST /api/users/contacts/sync - Sync phone contacts
router.post('/contacts/sync', authenticate, async (req, res) => {
  try {
    const { phones } = req.body;

    if (!Array.isArray(phones)) {
      return res.status(400).json({ error: 'Phones array is required' });
    }

    const normalizedPhones = phones.map(p =>
      p.startsWith('+255') ? p : p.startsWith('0') ? `+255${p.slice(1)}` : `+255${p}`
    );

    const registeredUsers = await prisma.user.findMany({
      where: {
        phone: { in: normalizedPhones },
        id: { not: req.user.id },
      },
      select: { id: true, name: true, phone: true, avatar: true, about: true, isOnline: true },
    });

    res.json({ registered: registeredUsers });
  } catch (error) {
    console.error('Sync contacts error:', error);
    res.status(500).json({ error: 'Failed to sync contacts' });
  }
});

module.exports = router;
