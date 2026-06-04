const express = require('express');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/auth/request-otp
router.post('/request-otp', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Normalize phone number (Tanzania format)
    const normalizedPhone = phone.startsWith('+255')
      ? phone
      : phone.startsWith('0')
        ? `+255${phone.slice(1)}`
        : `+255${phone}`;

    // Find or create user
    let user = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (!user) {
      user = await prisma.user.create({ data: { phone: normalizedPhone } });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Invalidate previous OTPs
    await prisma.otpCode.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    // Save OTP
    await prisma.otpCode.create({
      data: {
        userId: user.id,
        code: otp,
        expiresAt,
      },
    });

    // In production, send OTP via SMS
    // await smsService.send(normalizedPhone, `Your PesaChat code is: ${otp}`);

    // For development, return OTP in response
    const response = { message: 'OTP sent successfully', phone: normalizedPhone };
    if (process.env.NODE_ENV === 'development') {
      response.otp = otp; // Only in dev mode
    }

    res.json(response);
  } catch (error) {
    console.error('Request OTP error:', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: 'Phone and OTP are required' });
    }

    const normalizedPhone = phone.startsWith('+255')
      ? phone
      : phone.startsWith('0')
        ? `+255${phone.slice(1)}`
        : `+255${phone}`;

    const user = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Find valid OTP
    const otpRecord = await prisma.otpCode.findFirst({
      where: {
        userId: user.id,
        code: otp,
        used: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otpRecord) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    // Mark OTP as used
    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { used: true },
    });

    // Update user online status
    await prisma.user.update({
      where: { id: user.id },
      data: { isOnline: true, lastSeen: new Date() },
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
    );

    res.json({
      message: 'Authentication successful',
      token,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        avatar: user.avatar,
        about: user.about,
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { name, about, avatar } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name !== undefined && { name }),
        ...(about !== undefined && { about }),
        ...(avatar !== undefined && { avatar }),
      },
      select: { id: true, phone: true, name: true, avatar: true, about: true },
    });

    res.json({ user: updatedUser });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      phone: req.user.phone,
      name: req.user.name,
      avatar: req.user.avatar,
      about: req.user.about,
    },
  });
});

module.exports = router;
