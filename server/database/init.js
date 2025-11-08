const pool = require('./connection');

async function initializeDatabase() {
  try {
    console.log('🔄 Initializing HandShake database...');
    
    // Read and execute schema
    const fs = require('fs');
    const path = require('path');
    const schemaPath = require('path').join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schema);
    console.log('✅ Database schema created successfully');
    
    // Insert sample data
    await insertSampleData();
    console.log('✅ Sample data inserted');
    
    console.log('🎉 Database initialization complete!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  }
}

async function insertSampleData() {
  try {
    // Insert sample users
    const users = [
      {
        email: 'john.doe@university.edu',
        password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        user_type: 'student',
        first_name: 'John',
        last_name: 'Doe',
        university: 'Stanford University',
        graduation_year: 2024,
        major: 'Computer Science',
        gpa: 3.8,
        location: 'Palo Alto, CA',
        bio: 'Passionate about machine learning and software development. Looking for opportunities in tech startups.'
      },
      {
        email: 'jane.smith@university.edu',
        password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        user_type: 'student',
        first_name: 'Jane',
        last_name: 'Smith',
        university: 'MIT',
        graduation_year: 2024,
        major: 'Data Science',
        gpa: 3.9,
        location: 'Cambridge, MA',
        bio: 'Data science enthusiast with experience in Python, R, and machine learning. Interested in fintech roles.'
      },
      {
        email: 'mike.johnson@techcorp.com',
        password_hash: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        user_type: 'recruiter',
        first_name: 'Mike',
        last_name: 'Johnson',
        location: 'San Francisco, CA',
        bio: 'Senior Talent Acquisition Manager at TechCorp. Looking for top engineering talent.'
      }
    ];

    for (const user of users) {
      await pool.query(
        `INSERT INTO users (email, password_hash, user_type, first_name, last_name, university, graduation_year, major, gpa, location, bio, is_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (email) DO NOTHING`,
        [user.email, user.password_hash, user.user_type, user.first_name, user.last_name, 
         user.university, user.graduation_year, user.major, user.gpa, user.location, user.bio, true]
      );
    }

    // Insert sample job posting
    const jobPosting = await pool.query(
      `INSERT INTO job_postings (recruiter_id, title, company, description, requirements, location, salary_min, salary_max, job_type)
       VALUES (3, 'Software Engineer Intern', 'TechCorp', 'Join our engineering team and work on cutting-edge projects.', 
               ARRAY['JavaScript', 'React', 'Node.js', 'Python'], 'San Francisco, CA', 8000, 12000, 'internship')
       RETURNING id`
    );

    // Insert sample resume data
    const resumeData = [
      {
        user_id: 1,
        skills: ['JavaScript', 'Python', 'React', 'Node.js', 'Machine Learning', 'SQL'],
        experience_years: 2,
        education_level: 'Bachelor\'s',
        languages: ['English', 'Spanish'],
        certifications: ['AWS Certified', 'Google Cloud Professional']
      },
      {
        user_id: 2,
        skills: ['Python', 'R', 'Machine Learning', 'Data Analysis', 'SQL', 'Tableau'],
        experience_years: 1,
        education_level: 'Bachelor\'s',
        languages: ['English', 'French'],
        certifications: ['Data Science Certificate', 'Tableau Certified']
      }
    ];

    for (const resume of resumeData) {
      await pool.query(
        `INSERT INTO resumes (user_id, file_name, file_path, file_type, file_size, parsed_content, skills, experience_years, education_level, languages, certifications)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT DO NOTHING`,
        [resume.user_id, 'sample_resume.pdf', '/uploads/sample.pdf', 'application/pdf', 1024000,
         'Sample resume content with skills and experience...', resume.skills, resume.experience_years,
         resume.education_level, resume.languages, resume.certifications]
      );
    }

    console.log('📊 Sample data inserted successfully');
  } catch (error) {
    console.error('Error inserting sample data:', error);
  }
}

// Run initialization if called directly
if (require.main === module) {
  initializeDatabase().then(() => {
    process.exit(0);
  });
}

module.exports = { initializeDatabase };
