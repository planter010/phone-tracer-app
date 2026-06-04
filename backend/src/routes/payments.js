const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const selcom = require('../config/selcom');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/payments/set-pin - Set payment PIN
router.post('/set-pin', authenticate, async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin || pin.length !== 4) {
      return res.status(400).json({ error: 'PIN must be 4 digits' });
    }

    const hashedPin = await bcrypt.hash(pin, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { pin: hashedPin },
    });

    res.json({ message: 'Payment PIN set successfully' });
  } catch (error) {
    console.error('Set PIN error:', error);
    res.status(500).json({ error: 'Failed to set PIN' });
  }
});

// POST /api/payments/send - Send money to another user
router.post('/send', authenticate, async (req, res) => {
  try {
    const { receiverPhone, amount, pin, description } = req.body;

    if (!receiverPhone || !amount || !pin) {
      return res.status(400).json({ error: 'Receiver phone, amount, and PIN are required' });
    }

    if (amount < 100) {
      return res.status(400).json({ error: 'Minimum amount is TZS 100' });
    }

    if (amount > 5000000) {
      return res.status(400).json({ error: 'Maximum amount is TZS 5,000,000' });
    }

    // Verify PIN
    if (!req.user.pin) {
      return res.status(400).json({ error: 'Please set your payment PIN first' });
    }

    const pinValid = await bcrypt.compare(pin, req.user.pin);
    if (!pinValid) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }

    // Find receiver
    const normalizedPhone = receiverPhone.startsWith('+255')
      ? receiverPhone
      : receiverPhone.startsWith('0')
        ? `+255${receiverPhone.slice(1)}`
        : `+255${receiverPhone}`;

    const receiver = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (!receiver) {
      return res.status(404).json({ error: 'Receiver not found on PesaChat' });
    }

    if (receiver.id === req.user.id) {
      return res.status(400).json({ error: 'Cannot send money to yourself' });
    }

    // Create transaction
    const transactionId = `PC${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    const transaction = await prisma.transaction.create({
      data: {
        senderId: req.user.id,
        receiverId: receiver.id,
        amount,
        type: 'SEND',
        status: 'PROCESSING',
        selcomTransId: transactionId,
        description: description || `Payment from ${req.user.name || req.user.phone}`,
      },
    });

    // Process via Selcom
    try {
      const selcomResult = await selcom.sendToMobile({
        transactionId,
        phone: normalizedPhone.replace('+', ''),
        amount,
      });

      const newStatus = selcomResult.resultcode === '000' ? 'COMPLETED' : 'FAILED';

      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: newStatus,
          selcomReference: selcomResult.reference || null,
        },
      });

      if (newStatus === 'COMPLETED') {
        res.json({
          message: 'Payment sent successfully',
          transaction: {
            id: transaction.id,
            amount,
            receiver: { phone: receiver.phone, name: receiver.name },
            status: 'COMPLETED',
            reference: selcomResult.reference,
            createdAt: transaction.createdAt,
          },
        });
      } else {
        res.status(400).json({
          error: 'Payment failed',
          details: selcomResult.message || 'Transaction could not be completed',
        });
      }
    } catch (selcomError) {
      // If Selcom is unavailable, mark as pending for retry
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'PENDING' },
      });

      console.error('Selcom API error:', selcomError);
      res.status(202).json({
        message: 'Payment is being processed',
        transaction: {
          id: transaction.id,
          amount,
          receiver: { phone: receiver.phone, name: receiver.name },
          status: 'PENDING',
          createdAt: transaction.createdAt,
        },
      });
    }
  } catch (error) {
    console.error('Send payment error:', error);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});

// POST /api/payments/request - Request payment from another user
router.post('/request', authenticate, async (req, res) => {
  try {
    const { fromPhone, amount, description } = req.body;

    if (!fromPhone || !amount) {
      return res.status(400).json({ error: 'Phone and amount are required' });
    }

    const normalizedPhone = fromPhone.startsWith('+255')
      ? fromPhone
      : fromPhone.startsWith('0')
        ? `+255${fromPhone.slice(1)}`
        : `+255${fromPhone}`;

    const payer = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
    if (!payer) {
      return res.status(404).json({ error: 'User not found on PesaChat' });
    }

    const transaction = await prisma.transaction.create({
      data: {
        senderId: payer.id,
        receiverId: req.user.id,
        amount,
        type: 'PAYMENT',
        status: 'PENDING',
        description: description || `Payment request from ${req.user.name || req.user.phone}`,
      },
    });

    res.status(201).json({
      message: 'Payment request sent',
      transaction: {
        id: transaction.id,
        amount,
        from: { phone: payer.phone, name: payer.name },
        status: 'PENDING',
        createdAt: transaction.createdAt,
      },
    });
  } catch (error) {
    console.error('Request payment error:', error);
    res.status(500).json({ error: 'Failed to create payment request' });
  }
});

// GET /api/payments/history - Get transaction history
router.get('/history', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      OR: [
        { senderId: req.user.id },
        { receiverId: req.user.id },
      ],
      ...(type && { type }),
    };

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit),
        include: {
          sender: { select: { id: true, name: true, phone: true, avatar: true } },
          receiver: { select: { id: true, name: true, phone: true, avatar: true } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    const formatted = transactions.map(tx => ({
      id: tx.id,
      type: tx.type,
      amount: tx.amount,
      currency: tx.currency,
      status: tx.status,
      description: tx.description,
      direction: tx.senderId === req.user.id ? 'outgoing' : 'incoming',
      counterpart: tx.senderId === req.user.id ? tx.receiver : tx.sender,
      reference: tx.selcomReference,
      createdAt: tx.createdAt,
    }));

    res.json({
      transactions: formatted,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to fetch transaction history' });
  }
});

// GET /api/payments/:id - Get transaction details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const transaction = await prisma.transaction.findFirst({
      where: {
        id: req.params.id,
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id },
        ],
      },
      include: {
        sender: { select: { id: true, name: true, phone: true, avatar: true } },
        receiver: { select: { id: true, name: true, phone: true, avatar: true } },
      },
    });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ error: 'Failed to fetch transaction' });
  }
});

// POST /api/payments/webhook - Selcom webhook callback
router.post('/webhook', async (req, res) => {
  try {
    const { order_id, transid, resultcode, reference } = req.body;

    if (order_id) {
      const transaction = await prisma.transaction.findFirst({
        where: { selcomTransId: order_id },
      });

      if (transaction) {
        const status = resultcode === '000' ? 'COMPLETED' : 'FAILED';
        await prisma.transaction.update({
          where: { id: transaction.id },
          data: { status, selcomReference: reference || transid },
        });
      }
    }

    res.json({ status: 'OK' });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(200).json({ status: 'OK' }); // Always return 200 to webhook
  }
});

module.exports = router;
