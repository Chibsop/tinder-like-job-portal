const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

// Get recruiter analytics
router.get('/recruiter/:recruiterId', async (req, res) => {
  try {
    const { recruiterId } = req.params;
    const { period = '30' } = req.query; // days

    // Get basic stats
    const stats = await pool.query(
      `SELECT 
        COUNT(CASE WHEN recruiter_swiped = true THEN 1 END) as total_likes,
        COUNT(CASE WHEN recruiter_swiped = false THEN 1 END) as total_passes,
        COUNT(CASE WHEN is_mutual_match = true THEN 1 END) as mutual_matches,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '${period} days' THEN 1 END) as recent_activity
       FROM matches 
       WHERE recruiter_id = $1`,
      [recruiterId]
    );

    // Get swipe history for the period
    const swipeHistory = await pool.query(
      `SELECT DATE(created_at) as date, action, COUNT(*) as count
       FROM swipe_history 
       WHERE recruiter_id = $1 AND created_at >= NOW() - INTERVAL '${period} days'
       GROUP BY DATE(created_at), action
       ORDER BY date DESC`,
      [recruiterId]
    );

    // Get top skills from liked candidates
    const topSkills = await pool.query(
      `SELECT unnest(r.skills) as skill, COUNT(*) as frequency
       FROM matches m
       JOIN resumes r ON m.student_id = r.user_id
       WHERE m.recruiter_id = $1 AND m.recruiter_swiped = true
       GROUP BY unnest(r.skills)
       ORDER BY frequency DESC
       LIMIT 10`,
      [recruiterId]
    );

    // Get university distribution
    const universityStats = await pool.query(
      `SELECT u.university, COUNT(*) as count
       FROM matches m
       JOIN users u ON m.student_id = u.id
       WHERE m.recruiter_id = $1 AND m.recruiter_swiped = true
       GROUP BY u.university
       ORDER BY count DESC
       LIMIT 5`,
      [recruiterId]
    );

    res.json({
      stats: stats.rows[0],
      swipeHistory: swipeHistory.rows,
      topSkills: topSkills.rows,
      universityStats: universityStats.rows
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error fetching analytics' });
  }
});

// Get student analytics
router.get('/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    // Get profile views and matches
    const stats = await pool.query(
      `SELECT 
        COUNT(CASE WHEN recruiter_swiped = true THEN 1 END) as profile_views,
        COUNT(CASE WHEN is_mutual_match = true THEN 1 END) as mutual_matches,
        COUNT(CASE WHEN student_swiped = true THEN 1 END) as opportunities_liked
       FROM matches 
       WHERE student_id = $1`,
      [studentId]
    );

    // Get match quality score (based on recruiter company size, etc.)
    const matchQuality = await pool.query(
      `SELECT AVG(match_score) as avg_match_score
       FROM matches 
       WHERE student_id = $1 AND is_mutual_match = true`,
      [studentId]
    );

    res.json({
      stats: stats.rows[0],
      matchQuality: matchQuality.rows[0]
    });

  } catch (error) {
    console.error('Student analytics error:', error);
    res.status(500).json({ message: 'Server error fetching student analytics' });
  }
});

// Record analytics event
router.post('/record', async (req, res) => {
  try {
    const { userId, metricName, metricValue } = req.body;

    await pool.query(
      'INSERT INTO analytics (user_id, metric_name, metric_value) VALUES ($1, $2, $3)',
      [userId, metricName, metricValue]
    );

    res.json({ message: 'Analytics recorded successfully' });
  } catch (error) {
    console.error('Analytics record error:', error);
    res.status(500).json({ message: 'Server error recording analytics' });
  }
});

// Get platform-wide analytics (admin)
router.get('/platform', async (req, res) => {
  try {
    // Total users
    const userStats = await pool.query(
      `SELECT 
        user_type,
        COUNT(*) as count,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as new_users_30d
       FROM users 
       WHERE is_active = true
       GROUP BY user_type`
    );

    // Total matches
    const matchStats = await pool.query(
      `SELECT 
        COUNT(*) as total_matches,
        COUNT(CASE WHEN is_mutual_match = true THEN 1 END) as mutual_matches,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as new_matches_30d
       FROM matches`
    );

    // Message activity
    const messageStats = await pool.query(
      `SELECT 
        COUNT(*) as total_messages,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as messages_7d
       FROM messages`
    );

    res.json({
      users: userStats.rows,
      matches: matchStats.rows[0],
      messages: messageStats.rows[0]
    });

  } catch (error) {
    console.error('Platform analytics error:', error);
    res.status(500).json({ message: 'Server error fetching platform analytics' });
  }
});

module.exports = router;
