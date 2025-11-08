const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

// Get messages for a match
router.get('/match/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT m.*, u.first_name, u.last_name, u.profile_picture
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.match_id = $1
       ORDER BY m.created_at ASC
       LIMIT $2 OFFSET $3`,
      [matchId, parseInt(limit), offset]
    );

    res.json({ messages: result.rows });
  } catch (error) {
    console.error('Messages fetch error:', error);
    res.status(500).json({ message: 'Server error fetching messages' });
  }
});

// Send a message
router.post('/send', async (req, res) => {
  try {
    const { matchId, senderId, messageText } = req.body;

    // Verify the match exists and user is part of it
    const matchCheck = await pool.query(
      'SELECT * FROM matches WHERE id = $1 AND (recruiter_id = $2 OR student_id = $2)',
      [matchId, senderId]
    );

    if (matchCheck.rows.length === 0) {
      return res.status(403).json({ message: 'Not authorized to send message to this match' });
    }

    const result = await pool.query(
      `INSERT INTO messages (match_id, sender_id, message_text)
       VALUES ($1, $2, $3) RETURNING *`,
      [matchId, senderId, messageText]
    );

    res.json({
      message: 'Message sent successfully',
      newMessage: result.rows[0]
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Server error sending message' });
  }
});

// Mark messages as read
router.put('/read/:matchId', async (req, res) => {
  try {
    const { matchId } = req.params;
    const { userId } = req.body;

    await pool.query(
      `UPDATE messages 
       SET is_read = true 
       WHERE match_id = $1 AND sender_id != $2 AND is_read = false`,
      [matchId, userId]
    );

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ message: 'Server error marking messages as read' });
  }
});

// Get unread message count for user
router.get('/unread-count/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT COUNT(*) as unread_count
       FROM messages m
       JOIN matches ma ON m.match_id = ma.id
       WHERE (ma.recruiter_id = $1 OR ma.student_id = $1) 
       AND m.sender_id != $1 
       AND m.is_read = false`,
      [userId]
    );

    res.json({ unreadCount: parseInt(result.rows[0].unread_count) });
  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ message: 'Server error getting unread count' });
  }
});

// Get all conversations for a user
router.get('/conversations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT DISTINCT ON (ma.id) 
              ma.id as match_id,
              CASE 
                WHEN ma.recruiter_id = $1 THEN u.first_name || ' ' || u.last_name
                ELSE r.first_name || ' ' || r.last_name
              END as other_user_name,
              CASE 
                WHEN ma.recruiter_id = $1 THEN u.profile_picture
                ELSE r.profile_picture
              END as other_user_picture,
              m.message_text as last_message,
              m.created_at as last_message_time,
              COUNT(CASE WHEN m.sender_id != $1 AND m.is_read = false THEN 1 END) as unread_count
       FROM matches ma
       JOIN users u ON ma.student_id = u.id
       JOIN users r ON ma.recruiter_id = r.id
       LEFT JOIN messages m ON ma.id = m.match_id
       WHERE ma.is_mutual_match = true 
       AND (ma.recruiter_id = $1 OR ma.student_id = $1)
       GROUP BY ma.id, u.first_name, u.last_name, u.profile_picture, 
                r.first_name, r.last_name, r.profile_picture, m.message_text, m.created_at
       ORDER BY ma.id, m.created_at DESC`,
      [userId]
    );

    res.json({ conversations: result.rows });
  } catch (error) {
    console.error('Conversations error:', error);
    res.status(500).json({ message: 'Server error fetching conversations' });
  }
});

module.exports = router;
