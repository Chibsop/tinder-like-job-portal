const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const pool = require('../database/connection');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/resumes';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
    }
  }
});

// Upload and parse resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    const { userId } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    let parsedContent = '';
    const filePath = file.path;
    const fileExt = path.extname(file.originalname).toLowerCase();

    // Parse file content based on type
    if (fileExt === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      parsedContent = pdfData.text;
    } else if (fileExt === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      parsedContent = result.value;
    } else if (fileExt === '.doc') {
      // For .doc files, we'll need a different library or conversion
      parsedContent = 'DOC file parsing not implemented yet';
    }

    // Extract skills and keywords (basic implementation)
    const skills = extractSkills(parsedContent);
    const experienceYears = extractExperienceYears(parsedContent);
    const educationLevel = extractEducationLevel(parsedContent);
    const languages = extractLanguages(parsedContent);
    const certifications = extractCertifications(parsedContent);

    // Save to database
    const result = await pool.query(
      `INSERT INTO resumes (user_id, file_name, file_path, file_type, file_size, 
                          parsed_content, skills, experience_years, education_level, 
                          languages, certifications)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [userId, file.originalname, filePath, file.mimetype, file.size,
       parsedContent, skills, experienceYears, educationLevel, languages, certifications]
    );

    res.json({
      message: 'Resume uploaded and parsed successfully',
      resume: result.rows[0]
    });

  } catch (error) {
    console.error('Resume upload error:', error);
    res.status(500).json({ message: 'Server error uploading resume' });
  }
});

// Get user's resume
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      'SELECT * FROM resumes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No resume found' });
    }

    res.json({ resume: result.rows[0] });
  } catch (error) {
    console.error('Resume fetch error:', error);
    res.status(500).json({ message: 'Server error fetching resume' });
  }
});

// Update resume skills manually
router.put('/skills/:resumeId', async (req, res) => {
  try {
    const { resumeId } = req.params;
    const { skills, languages, certifications } = req.body;

    const result = await pool.query(
      `UPDATE resumes 
       SET skills = $1, languages = $2, certifications = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 RETURNING *`,
      [skills, languages, certifications, resumeId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    res.json({
      message: 'Resume skills updated successfully',
      resume: result.rows[0]
    });

  } catch (error) {
    console.error('Resume update error:', error);
    res.status(500).json({ message: 'Server error updating resume' });
  }
});

// Delete resume
router.delete('/:resumeId', async (req, res) => {
  try {
    const { resumeId } = req.params;

    // Get file path to delete file
    const resumeResult = await pool.query(
      'SELECT file_path FROM resumes WHERE id = $1',
      [resumeId]
    );

    if (resumeResult.rows.length === 0) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    // Delete file from filesystem
    const filePath = resumeResult.rows[0].file_path;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await pool.query('DELETE FROM resumes WHERE id = $1', [resumeId]);

    res.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Resume delete error:', error);
    res.status(500).json({ message: 'Server error deleting resume' });
  }
});

// Helper functions for parsing resume content
function extractSkills(content) {
  const commonSkills = [
    'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'SQL', 'HTML', 'CSS',
    'Machine Learning', 'Data Analysis', 'Project Management', 'Leadership',
    'Communication', 'Problem Solving', 'Teamwork', 'Time Management',
    'Microsoft Office', 'Excel', 'PowerPoint', 'Word', 'Google Suite',
    'Git', 'GitHub', 'Docker', 'AWS', 'Azure', 'MongoDB', 'PostgreSQL',
    'Agile', 'Scrum', 'Figma', 'Adobe Creative Suite', 'Photoshop',
    'Illustrator', 'InDesign', 'Video Editing', 'Photography', 'Writing',
    'Research', 'Analytics', 'Marketing', 'Sales', 'Customer Service'
  ];

  const foundSkills = [];
  const contentLower = content.toLowerCase();

  commonSkills.forEach(skill => {
    if (contentLower.includes(skill.toLowerCase())) {
      foundSkills.push(skill);
    }
  });

  return foundSkills;
}

function extractExperienceYears(content) {
  const experiencePatterns = [
    /(\d+)\s*years?\s*(?:of\s*)?experience/i,
    /(\d+)\s*years?\s*experience/i,
    /(\d+)\s*years?\s*in\s*(?:the\s*)?field/i
  ];

  for (const pattern of experiencePatterns) {
    const match = content.match(pattern);
    if (match) {
      return parseInt(match[1]);
    }
  }

  return null;
}

function extractEducationLevel(content) {
  const educationLevels = [
    { level: 'PhD', pattern: /phd|doctorate|doctor\s*of/i },
    { level: 'Master\'s', pattern: /master|mba|ms|ma|m\.s\.|m\.a\./i },
    { level: 'Bachelor\'s', pattern: /bachelor|bachelor\'s|bs|ba|b\.s\.|b\.a\./i },
    { level: 'Associate\'s', pattern: /associate|aa|as|a\.a\.|a\.s\./i },
    { level: 'High School', pattern: /high\s*school|diploma/i }
  ];

  for (const { level, pattern } of educationLevels) {
    if (pattern.test(content)) {
      return level;
    }
  }

  return 'Unknown';
}

function extractLanguages(content) {
  const languages = [
    'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
    'Chinese', 'Japanese', 'Korean', 'Arabic', 'Hindi', 'Russian',
    'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish',
    'Turkish', 'Greek', 'Hebrew', 'Thai', 'Vietnamese', 'Indonesian'
  ];

  const foundLanguages = [];
  const contentLower = content.toLowerCase();

  languages.forEach(lang => {
    if (contentLower.includes(lang.toLowerCase())) {
      foundLanguages.push(lang);
    }
  });

  return foundLanguages;
}

function extractCertifications(content) {
  const certPatterns = [
    /certified\s+in\s+([^,\n]+)/gi,
    /certification\s+in\s+([^,\n]+)/gi,
    /([^,\n]+)\s+certification/gi,
    /([^,\n]+)\s+certificate/gi
  ];

  const certifications = [];
  const contentLower = content.toLowerCase();

  certPatterns.forEach(pattern => {
    const matches = content.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const cert = match.replace(/certified\s+in\s+|certification\s+in\s+|certification|certificate/gi, '').trim();
        if (cert && !certifications.includes(cert)) {
          certifications.push(cert);
        }
      });
    }
  });

  return certifications;
}

module.exports = router;
