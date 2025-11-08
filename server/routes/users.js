const express = require('express');
const pool = require('../database/connection');

const router = express.Router();

// Get all students for recruiter discovery
router.get('/students', async (req, res) => {
  try {
    const { page = 1, limit = 20, filters } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT u.id, u.first_name, u.last_name, u.profile_picture, u.bio, 
             u.university, u.graduation_year, u.major, u.gpa, u.location,
             r.skills, r.experience_years, r.education_level, r.languages, r.certifications
      FROM users u
      LEFT JOIN resumes r ON u.id = r.user_id
      WHERE u.user_type = 'student' AND u.is_active = true
    `;

    const queryParams = [];
    let paramCount = 0;

    // Apply filters if provided
    if (filters) {
      const filterObj = JSON.parse(filters);
      
      if (filterObj.skills && filterObj.skills.length > 0) {
        paramCount++;
        query += ` AND r.skills && $${paramCount}`;
        queryParams.push(filterObj.skills);
      }

      if (filterObj.university) {
        paramCount++;
        query += ` AND u.university ILIKE $${paramCount}`;
        queryParams.push(`%${filterObj.university}%`);
      }

      if (filterObj.major) {
        paramCount++;
        query += ` AND u.major ILIKE $${paramCount}`;
        queryParams.push(`%${filterObj.major}%`);
      }

      if (filterObj.graduationYear) {
        paramCount++;
        query += ` AND u.graduation_year = $${paramCount}`;
        queryParams.push(filterObj.graduationYear);
      }

      if (filterObj.location) {
        paramCount++;
        query += ` AND u.location ILIKE $${paramCount}`;
        queryParams.push(`%${filterObj.location}%`);
      }
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(parseInt(limit), offset);

    const result = await pool.query(query, queryParams);

    res.json({
      students: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Students fetch error:', error);
    res.status(500).json({ message: 'Server error fetching students' });
  }
});

// Get student profile by ID
router.get('/students/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.profile_picture, u.bio,
              u.university, u.graduation_year, u.major, u.gpa, u.location,
              r.skills, r.experience_years, r.education_level, r.languages, 
              r.certifications, r.parsed_content
       FROM users u
       LEFT JOIN resumes r ON u.id = r.user_id
       WHERE u.id = $1 AND u.user_type = 'student'`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ student: result.rows[0] });
  } catch (error) {
    console.error('Student profile error:', error);
    res.status(500).json({ message: 'Server error fetching student profile' });
  }
});

// Update user profile
router.put('/profile', async (req, res) => {
  try {
    const { userId, updates } = req.body;
    
    const allowedFields = [
      'first_name', 'last_name', 'bio', 'university', 'graduation_year', 
      'major', 'gpa', 'phone', 'location', 'profile_picture'
    ];

    const updateFields = [];
    const updateValues = [];
    let paramCount = 0;

    Object.keys(updates).forEach(field => {
      if (allowedFields.includes(field) && updates[field] !== undefined) {
        paramCount++;
        updateFields.push(`${field} = $${paramCount}`);
        updateValues.push(updates[field]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    updateValues.push(userId);
    const query = `
      UPDATE users 
      SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramCount + 1}
      RETURNING id, first_name, last_name, bio, university, graduation_year, 
                major, gpa, phone, location, profile_picture
    `;

    const result = await pool.query(query, updateValues);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ 
      message: 'Profile updated successfully',
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// Get recruiters (for students to see who's hiring)
router.get('/recruiters', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.profile_picture, u.bio, u.location,
              COUNT(jp.id) as active_jobs
       FROM users u
       LEFT JOIN job_postings jp ON u.id = jp.recruiter_id AND jp.is_active = true
       WHERE u.user_type = 'recruiter' AND u.is_active = true
       GROUP BY u.id, u.first_name, u.last_name, u.profile_picture, u.bio, u.location
       ORDER BY u.created_at DESC
       LIMIT $1 OFFSET $2`,
      [parseInt(limit), offset]
    );

    res.json({
      recruiters: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Recruiters fetch error:', error);
    res.status(500).json({ message: 'Server error fetching recruiters' });
  }
});

module.exports = router;
