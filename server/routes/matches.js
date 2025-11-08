const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

// Swipe on a student (like/pass)
router.post('/swipe', async (req, res) => {
  try {
    const { recruiterId, studentId, jobPostingId, action } = req.body;

    // Check if match already exists
    const existingMatch = await pool.query(
      'SELECT * FROM matches WHERE recruiter_id = $1 AND student_id = $2 AND job_posting_id = $3',
      [recruiterId, studentId, jobPostingId]
    );

    if (existingMatch.rows.length > 0) {
      return res.status(400).json({ message: 'Already swiped on this student' });
    }

    // Create new match record
    const result = await pool.query(
      `INSERT INTO matches (recruiter_id, student_id, job_posting_id, recruiter_swiped, match_score)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [recruiterId, studentId, jobPostingId, action === 'like', 0] // TODO: Calculate actual match score
    );

    // Record swipe in history
    await pool.query(
      'INSERT INTO swipe_history (recruiter_id, student_id, action) VALUES ($1, $2, $3)',
      [recruiterId, studentId, action]
    );

    res.json({
      message: action === 'like' ? 'Liked student!' : 'Passed on student',
      match: result.rows[0]
    });

  } catch (error) {
    console.error('Swipe error:', error);
    res.status(500).json({ message: 'Server error processing swipe' });
  }
});

// Get matches for a recruiter
router.get('/recruiter/:recruiterId', async (req, res) => {
  try {
    const { recruiterId } = req.params;
    const { status = 'all' } = req.query;

    let query = `
      SELECT m.*, u.first_name, u.last_name, u.profile_picture, u.bio,
             u.university, u.major, u.graduation_year, u.location,
             jp.title as job_title, jp.company, jp.location as job_location
      FROM matches m
      JOIN users u ON m.student_id = u.id
      JOIN job_postings jp ON m.job_posting_id = jp.id
      WHERE m.recruiter_id = $1
    `;

    if (status === 'mutual') {
      query += ' AND m.is_mutual_match = true';
    } else if (status === 'liked') {
      query += ' AND m.recruiter_swiped = true AND m.student_swiped IS NULL';
    } else if (status === 'passed') {
      query += ' AND m.recruiter_swiped = false';
    }

    query += ' ORDER BY m.created_at DESC';

    const result = await pool.query(query, [recruiterId]);

    res.json({ matches: result.rows });
  } catch (error) {
    console.error('Matches fetch error:', error);
    res.status(500).json({ message: 'Server error fetching matches' });
  }
});

// Get matches for a student
router.get('/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    const result = await pool.query(
      `SELECT m.*, u.first_name, u.last_name, u.profile_picture, u.bio,
              jp.title as job_title, jp.company, jp.description, jp.location as job_location,
              jp.salary_min, jp.salary_max, jp.job_type
       FROM matches m
       JOIN users u ON m.recruiter_id = u.id
       JOIN job_postings jp ON m.job_posting_id = jp.id
       WHERE m.student_id = $1 AND m.recruiter_swiped = true
       ORDER BY m.created_at DESC`,
      [studentId]
    );

    res.json({ matches: result.rows });
  } catch (error) {
    console.error('Student matches error:', error);
    res.status(500).json({ message: 'Server error fetching student matches' });
  }
});

// Student swipes back on recruiter
router.post('/student-swipe', async (req, res) => {
  try {
    const { studentId, matchId, action } = req.body;

    // Update the match record
    const result = await pool.query(
      `UPDATE matches 
       SET student_swiped = $1, is_mutual_match = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND student_id = $4
       RETURNING *`,
      [action === 'like', action === 'like', matchId, studentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Match not found' });
    }

    const match = result.rows[0];
    
    if (match.is_mutual_match) {
      // Create analytics record for mutual match
      await pool.query(
        'INSERT INTO analytics (user_id, metric_name, metric_value) VALUES ($1, $2, $3)',
        [match.recruiter_id, 'mutual_matches', 1]
      );
    }

    res.json({
      message: action === 'like' ? 'It\'s a match!' : 'Passed on opportunity',
      match: match
    });

  } catch (error) {
    console.error('Student swipe error:', error);
    res.status(500).json({ message: 'Server error processing student swipe' });
  }
});

// Get mutual matches (for chat)
router.get('/mutual/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { userType } = req.query;

    let query = `
      SELECT m.*, 
             CASE 
               WHEN $2 = 'recruiter' THEN u.first_name || ' ' || u.last_name
               ELSE r.first_name || ' ' || r.last_name
             END as other_user_name,
             CASE 
               WHEN $2 = 'recruiter' THEN u.profile_picture
               ELSE r.profile_picture
             END as other_user_picture,
             jp.title as job_title, jp.company
      FROM matches m
      JOIN users u ON m.student_id = u.id
      JOIN users r ON m.recruiter_id = r.id
      JOIN job_postings jp ON m.job_posting_id = jp.id
      WHERE m.is_mutual_match = true
    `;

    if (userType === 'recruiter') {
      query += ' AND m.recruiter_id = $1';
    } else {
      query += ' AND m.student_id = $1';
    }

    query += ' ORDER BY m.updated_at DESC';

    const result = await pool.query(query, [userId, userType]);

    res.json({ mutualMatches: result.rows });
  } catch (error) {
    console.error('Mutual matches error:', error);
    res.status(500).json({ message: 'Server error fetching mutual matches' });
  }
});

module.exports = router;
